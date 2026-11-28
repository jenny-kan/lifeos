import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireStaff } from '@/app/api/_lib/guards';
import { toTipSummary } from '@/app/api/_lib/mappers';
import type { TipSummary } from '@/lib/types';

export async function GET() {
  const guard = await requireStaff();
  if (guard.response) return guard.response;

  try {
    const tips = await db.tip.findMany({
      include: {
        category: true,
        author: { select: { reputation: true } },
      },
    });

    // Pending items first, then by score descending.
    tips.sort((a, b) => {
      const aPending = a.status === 'pending' ? 0 : 1;
      const bPending = b.status === 'pending' ? 0 : 1;
      return aPending - bPending || b.score - a.score;
    });

    const items: TipSummary[] = tips.map(toTipSummary);
    return NextResponse.json({ items });
  } catch (error) {
    console.error('[admin/tips] list failed:', error);
    return NextResponse.json({ error: 'Could not load tips.' }, { status: 500 });
  }
}
