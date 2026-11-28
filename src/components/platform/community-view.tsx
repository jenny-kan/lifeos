'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { createElement } from 'react';
import { ArrowBigUp, Plus, Send } from 'lucide-react';
import { toast } from 'sonner';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/client-api';
import { reputationLevel, timeAgo } from '@/lib/format';
import { getCategoryIcon } from '@/lib/icon-map';
import type { Category, TipListResponse, TipSummary } from '@/lib/types';
import { cn } from '@/lib/utils';
import { usePlatformStore } from '@/store/platform-store';

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
  approved: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  rejected: 'bg-rose-500/10 text-rose-700 dark:text-rose-400',
};

const STATUS_LABELS: Record<string, string> = {
  pending: 'In review',
  approved: 'Approved',
  rejected: 'Not published',
};

export function CommunityView() {
  const user = usePlatformStore((s) => s.user);
  const navigate = usePlatformStore((s) => s.navigate);
  const openAuth = usePlatformStore((s) => s.openAuth);

  const sort = usePlatformStore((s) => s.params.sort) || 'top';
  const category = usePlatformStore((s) => s.params.cat);
  const setParam = usePlatformStore((s) => s.setParam);

  const [categories, setCategories] = useState<Category[] | null>(null);
  const [mine, setMine] = useState<TipSummary[] | null>(null);
  const [overrides, setOverrides] = useState<Record<string, { score: number; myVote: number }>>({});
  const [refreshTick, setRefreshTick] = useState(0);

  const [submitOpen, setSubmitOpen] = useState(false);

  const feedKey = useMemo(
    () => JSON.stringify(['feed', sort, category ?? '', refreshTick]),
    [sort, category, refreshTick]
  );
  const [feed, setFeed] = useState<{ key: string; items: TipSummary[] } | null>(null);
  const feedLoading = !feed || feed.key !== feedKey;
  const tips = feed && feed.key === feedKey ? feed.items : [];

  useEffect(() => {
    let cancelled = false;
    api<{ categories: Category[] }>('/api/categories')
      .then((data) => {
        if (!cancelled) setCategories(data.categories);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ sort, limit: '50' });
    if (category) params.set('category', category);
    api<TipListResponse>(`/api/tips?${params.toString()}`, { signal: controller.signal })
      .then((data) => setFeed({ key: feedKey, items: data.items }))
      .catch(() => {});
    return () => controller.abort();
  }, [feedKey, sort, category]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    api<TipListResponse>('/api/tips?status=mine')
      .then((data) => {
        if (!cancelled) setMine(data.items);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user, refreshTick]);

  const vote = async (tip: TipSummary) => {
    if (!user) {
      openAuth('login', 'Sign in to upvote tips');
      return;
    }
    const current = overrides[tip.id] ?? { score: tip.score, myVote: tip.myVote };
    const nextMyVote = current.myVote === 1 ? 0 : 1;
    const nextScore = current.score + (nextMyVote - current.myVote);
    setOverrides((prev) => ({ ...prev, [tip.id]: { score: nextScore, myVote: nextMyVote } }));
    try {
      const data = await api<{ score: number; myVote: number }>(`/api/tips/${tip.id}/vote`, {
        method: 'POST',
        json: { value: 1 },
      });
      setOverrides((prev) => ({ ...prev, [tip.id]: data }));
    } catch (err) {
      setOverrides((prev) => ({ ...prev, [tip.id]: current }));
      toast.error(err instanceof Error ? err.message : 'Could not record your vote.');
    }
  };

  const openSubmit = () => {
    if (!user) {
      openAuth('login', 'Sign in to share a tip');
      return;
    }
    setSubmitOpen(true);
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-primary">Community</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
        Practical tips from real people
      </h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Small, specific things that actually worked. Upvote what you have tried, share what you
        know — every submission is reviewed before it hits the feed.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2" role="group" aria-label="Sort tips">
          {[
            { value: 'top', label: 'Top' },
            { value: 'new', label: 'New' },
          ].map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setParam('sort', option.value)}
              aria-pressed={sort === option.value}
              className={cn(
                'h-9 rounded-full border px-4 text-sm font-medium transition-colors',
                sort === option.value
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        <Button onClick={openSubmit}>
          <Plus aria-hidden="true" /> Share a tip
        </Button>
      </div>

      {mine && mine.length > 0 && (
        <section className="mt-8" aria-label="Your submissions">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
            Your submissions
          </h2>
          <div className="mt-3 space-y-2">
            {mine.map((tip) => (
              <div
                key={tip.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4"
              >
                <p className="min-w-0 flex-1 truncate text-sm font-medium">{tip.title}</p>
                <div className="flex items-center gap-2">
                  <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium', STATUS_STYLES[tip.status])}>
                    {STATUS_LABELS[tip.status]}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <ArrowBigUp className="h-3.5 w-3.5" aria-hidden="true" />
                    {tip.score}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
        <button
          type="button"
          onClick={() => setParam('cat', undefined)}
          aria-pressed={!category}
          className={cn(
            'h-9 rounded-full border px-4 text-sm font-medium transition-colors',
            !category
              ? 'bg-primary text-primary-foreground'
              : 'bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
          )}
        >
          All topics
        </button>
        {(categories ?? []).map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setParam('cat', category === cat.slug ? undefined : cat.slug)}
            aria-pressed={category === cat.slug}
            className={cn(
              'flex h-9 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors',
              category === cat.slug
                ? 'bg-primary text-primary-foreground'
                : 'bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
            )}
          >
            {createElement(getCategoryIcon(cat.icon), { className: 'h-3.5 w-3.5', 'aria-hidden': true })}
            {cat.name}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {feedLoading
          ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-40 rounded-xl" />)
          : tips.map((tip) => {
              const state = overrides[tip.id] ?? { score: tip.score, myVote: tip.myVote };
              const rep = reputationLevel(tip.authorReputation);
              return (
                <Card key={tip.id} className="h-full">
                  <CardContent className="flex h-full gap-4 p-5">
                    <div className="flex shrink-0 flex-col items-center gap-1">
                      <button
                        type="button"
                        onClick={() => vote(tip)}
                        aria-label={state.myVote === 1 ? 'Remove your upvote' : 'Upvote this tip'}
                        aria-pressed={state.myVote === 1}
                        className={cn(
                          'grid h-10 w-10 place-items-center rounded-lg border transition-colors',
                          state.myVote === 1
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'text-muted-foreground hover:border-primary/40 hover:text-foreground'
                        )}
                      >
                        <ArrowBigUp className="h-5 w-5" aria-hidden="true" />
                      </button>
                      <span className="text-sm font-semibold" aria-label={`${state.score} upvotes`}>
                        {state.score}
                      </span>
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <h3 className="font-medium leading-snug">{tip.title}</h3>
                      <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                        {tip.content}
                      </p>
                      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                          <Avatar className="h-5 w-5">
                            <AvatarFallback className="bg-primary/10 text-[10px] font-semibold text-primary">
                              {tip.authorName
                                .split(' ')
                                .map((p) => p[0])
                                .slice(0, 2)
                                .join('')
                                .toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          {tip.authorName}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 font-medium ${rep.className}`}>
                          {rep.label}
                        </span>
                        <span>{timeAgo(tip.createdAt)}</span>
                        <Badge variant="outline" className="font-normal">
                          {tip.category.name}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
      </div>

      {!feedLoading && tips.length === 0 && (
        <div className="mt-8 rounded-xl border border-dashed p-10 text-center">
          <p className="font-medium">No tips here yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Be the first to share something that worked for you.
          </p>
          <Button className="mt-4" variant="outline" onClick={openSubmit}>
            <Plus aria-hidden="true" /> Share a tip
          </Button>
        </div>
      )}

      <SubmitTipDialog
        open={submitOpen}
        onOpenChange={setSubmitOpen}
        categories={categories ?? []}
        onSubmitted={() => setRefreshTick((t) => t + 1)}
        onBrowseGuides={() => navigate('guides')}
      />
    </div>
  );
}

function SubmitTipDialog({
  open,
  onOpenChange,
  categories,
  onSubmitted,
  onBrowseGuides,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Category[];
  onSubmitted: () => void;
  onBrowseGuides: () => void;
}) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    if (title.trim().length < 5 || title.trim().length > 120) {
      setError('Titles are 5-120 characters.');
      return;
    }
    if (content.trim().length < 20 || content.trim().length > 2000) {
      setError('Tips are 20-2000 characters — give people the specifics.');
      return;
    }
    if (!categoryId) {
      setError('Pick the topic that fits best.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await api('/api/tips', {
        method: 'POST',
        json: { title: title.trim(), content: content.trim(), categoryId },
      });
      onOpenChange(false);
      setTitle('');
      setContent('');
      setCategoryId('');
      onSubmitted();
      toast.success('Thanks — your tip is in review', {
        description: 'An editor will approve it shortly. You will see it under Your submissions.',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit your tip.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Share a practical tip</DialogTitle>
          <DialogDescription>
            One specific thing that worked for you. Specifics beat generalities — say exactly what
            you did.
          </DialogDescription>
        </DialogHeader>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="tip-title">Title</Label>
            <Input
              id="tip-title"
              placeholder="For example: Freeze leftover herbs in olive oil"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
            />
            <p className="text-xs text-muted-foreground">{title.length}/120</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="tip-category">Topic</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger id="tip-category" className="w-full">
                <SelectValue placeholder="Pick a topic" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="tip-content">Your tip</Label>
            <Textarea
              id="tip-content"
              placeholder="What you did, why it works, and any gotchas..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={5}
              maxLength={2000}
            />
            <p className="text-xs text-muted-foreground">{content.length}/2000</p>
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              <Send aria-hidden="true" />
              {submitting ? 'Sending...' : 'Submit for review'}
            </Button>
          </DialogFooter>
        </form>
        <p className="text-xs text-muted-foreground">
          Looking for deep dives instead?{' '}
          <button
            type="button"
            className="text-primary underline-offset-2 hover:underline"
            onClick={() => {
              onOpenChange(false);
              onBrowseGuides();
            }}
          >
            Browse the guides library
          </button>
          .
        </p>
      </DialogContent>
    </Dialog>
  );
}
