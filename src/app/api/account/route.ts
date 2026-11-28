import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser, SESSION_COOKIE } from '@/lib/auth-server';

export async function DELETE() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
  }

  try {
    // Cascades: sessions, tipVotes, helpfulVotes, toolConfigs.
    // Tips and guides survive via denormalized authorName with authorId set null (GDPR erasure).
    await db.user.delete({ where: { id: user.id } });

    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, '', { path: '/', maxAge: 0 });
    return res;
  } catch (error) {
    console.error('[account] delete failed:', error);
    return NextResponse.json({ error: 'Could not delete your account.' }, { status: 500 });
  }
}
