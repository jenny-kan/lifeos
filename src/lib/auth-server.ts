// Server-side authentication helpers (sessions, cookies, user mapping).
// Import only from API route handlers (uses next/headers).
import { randomBytes } from 'crypto';
import { cookies } from 'next/headers';
import type { User as PrismaUser } from '@/generated/prisma/client';
import { db } from '@/lib/db';
import type { User } from '@/lib/types';

export { hashPassword, verifyPassword } from '@/lib/password-crypto';

export const SESSION_COOKIE = 'lifeos_session';

const SESSION_TTL_DAYS = 30;
const SESSION_TTL_MS = SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  path: '/',
  secure: process.env.NODE_ENV === 'production',
  maxAge: SESSION_TTL_DAYS * 24 * 60 * 60,
};

/**
 * Create a new session row for the user and return the raw token
 * (the token is also the session's primary key).
 */
export async function createSessionToken(userId: string): Promise<string> {
  const token = randomBytes(32).toString('hex');
  await db.session.create({
    data: {
      id: token,
      userId,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    },
  });
  return token;
}

/**
 * Resolve the current user from the session cookie, if any.
 * Expired sessions are deleted on sight; banned users are treated as logged out.
 */
export async function getSessionUser(): Promise<User | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await db.session.findUnique({
    where: { id: token },
    include: { user: true },
  });
  if (!session) return null;

  if (session.expiresAt.getTime() <= Date.now()) {
    await db.session.delete({ where: { id: token } }).catch(() => undefined);
    return null;
  }
  if (session.user.banned) return null;

  return toPublicUser(session.user);
}

/**
 * Map a Prisma user row to the public API shape.
 * NEVER expose passwordHash.
 */
export function toPublicUser(user: PrismaUser): User {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as User['role'],
    plan: user.plan as User['plan'],
    reputation: user.reputation,
    createdAt: user.createdAt.toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Shared validation helpers
// ---------------------------------------------------------------------------

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: unknown): { ok: true; email: string } | { ok: false; message: string } {
  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    return { ok: false, message: 'Enter a valid email address.' };
  }
  return { ok: true, email: email.trim().toLowerCase() };
}

/**
 * Password policy: at least 10 characters with one lowercase letter,
 * one uppercase letter and one digit. Returns a specific message or null when valid.
 */
export function validatePassword(password: unknown): string | null {
  if (typeof password !== 'string' || password.length < 10) {
    return 'Password must be at least 10 characters.';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password needs at least one lowercase letter.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password needs at least one uppercase letter.';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password needs at least one digit.';
  }
  return null;
}
