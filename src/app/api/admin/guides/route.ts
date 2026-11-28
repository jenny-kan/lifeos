import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireStaff } from '@/app/api/_lib/guards';
import { toGuideSummary } from '@/app/api/_lib/mappers';
import type { AdminGuideRow } from '@/lib/types';

export async function GET() {
  const guard = await requireStaff();
  if (guard.response) return guard.response;

  try {
    const guides = await db.guide.findMany({
      orderBy: [{ featured: 'desc' }, { views: 'desc' }],
      include: {
        category: true,
        _count: { select: { helpfulVotes: true } },
      },
    });

    const items: AdminGuideRow[] = guides.map((g) => ({
      ...toGuideSummary(g),
      published: g.published,
    }));
    return NextResponse.json({ items });
  } catch (error) {
    console.error('[admin/guides] list failed:', error);
    return NextResponse.json({ error: 'Could not load guides.' }, { status: 500 });
  }
}
