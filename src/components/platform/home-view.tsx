'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowBigUp,
  BadgeCheck,
  BookOpen,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/client-api';
import { formatCompact, reputationLevel } from '@/lib/format';
import { createElement } from 'react';
import { getCategoryIcon } from '@/lib/icon-map';
import type { Category, GuideListResponse, PublicStats, TipListResponse } from '@/lib/types';
import { usePlatformStore } from '@/store/platform-store';
import { GuideCard } from './guide-card';
import { TOOLS } from '@/components/tools/tool-registry';

interface HomeData {
  stats: PublicStats;
  categories: Category[];
  featured: GuideListResponse['items'];
  tips: TipListResponse['items'];
}

const QUICK_SEARCHES = ['running toilet', 'strong passwords', 'emergency fund', 'meal prep'];
const HOME_TOOL_SLUGS = ['password-generator', 'savings-goal', 'pomodoro', 'subscription-audit'];

const fadeUp = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.5 },
};

export function HomeView() {
  const navigate = usePlatformStore((s) => s.navigate);
  const openAuth = usePlatformStore((s) => s.openAuth);
  const [data, setData] = useState<HomeData | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api<PublicStats>('/api/stats'),
      api<{ categories: Category[] }>('/api/categories'),
      api<GuideListResponse>('/api/guides?sort=featured&pageSize=3'),
      api<TipListResponse>('/api/tips?sort=top&limit=3'),
    ])
      .then(([stats, categories, guides, tips]) => {
        if (cancelled) return;
        setData({
          stats,
          categories: categories.categories,
          featured: guides.items,
          tips: tips.items,
        });
      })
      .catch(() => {
        // Sections keep their skeletons until a retry succeeds on remount.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const search = (event: FormEvent) => {
    event.preventDefault();
    navigate('guides', { q: query.trim() || undefined });
  };

  const homeTools = HOME_TOOL_SLUGS.map((slug) => TOOLS.find((t) => t.slug === slug)).filter(
    (t): t is (typeof TOOLS)[number] => Boolean(t)
  );

  return (
    <div className="w-full">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-emerald-500/5 via-transparent to-transparent dark:from-emerald-500/10">
        <div className="bg-dots absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto w-full max-w-6xl px-4 py-16 text-center sm:px-6 sm:py-24">
          <span className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <BadgeCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            Editor-verified guides, tools and community
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            Fix more. <span className="text-primary">Save more.</span> Live better.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">
            LifeOS pairs step-by-step, editor-verified guides with smart tools and a community of
            practical people — so you can stop searching and start doing.
          </p>

          <form onSubmit={search} className="mx-auto mt-8 flex max-w-xl gap-2">
            <label htmlFor="home-search" className="sr-only">
              Search guides
            </label>
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="home-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="What do you want to fix, save or learn?"
                className="h-12 pl-10 text-base"
              />
            </div>
            <Button type="submit" className="h-12 px-6">
              Search
            </Button>
          </form>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {QUICK_SEARCHES.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => navigate('guides', { q: term })}
                className="rounded-full border bg-card px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              >
                {term}
              </button>
            ))}
          </div>

          <dl className="mx-auto mt-12 grid max-w-lg grid-cols-3 gap-4">
            {[
              { value: data ? formatCompact(data.stats.guides) : '—', label: 'Verified guides' },
              { value: data ? formatCompact(data.stats.members) : '—', label: 'Community members' },
              { value: data ? formatCompact(data.stats.tipsApproved) : '—', label: 'Shared tips' },
            ].map((stat) => (
              <div key={stat.label}>
                <dt className="sr-only">{stat.label}</dt>
                <dd className="text-2xl font-semibold tracking-tight sm:text-3xl">{stat.value}</dd>
                <dd className="mt-1 text-xs text-muted-foreground">{stat.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Categories */}
      <motion.section {...fadeUp} className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">
          Browse by topic
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          What do you want to get better at?
        </h2>
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {!data
            ? Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)
            : data.categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => navigate('guides', { cat: category.slug })}
                  className="group flex flex-col items-start gap-3 rounded-xl border bg-card p-5 text-left transition hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                    {createElement(getCategoryIcon(category.icon), {
                      className: 'h-5 w-5',
                      'aria-hidden': true,
                    })}
                  </span>
                  <span>
                    <span className="block font-medium group-hover:text-primary">
                      {category.name}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {category.guideCount} {category.guideCount === 1 ? 'guide' : 'guides'}
                    </span>
                  </span>
                </button>
              ))}
        </div>
      </motion.section>

      {/* Featured guides */}
      <motion.section {...fadeUp} className="border-t bg-muted/30">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                Featured guides
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                Start with a proven playbook
              </h2>
            </div>
            <Button variant="outline" onClick={() => navigate('guides')}>
              Browse all guides
            </Button>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {!data
              ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-56 rounded-xl" />)
              : data.featured.map((guide) => (
                  <GuideCard
                    key={guide.id}
                    guide={guide}
                    onOpen={() => navigate('guide', { slug: guide.slug })}
                  />
                ))}
          </div>
        </div>
      </motion.section>

      {/* Tools */}
      <motion.section {...fadeUp} className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Smart tools
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              Calculators that do the math for you
            </h2>
          </div>
          <Button variant="outline" onClick={() => navigate('tools')}>
            Explore all {TOOLS.length} tools
          </Button>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {homeTools.map((tool) => (
            <button
              key={tool.slug}
              type="button"
              onClick={() => navigate('tool', { tool: tool.slug })}
              className="group flex h-full flex-col rounded-xl border bg-card p-5 text-left transition hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                <tool.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="mt-3 font-medium group-hover:text-primary">{tool.name}</span>
              <span className="mt-1 text-sm text-muted-foreground">{tool.tagline}</span>
            </button>
          ))}
        </div>
      </motion.section>

      {/* Community */}
      <motion.section {...fadeUp} className="border-t bg-muted/30">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                Community
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                Fresh from the community
              </h2>
            </div>
            <Button variant="outline" onClick={() => navigate('community')}>
              Share your own tip
            </Button>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {!data
              ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-xl" />)
              : data.tips.map((tip) => {
                  const rep = reputationLevel(tip.authorReputation);
                  return (
                    <Card key={tip.id} className="h-full">
                      <CardContent className="flex h-full flex-col p-5">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="font-medium leading-snug">{tip.title}</h3>
                          <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-primary">
                            <ArrowBigUp className="h-4 w-4" aria-hidden="true" />
                            {tip.score}
                          </span>
                        </div>
                        <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">
                          {tip.content}
                        </p>
                        <p className="mt-auto pt-4 text-xs text-muted-foreground">
                          {tip.authorName}{' '}
                          <span className={`ml-1 rounded-full px-2 py-0.5 font-medium ${rep.className}`}>
                            {rep.label}
                          </span>
                        </p>
                      </CardContent>
                    </Card>
                  );
                })}
          </div>
        </div>
      </motion.section>

      {/* Trust */}
      <motion.section {...fadeUp} className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">Why trust LifeOS</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          Credibility is the product
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: BadgeCheck,
              title: 'Editor-verified',
              text: 'Every guide passes editorial review for accuracy, safety and usefulness before the Verified badge appears.',
            },
            {
              icon: BookOpen,
              title: 'Sources cited',
              text: 'We link primary sources — government agencies, standards bodies and established references — so you can check our work.',
            },
            {
              icon: RefreshCw,
              title: 'Reviewed regularly',
              text: 'Guides carry an updated date and get re-reviewed. When something changes, we fix it and say so.',
            },
            {
              icon: ShieldCheck,
              title: 'Privacy first',
              text: 'No third-party trackers, minimal data, one-click export and honest deletion. Trust is the business model.',
            },
          ].map((item) => (
            <Card key={item.title} className="h-full">
              <CardContent className="p-5">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-3 font-medium">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
              </CardContent>
            </Card>
          ))}
        </div>
        <button
          type="button"
          onClick={() => navigate('about')}
          className="mt-6 text-sm font-medium text-primary underline-offset-2 hover:underline"
        >
          Read our editorial standards
        </button>
      </motion.section>

      {/* CTA */}
      <motion.section {...fadeUp} className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 px-6 py-12 text-center text-white sm:px-12 sm:py-16">
          <div
            className="absolute -left-16 -top-16 h-48 w-48 rounded-full bg-white/10"
            aria-hidden="true"
          />
          <div
            className="absolute -bottom-20 -right-12 h-56 w-56 rounded-full bg-white/10"
            aria-hidden="true"
          />
          <h2 className="relative text-2xl font-semibold tracking-tight sm:text-3xl">
            Create your free account
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-emerald-50">
            Mark guides as helpful, save tool scenarios, share tips with the community and unlock
            your personal library. It takes about 30 seconds.
          </p>
          <div className="relative mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button
              size="lg"
              className="bg-white text-emerald-700 hover:bg-emerald-50"
              onClick={() => openAuth('register')}
            >
              Get started — it is free
            </Button>
            <Button
              size="lg"
              variant="ghost"
              className="border border-white/40 text-white hover:bg-white/10 hover:text-white"
              onClick={() => navigate('guides')}
            >
              Browse guides first
            </Button>
          </div>
        </div>
      </motion.section>
    </div>
  );
}
