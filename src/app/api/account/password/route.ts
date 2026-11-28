import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import {
  getSessionUser,
  hashPassword,
  validatePassword,
  verifyPassword,
} from '@/lib/auth-server';

export async function PATCH(req: Request) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
  }

  try {
    let body: { current?: unknown; next?: unknown };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
    }

    const current = typeof body.current === 'string' ? body.current : '';
    const next = typeof body.next === 'string' ? body.next : '';

    const user = await db.user.findUnique({ where: { id: sessionUser.id } });
    if (!user || !verifyPassword(current, user.passwordHash)) {
      return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 401 });
    }

    const passwordError = validatePassword(next);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    await db.user.update({
      where: { id: user.id },
      data: { passwordHash: hashPassword(next) },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[account/password] failed:', error);
    return NextResponse.json({ error: 'Could not change your password.' }, { status: 500 });
  }
}
