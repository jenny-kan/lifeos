import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth-server';

export async function POST(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
    }

    const { slug } = await ctx.params;
    const guide = await db.guide.findUnique({ where: { slug } });
    if (!guide || !guide.published) {
      return NextResponse.json({ error: 'Guide not found.' }, { status: 404 });
    }

    const existing = await db.helpfulVote.findUnique({
      where: { userId_guideId: { userId: user.id, guideId: guide.id } },
    });

    if (existing) {
      await db.helpfulVote.delete({ where: { id: existing.id } });
    } else {
      await db.helpfulVote.create({ data: { userId: user.id, guideId: guide.id } });
    }

    const helpfulCount = await db.helpfulVote.count({ where: { guideId: guide.id } });
    return NextResponse.json({ helpful: !existing, helpfulCount });
  } catch (error) {
    console.error('[guides] helpful toggle failed:', error);
    return NextResponse.json({ error: 'Could not record your vote.' }, { status: 500 });
  }
}
