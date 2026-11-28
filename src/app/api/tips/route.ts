import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth-server';
import { checkRateLimit } from '@/lib/rate-limit';
import { toTipSummary } from '@/app/api/_lib/mappers';
import type { TipListResponse } from '@/lib/types';

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const status = url.searchParams.get('status')?.trim() ?? 'approved';
    const sort = url.searchParams.get('sort')?.trim() ?? 'top';
    const category = url.searchParams.get('category')?.trim() ?? '';
    const limitRaw = Number.parseInt(url.searchParams.get('limit') ?? '50', 10);
    const limit = Number.isFinite(limitRaw) && limitRaw >= 1 ? Math.min(100, limitRaw) : 50;

    const user = await getSessionUser();

    if (status === 'mine') {
      if (!user) {
        return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
      }
      const where = {
        authorId: user.id,
        ...(category ? { category: { slug: category } } : {}),
      };
      const [total, tips] = await Promise.all([
        db.tip.count({ where }),
        db.tip.findMany({
          where,
          orderBy: sort === 'new' ? { createdAt: 'desc' } : { score: 'desc' },
          take: limit,
          include: {
            category: true,
            author: { select: { reputation: true } },
            votes: { where: { userId: user.id }, select: { value: true } },
          },
        }),
      ]);
      const payload: TipListResponse = { items: tips.map(toTipSummary), total };
      return NextResponse.json(payload);
    }

    const where = {
      status,
      ...(category ? { category: { slug: category } } : {}),
    };
    const [total, tips] = await Promise.all([
      db.tip.count({ where }),
      db.tip.findMany({
        where,
        orderBy: sort === 'new' ? { createdAt: 'desc' } : { score: 'desc' },
        take: limit,
        include: {
          category: true,
          author: { select: { reputation: true } },
          votes: user ? { where: { userId: user.id }, select: { value: true } } : false,
        },
      }),
    ]);

    const payload: TipListResponse = { items: tips.map(toTipSummary), total };
    return NextResponse.json(payload);
  } catch (error) {
    console.error('[tips] list failed:', error);
    return NextResponse.json({ error: 'Could not load tips.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
    }
    if (!checkRateLimit(`tip-create:${user.id}`, 5, 60_000)) {
      return NextResponse.json(
        { error: 'You are posting a little too fast. Please wait a minute.' },
        { status: 429 },
      );
    }

    let body: { title?: unknown; content?: unknown; categoryId?: unknown };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
    }

    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (title.length < 5 || title.length > 120) {
      return NextResponse.json({ error: 'Title must be between 5 and 120 characters.' }, { status: 400 });
    }
    const content = typeof body.content === 'string' ? body.content.trim() : '';
    if (content.length < 20 || content.length > 2000) {
      return NextResponse.json({ error: 'Content must be between 20 and 2000 characters.' }, { status: 400 });
    }

    const category =
      typeof body.categoryId === 'string' && body.categoryId.trim()
        ? await db.category.findUnique({ where: { id: body.categoryId.trim() } })
        : null;
    if (!category) {
      return NextResponse.json({ error: 'Pick a valid category.' }, { status: 400 });
    }

    const tip = await db.tip.create({
      data: {
        title,
        content,
        categoryId: category.id,
        authorId: user.id,
        authorName: user.name,
        status: 'pending',
        score: 0,
      },
      include: {
        category: true,
        author: { select: { reputation: true } },
      },
    });

    return NextResponse.json({ tip: toTipSummary(tip) }, { status: 201 });
  } catch (error) {
    console.error('[tips] create failed:', error);
    return NextResponse.json({ error: 'Could not submit your tip.' }, { status: 500 });
  }
}
