import { NextResponse } from 'next/server';
import type { Prisma } from '@/generated/prisma/client';
import { db } from '@/lib/db';
import { toGuideSummary } from '@/app/api/_lib/mappers';
import type { GuideListResponse } from '@/lib/types';

const DIFFICULTIES = new Set(['beginner', 'intermediate', 'advanced']);

function parsePositiveInt(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : fallback;
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const q = url.searchParams.get('q')?.trim() ?? '';
    const category = url.searchParams.get('category')?.trim() ?? '';
    const difficulty = url.searchParams.get('difficulty')?.trim() ?? '';
    const sortParam = url.searchParams.get('sort')?.trim() ?? 'featured';
    const premium = url.searchParams.get('premium');
    const page = parsePositiveInt(url.searchParams.get('page'), 1);
    const pageSize = Math.min(24, parsePositiveInt(url.searchParams.get('pageSize'), 9));

    const where: Prisma.GuideWhereInput = { published: true };
    if (q) {
      // PostgreSQL `contains` is case-sensitive, so search case-insensitively.
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { summary: { contains: q, mode: 'insensitive' } },
        { tags: { contains: q, mode: 'insensitive' } },
      ];
    }
    if (category) where.category = { slug: category };
    if (DIFFICULTIES.has(difficulty)) where.difficulty = difficulty;
    if (premium === 'true') where.premium = true;
    if (premium === 'false') where.premium = false;

    let orderBy: Prisma.GuideOrderByWithRelationInput[];
    switch (sortParam) {
      case 'newest':
        orderBy = [{ updatedAt: 'desc' }];
        break;
      case 'popular':
        orderBy = [{ views: 'desc' }];
        break;
      case 'helpful':
        orderBy = [{ helpfulVotes: { _count: 'desc' } }, { views: 'desc' }];
        break;
      case 'featured':
      default:
        orderBy = [{ featured: 'desc' }, { views: 'desc' }];
        break;
    }

    const [total, guides] = await Promise.all([
      db.guide.count({ where }),
      db.guide.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          category: true,
          _count: { select: { helpfulVotes: true } },
        },
      }),
    ]);

    const payload: GuideListResponse = {
      items: guides.map(toGuideSummary),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / pageSize)),
    };
    return NextResponse.json(payload);
  } catch (error) {
    console.error('[guides] list failed:', error);
    return NextResponse.json({ error: 'Could not load guides.' }, { status: 500 });
  }
}
