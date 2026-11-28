// One-off cleanup: remove accounts and rows created by the functional audit.
// Run with: bunx tsx scripts/cleanup-audit-data.ts
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString:
      process.env.DATABASE_URL ??
      (() => {
        throw new Error('DATABASE_URL must be set to a PostgreSQL connection string.');
      })(),
  }),
});

async function main() {
  const testEmails = await prisma.user.findMany({
    where: { email: { contains: '@example.com', mode: 'insensitive' } },
    select: { id: true, email: true },
  });
  const ids = testEmails.map((u) => u.id);
  if (ids.length > 0) {
    await prisma.session.deleteMany({ where: { userId: { in: ids } } });
    await prisma.tipVote.deleteMany({ where: { userId: { in: ids } } });
    await prisma.helpfulVote.deleteMany({ where: { userId: { in: ids } } });
    await prisma.toolConfig.deleteMany({ where: { userId: { in: ids } } });
    await prisma.tip.deleteMany({ where: { authorId: { in: ids } } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
  }
  const tips = await prisma.tip.deleteMany({ where: { title: 'Audit test tip' } });
  const news = await prisma.newsletterSubscriber.deleteMany({
    where: { email: { contains: '@example.com', mode: 'insensitive' } },
  });
  const consent = await prisma.consentLog.deleteMany({
    where: { sessionKey: { startsWith: 'audit-session' } },
  });
  console.log(
    `Removed ${ids.length} test users, ${tips.count} test tips, ${news.count} newsletter rows, ${consent.count} consent rows.`,
  );
}

main()
  .catch((e) => {
    console.error('Cleanup failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
