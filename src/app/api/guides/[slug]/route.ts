import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth-server';
import { toGuideSummary } from '@/app/api/_lib/mappers';
import type { GuideDetail, GuideSource } from '@/lib/types';

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await ctx.params;
    const user = await getSessionUser();

    const guide = await db.guide.findUnique({
      where: { slug },
      include: {
        category: true,
        steps: { orderBy: { order: 'asc' } },
        helpfulVotes: {
          where: { userId: user?.id ?? '' },
          select: { id: true },
        },
        _count: { select: { helpfulVotes: true } },
      },
    });

    if (!guide || !guide.published) {
      return NextResponse.json({ error: 'Guide not found.' }, { status: 404 });
    }

    // Premium gate (server-side): only paid members and staff receive the full
    // step list. Free visitors get the first two steps as a preview plus the
    // number of withheld steps so the UI can render the paywall.
    const paid =
      !!user &&
      (user.plan === 'pro' ||
        user.plan === 'lifetime' ||
        user.role === 'admin' ||
        user.role === 'editor');
    const locked = guide.premium && !paid;
    const stepsToSend = locked ? guide.steps.slice(0, 2) : guide.steps;
    const lockedCount = guide.steps.length - stepsToSend.length;

    // Count the visit before responding.
    await db.guide
      .update({ where: { id: guide.id }, data: { views: { increment: 1 } } })
      .catch(() => undefined);

    const related = await db.guide.findMany({
      where: {
        categoryId: guide.categoryId,
        published: true,
        id: { not: guide.id },
      },
      orderBy: [{ helpfulVotes: { _count: 'desc' } }, { views: 'desc' }],
      take: 3,
      include: {
        category: true,
        _count: { select: { helpfulVotes: true } },
      },
    });

    let sources: GuideSource[] = [];
    try {
      const parsed: unknown = JSON.parse(guide.sources);
      if (Array.isArray(parsed)) {
        sources = parsed.filter(
          (s): s is GuideSource =>
            typeof s === 'object' &&
            s !== null &&
            typeof (s as GuideSource).title === 'string' &&
            typeof (s as GuideSource).url === 'string' &&
            // Only absolute http(s) URLs may be rendered as links.
            /^https?:\/\//i.test((s as GuideSource).url),
        );
      }
    } catch {
      sources = [];
    }

    const detail: GuideDetail = {
      ...toGuideSummary({ ...guide, views: guide.views + 1 }),
      steps: stepsToSend.map((s) => ({
        id: s.id,
        order: s.order,
        title: s.title,
        content: s.content,
        tip: s.tip,
      })),
      lockedSteps: lockedCount,
      sources,
      tags: guide.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      authorName: guide.authorName,
      helpful: guide.helpfulVotes.length > 0,
      related: related.map(toGuideSummary),
    };

    return NextResponse.json({ guide: detail });
  } catch (error) {
    console.error('[guides] detail failed:', error);
    return NextResponse.json({ error: 'Could not load this guide.' }, { status: 500 });
  }
}
