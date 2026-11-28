// Route guards for staff-only endpoints (admin + editor) and admin-only endpoints.
import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth-server';
import type { User } from '@/lib/types';

type GuardResult = { user: User; response?: undefined } | { user?: undefined; response: NextResponse };

export async function requireStaff(): Promise<GuardResult> {
  const user = await getSessionUser();
  if (!user) {
    return { response: NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 }) };
  }
  if (user.role !== 'admin' && user.role !== 'editor') {
    return { response: NextResponse.json({ error: 'Admin access required.' }, { status: 403 }) };
  }
  return { user };
}

export async function requireAdmin(): Promise<GuardResult> {
  const user = await getSessionUser();
  if (!user) {
    return { response: NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 }) };
  }
  if (user.role !== 'admin') {
    return { response: NextResponse.json({ error: 'Admin access required.' }, { status: 403 }) };
  }
  return { user };
}
