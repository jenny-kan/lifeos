import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { db } from '@/lib/db';
import { SESSION_COOKIE } from '@/lib/auth-server';

export async function POST() {
  try {
    const store = await cookies();
    const token = store.get(SESSION_COOKIE)?.value;
    if (token) {
      await db.session.delete({ where: { id: token } }).catch(() => undefined);
    }
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, '', { path: '/', maxAge: 0 });
    return res;
  } catch (error) {
    console.error('[auth/logout] failed:', error);
    return NextResponse.json({ error: 'Sign out failed. Please try again.' }, { status: 500 });
  }
}
