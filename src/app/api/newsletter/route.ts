import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateEmail } from '@/lib/auth-server';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`newsletter:${ip}`, 5, 60_000)) {
    return NextResponse.json(
      { error: 'Too many attempts. Please wait a minute and try again.' },
      { status: 429 },
    );
  }

  try {
    let body: { email?: unknown };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
    }

    const emailResult = validateEmail(body.email);
    if (!emailResult.ok) {
      return NextResponse.json({ error: emailResult.message }, { status: 400 });
    }

    const existing = await db.newsletterSubscriber.findUnique({
      where: { email: emailResult.email },
    });
    if (existing) {
      return NextResponse.json({ ok: true, already: true });
    }

    await db.newsletterSubscriber.create({ data: { email: emailResult.email } });
    return NextResponse.json({ ok: true, already: false }, { status: 201 });
  } catch (error) {
    console.error('[newsletter] failed:', error);
    return NextResponse.json({ error: 'Could not subscribe right now.' }, { status: 500 });
  }
}
