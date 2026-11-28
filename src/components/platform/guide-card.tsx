'use client';

import { createElement } from 'react';
import { BadgeCheck, Clock, Eye, Lock, ThumbsUp } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { formatCompact } from '@/lib/format';
import { getCategoryIcon } from '@/lib/icon-map';
import type { Difficulty, GuideSummary } from '@/lib/types';
import { cn } from '@/lib/utils';

const DIFFICULTY_BADGE_STYLES: Record<Difficulty, string> = {
  beginner: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  intermediate: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
  advanced: 'bg-rose-500/10 text-rose-700 dark:text-rose-400',
};

const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

export function DifficultyBadge({ difficulty, className }: { difficulty: Difficulty; className?: string }) {
  return (
    <Badge className={cn('border-transparent', DIFFICULTY_BADGE_STYLES[difficulty], className)}>
      {DIFFICULTY_LABELS[difficulty]}
    </Badge>
  );
}

export function GuideCard({ guide, onOpen }: { guide: GuideSummary; onOpen?: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        'group flex h-full w-full flex-col rounded-xl border bg-card p-6 text-left transition',
        'hover:border-primary/40 hover:shadow-md',
        'focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            {createElement(getCategoryIcon(guide.category.icon), {
              className: 'h-4 w-4',
              'aria-hidden': true,
            })}
          </span>
          <span className="truncate text-xs uppercase tracking-wide text-muted-foreground">
            {guide.category.name}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {guide.verified && (
            <Badge className="border-transparent bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
              <BadgeCheck />
              Verified
            </Badge>
          )}
          {guide.premium && (
            <Badge className="border-transparent bg-amber-500/10 text-amber-700 dark:text-amber-400">
              <Lock />
              Pro
            </Badge>
          )}
        </div>
      </div>

      <h3 className="mt-4 line-clamp-2 text-lg font-semibold leading-snug transition-colors group-hover:text-primary">
        {guide.title}
      </h3>
      <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{guide.summary}</p>

      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-4 text-xs text-muted-foreground">
        <DifficultyBadge difficulty={guide.difficulty} />
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {guide.minutes} min
        </span>
        <span className="inline-flex items-center gap-1">
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          {formatCompact(guide.views)}
        </span>
        <span className="inline-flex items-center gap-1">
          <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
          {formatCompact(guide.helpfulCount)}
        </span>
      </div>
    </button>
  );
}
