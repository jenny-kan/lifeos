import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireStaff } from '@/app/api/_lib/guards';
import { toGuideSummary } from '@/app/api/_lib/mappers';
import type { AdminGuideRow } from '@/lib/types';

const TOGGLE_KEYS = ['published', 'verified', 'featured', 'premium'] as const;

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const guard = await requireStaff();
  if (guard.response) return guard.response;

  try {
    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
    }

    const data: Record<string, boolean> = {};
    for (const key of TOGGLE_KEYS) {
      const value = body[key];
      if (value !== undefined) {
        if (typeof value !== 'boolean') {
          return NextResponse.json(
            { error: `'${key}' must be a boolean.` },
            { status: 400 },
          );
        }
        data[key] = value;
      }
    }
    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: 'Provide at least one of published, verified, featured or premium.' },
        { status: 400 },
      );
    }

    const { id } = await ctx.params;
    const guide = await db.guide.findUnique({ where: { id } });
    if (!guide) {
      return NextResponse.json({ error: 'Guide not found.' }, { status: 404 });
    }

    const updated = await db.guide.update({
      where: { id },
      data,
      include: {
        category: true,
        _count: { select: { helpfulVotes: true } },
      },
    });

    const payload: AdminGuideRow = { ...toGuideSummary(updated), published: updated.published };
    return NextResponse.json({ guide: payload });
  } catch (error) {
    console.error('[admin/guides] update failed:', error);
    return NextResponse.json({ error: 'Could not update the guide.' }, { status: 500 });
  }
}
