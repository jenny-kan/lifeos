import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

const SESSION_KEY_REGEX = /^[A-Za-z0-9_-]+$/;

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`consent:${ip}`, 20, 60_000)) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a minute and try again.' },
      { status: 429 },
    );
  }

  try {
    let body: { analytics?: unknown; functional?: unknown; sessionKey?: unknown };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
    }

    if (typeof body.analytics !== 'boolean' || typeof body.functional !== 'boolean') {
      return NextResponse.json(
        { error: 'Analytics and functional consent must be booleans.' },
        { status: 400 },
      );
    }

    const sessionKey = typeof body.sessionKey === 'string' ? body.sessionKey : '';
    if (sessionKey.length < 8 || sessionKey.length > 64 || !SESSION_KEY_REGEX.test(sessionKey)) {
      return NextResponse.json(
        { error: 'Session key must be 8-64 characters (letters, digits, dashes or underscores).' },
        { status: 400 },
      );
    }

    await db.consentLog.create({
      data: {
        sessionKey,
        analytics: body.analytics,
        functional: body.functional,
      },
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error('[consent] failed:', error);
    return NextResponse.json({ error: 'Could not record your choice.' }, { status: 500 });
  }
}
