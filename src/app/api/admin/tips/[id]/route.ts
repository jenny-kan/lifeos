import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireStaff } from '@/app/api/_lib/guards';
import { toTipSummary } from '@/app/api/_lib/mappers';

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const guard = await requireStaff();
  if (guard.response) return guard.response;

  try {
    let body: { status?: unknown };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
    }

    if (body.status !== 'approved' && body.status !== 'rejected') {
      return NextResponse.json({ error: 'Status must be approved or rejected.' }, { status: 400 });
    }

    const { id } = await ctx.params;
    const tip = await db.tip.findUnique({ where: { id } });
    if (!tip) {
      return NextResponse.json({ error: 'Tip not found.' }, { status: 404 });
    }

    const updated = await db.$transaction(async (tx) => {
      const next = await tx.tip.update({ where: { id }, data: { status: body.status as string } });
      if (body.status === 'approved' && tip.status !== 'approved' && tip.authorId) {
        const author = await tx.user.findUnique({ where: { id: tip.authorId } });
        if (author) {
          await tx.user.update({
            where: { id: author.id },
            data: { reputation: { increment: 10 } },
          });
        }
      }
      return next;
    });

    const refreshed = await db.tip.findUnique({
      where: { id: updated.id },
      include: {
        category: true,
        author: { select: { reputation: true } },
      },
    });
    if (!refreshed) {
      return NextResponse.json({ error: 'Tip not found.' }, { status: 404 });
    }

    return NextResponse.json({ tip: toTipSummary(refreshed) });
  } catch (error) {
    console.error('[admin/tips] update failed:', error);
    return NextResponse.json({ error: 'Could not update the tip.' }, { status: 500 });
  }
}
