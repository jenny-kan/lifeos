// Prisma 7 client (driver-adapter based, no Rust query engine).
// The generated client lives in src/generated/prisma (see prisma/schema.prisma).
//
// Database: PostgreSQL, accessed over TCP via the `pg` driver adapter.
// DATABASE_URL must be a postgres:// or postgresql:// connection string,
// e.g. postgresql://user:password@host:5432/lifeos
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createDb(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString || !/^postgres(ql)?:\/\//.test(connectionString)) {
    throw new Error(
      'DATABASE_URL must be set to a PostgreSQL connection string, e.g. postgresql://user:password@host:5432/lifeos',
    );
  }

  const adapter = new PrismaPg({
    connectionString,
    // Connection pool limits. Override via DATABASE_POOL_MAX when the
    // hosting platform supplies its own guidance (e.g. serverless pools).
    max: Number(process.env.DATABASE_POOL_MAX ?? 10),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    // Never let the driver parse timestamps itself; Prisma handles dates.
    // Keep statement timeouts tight so a slow query cannot pin a worker.
    statement_timeout: 15_000,
    query_timeout: 15_000,
  });

  return new PrismaClient({ adapter });
}

export const db = globalForPrisma.prisma ?? createDb();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db;
