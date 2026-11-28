import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import type { Category } from '@/lib/types';

export async function GET() {
  try {
    const categories = await db.category.findMany({
      orderBy: { sort: 'asc' },
      include: {
        _count: { select: { guides: { where: { published: true } } } },
      },
    });

    const payload: Category[] = categories.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description,
      icon: c.icon,
      guideCount: c._count.guides,
    }));
    return NextResponse.json({ categories: payload });
  } catch (error) {
    console.error('[categories] failed:', error);
    return NextResponse.json({ error: 'Could not load categories.' }, { status: 500 });
  }
}
