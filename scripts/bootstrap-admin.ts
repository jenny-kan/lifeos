// Production-safe admin bootstrap.
// Creates (or promotes) the first admin account from environment variables.
// NEVER ships demo credentials. Run:
//   ADMIN_EMAIL="you@example.com" ADMIN_PASSWORD="a-strong-password" \
//     bunx tsx scripts/bootstrap-admin.ts
import { readFileSync } from 'node:fs';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { hashPassword } from '../src/lib/password-crypto';

function loadDatabaseUrl(): string {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  try {
    for (const line of readFileSync('.env', 'utf8').split('\n')) {
      const match = line.match(/^\s*DATABASE_URL\s*=\s*(.*)\s*$/);
      if (match) {
        const value = match[1].replace(/^["']|["']$/g, '');
        if (value) return value;
      }
    }
  } catch {
    // .env is optional.
  }
  throw new Error('DATABASE_URL is not set.');
}

function fail(message: string): never {
  console.error(`Error: ${message}`);
  process.exit(1);
}

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? '';

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fail('Set ADMIN_EMAIL to a valid email address.');
  }
  if (
    password.length < 10 ||
    !/[a-z]/.test(password) ||
    !/[A-Z]/.test(password) ||
    !/[0-9]/.test(password)
  ) {
    fail(
      'Set ADMIN_PASSWORD to at least 10 characters with one lowercase letter, one uppercase letter and one digit.',
    );
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: loadDatabaseUrl() }),
  });

  try {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      if (existing.role === 'admin' && !existing.banned) {
        console.log(`Admin account ${email} already exists — nothing to do.`);
        return;
      }
      await prisma.user.update({
        where: { id: existing.id },
        data: { role: 'admin', banned: false },
      });
      console.log(`Existing account ${email} promoted to admin.`);
      return;
    }

    await prisma.user.create({
      data: {
        email,
        name: email.split('@')[0],
        passwordHash: hashPassword(password),
        role: 'admin',
        plan: 'lifetime',
      },
    });
    console.log(`Admin account ${email} created. Change the password after first sign-in.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error('Bootstrap failed:', e);
  process.exit(1);
});
