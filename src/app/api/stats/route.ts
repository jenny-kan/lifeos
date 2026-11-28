import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import type { PublicStats } from '@/lib/types';

export async function GET() {
  try {
    const [guides, members, tipsApproved] = await Promise.all([
      db.guide.count({ where: { published: true } }),
      db.user.count(),
      db.tip.count({ where: { status: 'approved' } }),
    ]);

    const payload: PublicStats = { guides, members, tipsApproved };
    return NextResponse.json(payload);
  } catch (error) {
    console.error('[stats] failed:', error);
    return NextResponse.json({ error: 'Could not load stats.' }, { status: 500 });
  }
}
