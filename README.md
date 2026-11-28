# LifeOS

A practical knowledge platform: editor-verified step-by-step guides, smart
productivity tools, and a moderated community tips board.

## What's inside

- **Guides library** — browsable/searchable guides with categories, difficulty,
  sources, and a server-enforced premium paywall (free visitors see a two-step
  preview)
- **Productivity tools** — password generator, savings goal planner, loan
  calculator, compound growth projector, Pomodoro timer, unit converter,
  subscription audit, and time-zone planner — with saveable presets per account
- **Community tips** — member submissions with a staff moderation queue and
  voting
- **Accounts** — session auth (scrypt password hashing, httpOnly cookies),
  self-service password change, data export, and GDPR-style account deletion
- **Admin panel** — stats, content management, member roles and suspension
- **AI assistant** — a scoped, rate-limited coach widget (server-side SDK)
- **Privacy-first** — cookie consent with a logged record, no third-party
  trackers

## Stack

Next.js 16 (App Router, standalone output) · TypeScript · Tailwind CSS 4 +
shadcn/ui · Prisma 7.10 on **PostgreSQL** (`@prisma/adapter-pg` + `pg`) ·
Node.js 20.19+ (or Bun 1.2+)

## Quick start (development)

```bash
bun install                   # or npm install
cp .env.example .env          # point DATABASE_URL at your PostgreSQL server
npx prisma generate
npx prisma db push
npm run db:seed               # optional demo content for local development
npm run dev
```

Any PostgreSQL 14+ server works locally, e.g.:
`docker run -d --name lifeos-pg -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=lifeos -p 5432:5432 postgres:17`

Sign-in for the seeded demo accounts is documented in `prisma/seed.ts`
(development only — never seed a production database).

## Documentation

| Document | Purpose |
| --- | --- |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Install, build, run, back up, tune the connection pool |
| [docs/SECURITY-AUDIT.md](docs/SECURITY-AUDIT.md) | OWASP Top 10:2025 audit report |

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server on port 3000 |
| `npm run build` | Production build (standalone output) |
| `npm run start` | Run the production server |
| `npm run lint` | ESLint |
| `npm run db:push` | Apply the Prisma schema to the database |
| `npm run db:seed` | Seed demo content (development only) |
| `npm run db:generate` | Regenerate the Prisma client after schema edits |
| `npx tsx scripts/bootstrap-admin.ts` | Create/promote the first admin (production-safe) |
| `bash functional-audit.sh` | 55-check functional/security sweep (dev server must be running) |

## Security notes

- Production dependency tree is audit-clean; Prisma is pinned to the latest
  stable 7.x and Next.js to the latest patched 16.x.
- Security headers (CSP, HSTS, nosniff, frame protection) are configured in
  `next.config.ts`.
- Database connections are pooled and time-boxed (statement/connect timeouts).
- See `docs/SECURITY-AUDIT.md` for the full OWASP Top 10:2025 review,
  including the items that require operator action before launch.
