'use client';

import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  BookOpen,
  ChevronLeft,
  Clock,
  ExternalLink,
  Eye,
  Lightbulb,
  Lock,
  Share2,
  ThumbsUp,
} from 'lucide-react';
import { toast } from 'sonner';

import { DifficultyBadge, GuideCard } from '@/components/platform/guide-card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { api, ApiError } from '@/lib/client-api';
import { formatCompact, formatDate } from '@/lib/format';
import type { GuideDetail, GuideStep } from '@/lib/types';
import { cn } from '@/lib/utils';
import { usePlatformStore } from '@/store/platform-store';

interface GuideLoad {
  slug: string;
  status: 'loading' | 'error' | 'ready';
  guide: GuideDetail | null;
  message: string;
  notFound: boolean;
}

interface HelpfulVote {
  slug: string;
  active: boolean;
  count: number;
}

function GuideStepItem({ step }: { step: GuideStep }) {
  return (
    <li className="flex gap-4">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
        {step.order}
      </span>
      <div className="min-w-0">
        <h3 id={`step-${step.order}`} className="scroll-mt-24 text-lg font-semibold">
          {step.title}
        </h3>
        <p className="mt-2 whitespace-pre-line leading-relaxed text-muted-foreground">{step.content}</p>
        {step.tip && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
            <Lightbulb
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
              aria-hidden="true"
            />
            <span>
              <strong>Pro tip:</strong> {step.tip}
            </span>
          </div>
        )}
      </div>
    </li>
  );
}

function GuideDetailSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <Skeleton className="h-4 w-48" />
      <Skeleton className="mt-6 h-10 w-full max-w-2xl" />
      <Skeleton className="mt-4 h-4 w-64" />
      <div className="mt-12 space-y-8">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="flex gap-4">
            <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
            <div className="w-full space-y-2.5">
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function GuideErrorBlock({ title, description }: { title: string; description: string }) {
  const navigate = usePlatformStore((s) => s.navigate);
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-lg">
        <Alert variant="destructive">
          <AlertTitle>{title}</AlertTitle>
          <AlertDescription>
            <p>{description}</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => navigate('guides')}>
              <ChevronLeft />
              Back to guides
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    </div>
  );
}

export default function GuideDetailView() {
  const slug = usePlatformStore((s) => s.params.slug);
  const user = usePlatformStore((s) => s.user);
  const navigate = usePlatformStore((s) => s.navigate);
  const openAuth = usePlatformStore((s) => s.openAuth);

  const [load, setLoad] = useState<GuideLoad | null>(null);
  const [vote, setVote] = useState<HelpfulVote | null>(null);

  useEffect(() => {
    if (!slug) return;
    const controller = new AbortController();
    let active = true;
    api<{ guide: GuideDetail }>(`/api/guides/${encodeURIComponent(slug)}`, {
      signal: controller.signal,
    })
      .then((data) => {
        if (!active) return;
        setLoad({ slug, status: 'ready', guide: data.guide, message: '', notFound: false });
      })
      .catch((err: unknown) => {
        if (!active || controller.signal.aborted) return;
        const apiError = err instanceof ApiError ? err : null;
        setLoad({
          slug,
          status: 'error',
          guide: null,
          message: apiError?.message ?? 'Failed to load this guide. Please try again.',
          notFound: apiError?.status === 404,
        });
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [slug]);

  // Only trust state that belongs to the slug currently in the URL.
  const activeLoad = load && load.slug === slug ? load : null;
  const guide = activeLoad?.status === 'ready' ? activeLoad.guide : null;
  const errorInfo = activeLoad?.status === 'error' ? activeLoad : null;

  if (!slug) {
    return (
      <GuideErrorBlock
        title="Guide not found"
        description="The guide you are looking for does not exist or may have been moved."
      />
    );
  }

  if (errorInfo) {
    return (
      <GuideErrorBlock
        title={errorInfo.notFound ? 'Guide not found' : 'Failed to load guide'}
        description={errorInfo.message}
      />
    );
  }

  if (!guide) {
    return <GuideDetailSkeleton />;
  }

  // The server already withholds premium steps; lockedSteps tells the UI how
  // many were withheld so the paywall can render placeholders.
  const visibleSteps = guide.steps;
  const lockedStepCount = guide.lockedSteps;

  const activeVote = vote && vote.slug === slug ? vote : null;
  const helpful = activeVote ? activeVote.active : guide.helpful;
  const helpfulCount = activeVote ? activeVote.count : guide.helpfulCount;

  const handleHelpfulClick = async () => {
    if (!slug) return;
    if (!user) {
      openAuth('login', 'Sign in to mark guides as helpful');
      return;
    }
    const previous = { active: helpful, count: helpfulCount };
    const nextActive = !helpful;
    setVote({ slug, active: nextActive, count: helpfulCount + (nextActive ? 1 : -1) });
    try {
      const data = await api<{ helpful: boolean; helpfulCount: number }>(
        `/api/guides/${encodeURIComponent(slug)}/helpful`,
        { method: 'POST' }
      );
      setVote({ slug, active: data.helpful, count: data.helpfulCount });
    } catch {
      setVote({ slug, active: previous.active, count: previous.count });
      toast.error('Could not save your feedback. Please try again.');
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied');
    } catch {
      toast.error('Could not copy the link.');
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <button type="button" onClick={() => navigate('home')} className="cursor-pointer">
                Home
              </button>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <button
                type="button"
                onClick={() => navigate('guides', { cat: guide.category.slug })}
                className="cursor-pointer"
              >
                {guide.category.name}
              </button>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="max-w-[12rem] truncate sm:max-w-[20rem]">{guide.title}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <h1 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl">{guide.title}</h1>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
        <span>By {guide.authorName ?? 'LifeOS editors'}</span>
        <span>Updated {formatDate(guide.updatedAt)}</span>
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-4 w-4" aria-hidden="true" />
          {guide.minutes} min
        </span>
        <DifficultyBadge difficulty={guide.difficulty} />
        <span className="inline-flex items-center gap-1.5">
          <Eye className="h-4 w-4" aria-hidden="true" />
          {formatCompact(guide.views)} views
        </span>
        {guide.verified && (
          <Badge className="border-transparent bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
            <BadgeCheck />
            Editor-verified
          </Badge>
        )}
        {guide.premium && (
          <Badge className="border-transparent bg-amber-500/10 text-amber-700 dark:text-amber-400">
            <Lock />
            Pro
          </Badge>
        )}
      </div>

      <p className="mt-4 text-lg text-muted-foreground">{guide.summary}</p>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <ol className="space-y-8">
            {visibleSteps.map((step) => (
              <GuideStepItem key={step.id} step={step} />
            ))}
          </ol>

          {lockedStepCount > 0 && (
            <div className="relative mt-8">
              <ol className="space-y-8 blur-sm select-none pointer-events-none" aria-hidden="true">
                {Array.from({ length: lockedStepCount }).map((_, i) => (
                  <li key={i} className="flex gap-4">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                      {visibleSteps.length + i + 1}
                    </span>
                    <div className="min-w-0 w-full">
                      <Skeleton className="h-5 w-2/5" />
                      <Skeleton className="mt-3 h-4 w-full" />
                      <Skeleton className="mt-2 h-4 w-4/5" />
                    </div>
                  </li>
                ))}
              </ol>
              <div className="absolute inset-0 grid place-items-center">
                <Card className="w-full max-w-sm">
                  <CardContent className="flex flex-col items-center text-center">
                    <span className="grid h-11 w-11 place-items-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
                      <Lock className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <p className="mt-4 font-semibold">This is a LifeOS Pro guide</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Unlock the remaining {lockedStepCount}{' '}
                      {lockedStepCount === 1 ? 'step' : 'steps'} and every other Pro guide with a
                      membership.
                    </p>
                    <Button className="mt-5" onClick={() => navigate('pricing')}>
                      Upgrade to Pro
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {guide.sources.length > 0 && (
            <Card className="mt-10">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />
                  Sources &amp; further reading
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2.5">
                  {guide.sources.map((source) => (
                    <li key={source.url}>
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-sm text-primary hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="break-all">{source.title}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {guide.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {guide.tags.map((tag) => (
                <Badge key={tag} variant="outline">
                  #{tag}
                </Badge>
              ))}
            </div>
          )}

          {guide.related.length > 0 && (
            <section className="mt-12" aria-labelledby="related-guides-heading">
              <h2 id="related-guides-heading" className="text-xl font-semibold">
                Related guides
              </h2>
              <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {guide.related.map((related) => (
                  <GuideCard
                    key={related.id}
                    guide={related}
                    onOpen={() => navigate('guide', { slug: related.slug })}
                  />
                ))}
              </div>
            </section>
          )}

          <p className="mt-10 rounded-lg border border-dashed p-4 text-xs text-muted-foreground">
            Educational content. Adapt it to your situation and consult a qualified professional for
            medical, legal or high-stakes financial decisions.
          </p>
        </div>

        <aside className="w-full space-y-6 self-start lg:sticky lg:top-24">
          <Card className="gap-4 py-5">
            <CardHeader className="px-5">
              <CardTitle className="text-sm">On this page</CardTitle>
            </CardHeader>
            <CardContent className="px-5">
              <nav aria-label="On this page">
                <ol className="space-y-1.5">
                  {visibleSteps.map((step) => (
                    <li key={step.id}>
                      <a
                        href={`#step-${step.order}`}
                        className="text-sm text-muted-foreground transition-colors hover:text-primary"
                      >
                        <span className="text-primary/70">{step.order}.</span> {step.title}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            </CardContent>
          </Card>

          <Card className="gap-4 py-5">
            <CardContent className="px-5">
              <p className="text-sm font-semibold">Was this helpful?</p>
              <div className="mt-3 flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleHelpfulClick}
                  aria-label="Mark this guide as helpful"
                  aria-pressed={helpful}
                  className={cn(
                    helpful &&
                      'bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground'
                  )}
                >
                  <ThumbsUp />
                </Button>
                <span className="text-xs text-muted-foreground">
                  {helpfulCount} found this helpful
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="gap-4 py-5">
            <CardContent className="px-5">
              <p className="text-sm font-semibold">Share</p>
              <Button type="button" variant="outline" className="mt-3 w-full" onClick={handleCopyLink}>
                <Share2 />
                Copy link
              </Button>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
