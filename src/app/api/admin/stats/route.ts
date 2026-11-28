import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireStaff } from '@/app/api/_lib/guards';
import type { AdminStats, Role } from '@/lib/types';

export async function GET() {
  const guard = await requireStaff();
  if (guard.response) return guard.response;

  try {
    const [users, guides, tips, pendingTips, viewsAgg, proMembers, categories, topGuideRows, recentUserRows] =
      await Promise.all([
        db.user.count(),
        db.guide.count(),
        db.tip.count(),
        db.tip.count({ where: { status: 'pending' } }),
        db.guide.aggregate({ _sum: { views: true } }),
        db.user.count({ where: { plan: { in: ['pro', 'lifetime'] } } }),
        db.category.findMany({
          include: { _count: { select: { guides: { where: { published: true } } } } },
        }),
        db.guide.findMany({
          where: { published: true },
          orderBy: { views: 'desc' },
          take: 5,
          include: { _count: { select: { helpfulVotes: true } } },
        }),
        db.user.findMany({ orderBy: { createdAt: 'desc' }, take: 5 }),
      ]);

    const payload: AdminStats = {
      users,
      guides,
      tips,
      pendingTips,
      totalViews: viewsAgg._sum.views ?? 0,
      proMembers,
      categories: categories
        .map((c) => ({ name: c.name, guides: c._count.guides }))
        .sort((a, b) => b.guides - a.guides),
      topGuides: topGuideRows.map((g) => ({
        title: g.title,
        slug: g.slug,
        views: g.views,
        helpfulCount: g._count.helpfulVotes,
      })),
      recentUsers: recentUserRows.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role as Role,
        createdAt: u.createdAt.toISOString(),
      })),
    };

    return NextResponse.json(payload);
  } catch (error) {
    console.error('[admin/stats] failed:', error);
    return NextResponse.json({ error: 'Could not load admin stats.' }, { status: 500 });
  }
}
