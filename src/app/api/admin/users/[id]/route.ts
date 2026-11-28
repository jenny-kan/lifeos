import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/app/api/_lib/guards';
import type { AdminUserRow } from '@/lib/types';

const ROLES = new Set(['member', 'editor', 'admin']);

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin();
  if (guard.response) return guard.response;

  try {
    let body: { role?: unknown; banned?: unknown };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
    }

    const hasRole = body.role !== undefined;
    const hasBanned = body.banned !== undefined;

    if (!hasRole && !hasBanned) {
      return NextResponse.json(
        { error: 'Provide a role and/or banned flag to update.' },
        { status: 400 },
      );
    }

    let role: string | null = null;
    if (hasRole) {
      if (typeof body.role !== 'string' || !ROLES.has(body.role)) {
        return NextResponse.json({ error: 'Role must be member, editor or admin.' }, { status: 400 });
      }
      role = body.role;
    }

    let banned: boolean | null = null;
    if (hasBanned) {
      if (typeof body.banned !== 'boolean') {
        return NextResponse.json({ error: 'Banned must be a boolean.' }, { status: 400 });
      }
      banned = body.banned;
    }

    const { id } = await ctx.params;
    if (id === guard.user!.id) {
      return NextResponse.json(
        { error: 'You cannot change your own role or ban yourself.' },
        { status: 400 },
      );
    }

    const target = await db.user.findUnique({ where: { id } });
    if (!target) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    const updated = await db.user.update({
      where: { id },
      data: {
        ...(role !== null ? { role } : {}),
        ...(banned !== null ? { banned } : {}),
      },
    });

    const payload: AdminUserRow = {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      role: updated.role as AdminUserRow['role'],
      plan: updated.plan as AdminUserRow['plan'],
      reputation: updated.reputation,
      banned: updated.banned,
      createdAt: updated.createdAt.toISOString(),
    };
    return NextResponse.json({ user: payload });
  } catch (error) {
    console.error('[admin/users] update failed:', error);
    return NextResponse.json({ error: 'Could not update the user.' }, { status: 500 });
  }
}
