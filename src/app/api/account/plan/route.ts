import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser, toPublicUser } from '@/lib/auth-server';

const PLANS = new Set(['free', 'pro', 'lifetime']);

export async function POST(req: Request) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
  }

  try {
    let body: { plan?: unknown };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
    }

    if (typeof body.plan !== 'string' || !PLANS.has(body.plan)) {
      return NextResponse.json({ error: 'Plan must be free, pro or lifetime.' }, { status: 400 });
    }

    const updated = await db.user.update({
      where: { id: sessionUser.id },
      data: { plan: body.plan },
    });

    return NextResponse.json({ user: toPublicUser(updated) });
  } catch (error) {
    console.error('[account/plan] failed:', error);
    return NextResponse.json({ error: 'Could not update your plan.' }, { status: 500 });
  }
}
