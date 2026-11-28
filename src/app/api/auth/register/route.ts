import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import {
  createSessionToken,
  hashPassword,
  sessionCookieOptions,
  SESSION_COOKIE,
  toPublicUser,
  validateEmail,
  validatePassword,
} from '@/lib/auth-server';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`register:${ip}`, 5, 60_000)) {
    return NextResponse.json(
      { error: 'Too many attempts. Please wait a minute and try again.' },
      { status: 429 },
    );
  }

  let body: { name?: unknown; email?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (name.length < 2 || name.length > 60) {
    return NextResponse.json({ error: 'Name must be between 2 and 60 characters.' }, { status: 400 });
  }

  const emailResult = validateEmail(body.email);
  if (!emailResult.ok) {
    return NextResponse.json({ error: emailResult.message }, { status: 400 });
  }

  const passwordError = validatePassword(body.password);
  if (passwordError) {
    return NextResponse.json({ error: passwordError }, { status: 400 });
  }

  try {
    const existing = await db.user.findUnique({ where: { email: emailResult.email } });
    if (existing) {
      return NextResponse.json(
        { error: 'An account with this email already exists.' },
        { status: 409 },
      );
    }

    const user = await db.user.create({
      data: {
        name,
        email: emailResult.email,
        passwordHash: hashPassword(body.password as string),
        role: 'member',
        plan: 'free',
      },
    });

    const token = await createSessionToken(user.id);
    const res = NextResponse.json({ user: toPublicUser(user) }, { status: 201 });
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
    return res;
  } catch (error) {
    console.error('[auth/register] failed:', error);
    return NextResponse.json({ error: 'Could not create your account. Please try again.' }, { status: 500 });
  }
}
