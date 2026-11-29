// Pure Node crypto helpers for password hashing.
// Deliberately free of any Next.js imports so the seed script can use it too.
import { randomBytes, scryptSync, timingSafeEqual } from 'crypto';

/**
 * Hash a password with scrypt.
 * Format: `<salt-hex>:<hash-hex>` (salt is 16 random bytes, hash is 64 bytes).
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

/**
 * Verify a password against a stored `<salt>:<hash>` value.
 * Returns false for any malformed stored value instead of throwing.
 */
export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const expected = Buffer.from(expectedHex, 'hex');
    if (expected.length === 0) return false;
    const actual = scryptSync(password, salt, expected.length);
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}
