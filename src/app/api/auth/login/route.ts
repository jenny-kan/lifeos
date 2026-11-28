import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import {
  createSessionToken,
  sessionCookieOptions,
  SESSION_COOKIE,
  toPublicUser,
  verifyPassword,
} from '@/lib/auth-server';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`login:${ip}`, 10, 60_000)) {
    return NextResponse.json(
      { error: 'Too many attempts. Please wait a minute and try again.' },
      { status: 429 },
    );
  }

  let body: { email?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  try {
    const user = email
      ? await db.user.findUnique({ where: { email } })
      : null;

    // Generic failure message: never reveal which field was wrong.
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }
    if (user.banned) {
      return NextResponse.json({ error: 'This account has been suspended.' }, { status: 403 });
    }

    const token = await createSessionToken(user.id);
    const res = NextResponse.json({ user: toPublicUser(user) }, { status: 200 });
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
    return res;
  } catch (error) {
    console.error('[auth/login] failed:', error);
    return NextResponse.json({ error: 'Sign in failed. Please try again.' }, { status: 500 });
  }
}
