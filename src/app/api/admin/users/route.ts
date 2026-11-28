import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/app/api/_lib/guards';
import type { AdminUserRow } from '@/lib/types';

export async function GET() {
  const guard = await requireAdmin();
  if (guard.response) return guard.response;

  try {
    const users = await db.user.findMany({ orderBy: { createdAt: 'desc' } });

    const items: AdminUserRow[] = users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role as AdminUserRow['role'],
      plan: u.plan as AdminUserRow['plan'],
      reputation: u.reputation,
      banned: u.banned,
      createdAt: u.createdAt.toISOString(),
    }));
    return NextResponse.json({ items });
  } catch (error) {
    console.error('[admin/users] list failed:', error);
    return NextResponse.json({ error: 'Could not load users.' }, { status: 500 });
  }
}
