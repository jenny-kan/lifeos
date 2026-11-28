// Shared mappers from Prisma rows to the public API shapes defined in src/lib/types.ts.
// Lives under api/_lib (a private folder) so it is never treated as a route.
import type { Category, Guide, Tip } from '@/generated/prisma/client';
import type { GuideSummary, TipSummary } from '@/lib/types';

export type GuideWithMeta = Guide & {
  category: Category;
  _count?: { helpfulVotes?: number };
};

export type TipWithMeta = Tip & {
  category: Category;
  author?: { reputation: number } | null;
  votes?: { value: number }[];
};

export function toGuideSummary(guide: GuideWithMeta): GuideSummary {
  return {
    id: guide.id,
    slug: guide.slug,
    title: guide.title,
    summary: guide.summary,
    category: {
      slug: guide.category.slug,
      name: guide.category.name,
      icon: guide.category.icon,
    },
    difficulty: guide.difficulty as GuideSummary['difficulty'],
    minutes: guide.minutes,
    premium: guide.premium,
    featured: guide.featured,
    verified: guide.verified,
    views: guide.views,
    helpfulCount: guide._count?.helpfulVotes ?? 0,
    updatedAt: guide.updatedAt.toISOString(),
  };
}

export function toTipSummary(tip: TipWithMeta): TipSummary {
  return {
    id: tip.id,
    title: tip.title,
    content: tip.content,
    category: { slug: tip.category.slug, name: tip.category.name },
    authorName: tip.authorName,
    authorReputation: tip.author?.reputation ?? 0,
    score: tip.score,
    createdAt: tip.createdAt.toISOString(),
    myVote: tip.votes?.[0]?.value ?? 0,
    status: tip.status as TipSummary['status'],
  };
}
