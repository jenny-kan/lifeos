import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth-server';

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
  }

  try {
    const [tips, tipVotes, helpfulVotes, toolConfigs] = await Promise.all([
      db.tip.findMany({ where: { authorId: user.id }, orderBy: { createdAt: 'asc' } }),
      db.tipVote.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'asc' } }),
      db.helpfulVote.findMany({
        where: { userId: user.id },
        include: { guide: { select: { title: true, slug: true } } },
        orderBy: { createdAt: 'asc' },
      }),
      db.toolConfig.findMany({ where: { userId: user.id }, orderBy: { updatedAt: 'asc' } }),
    ]);

    const data = {
      user,
      tips: tips.map((t) => ({
        title: t.title,
        content: t.content,
        status: t.status,
        score: t.score,
        createdAt: t.createdAt.toISOString(),
      })),
      tipVotes: tipVotes.map((v) => ({
        tipId: v.tipId,
        value: v.value,
        createdAt: v.createdAt.toISOString(),
      })),
      helpfulGuides: helpfulVotes.map((v) => ({
        guideTitle: v.guide.title,
        slug: v.guide.slug,
      })),
      toolConfigs: toolConfigs.map((c) => ({
        toolSlug: c.toolSlug,
        name: c.name,
        config: c.config,
        updatedAt: c.updatedAt.toISOString(),
      })),
    };

    return NextResponse.json(data, {
      headers: { 'Content-Disposition': 'attachment; filename="lifeos-data-export.json"' },
    });
  } catch (error) {
    console.error('[account/export] failed:', error);
    return NextResponse.json({ error: 'Could not export your data.' }, { status: 500 });
  }
}
