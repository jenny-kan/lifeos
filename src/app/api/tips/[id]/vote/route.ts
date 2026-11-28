import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth-server';

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
    }

    let body: { value?: unknown };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
    }

    const value = body.value;
    if (value !== 1 && value !== -1) {
      return NextResponse.json({ error: 'Vote must be 1 or -1.' }, { status: 400 });
    }

    const { id } = await ctx.params;

    const result = await db.$transaction(async (tx) => {
      const tip = await tx.tip.findUnique({ where: { id } });
      if (!tip || tip.status !== 'approved') return null;

      const existing = await tx.tipVote.findUnique({
        where: { userId_tipId: { userId: user.id, tipId: id } },
      });

      let myVote: number;
      let score: number;
      if (!existing) {
        await tx.tipVote.create({ data: { userId: user.id, tipId: id, value } });
        score = tip.score + value;
        myVote = value;
      } else if (existing.value === value) {
        await tx.tipVote.delete({ where: { id: existing.id } });
        score = tip.score - value;
        myVote = 0;
      } else {
        await tx.tipVote.update({ where: { id: existing.id }, data: { value } });
        score = tip.score + value - existing.value;
        myVote = value;
      }

      const updated = await tx.tip.update({ where: { id }, data: { score } });
      return { score: updated.score, myVote };
    });

    if (result === null) {
      return NextResponse.json({ error: 'Tip not found.' }, { status: 404 });
    }
    return NextResponse.json(result);
  } catch (error) {
    console.error('[tips] vote failed:', error);
    return NextResponse.json({ error: 'Could not record your vote.' }, { status: 500 });
  }
}
