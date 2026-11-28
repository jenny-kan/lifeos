# Deploying LifeOS to Production

This guide covers running the app on your own infrastructure. The stack is
Next.js 16 (App Router, standalone output), Prisma 7.10 with **PostgreSQL**
via the `@prisma/adapter-pg` driver adapter, and Node.js 20.19+ (or 22.12+).

## 1. Requirements

- Node.js **20.19+ / 22.12+** (24.x recommended) — or Bun 1.2+
- A **PostgreSQL 14+** server (16/17 recommended). Any managed provider works
  (Neon, Supabase, RDS, Cloud SQL, Fly Postgres, or your own instance).
- A process manager (systemd, PM2, Docker) or a platform (Netlify, Fly,
  Render, Railway)

## 2. Install and configure

```bash
bun install                  # or: npm install
cp .env.example .env         # then edit .env (see variables below)
npx prisma generate          # generates src/generated/prisma (required before build)
npx prisma db push           # creates/updates the schema in PostgreSQL
```

Create the first admin **from environment variables** (never seed demo data in
production):

```bash
ADMIN_EMAIL="you@example.com" ADMIN_PASSWORD="A-Strong-Passw0rd" \
  npx tsx scripts/bootstrap-admin.ts
```

## 3. Build and run

```bash
npm run build                # produces .next/standalone (self-contained server)
npm run start                # runs it with NODE_ENV=production
```

## 4. Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string, e.g. `postgresql://user:pass@host:5432/lifeos` |
| `DATABASE_POOL_MAX` | no | Max pooled connections per server instance (default `10`). Lower this on serverless plans that cap connections. |
| `NEXT_PUBLIC_SITE_URL` | recommended | Canonical/OG base URL, e.g. `https://lifeos.example` |
| `FRAME_ANCESTORS` | no | CSP frame allowlist; unset = deny all framing |

**Connection security:** use `sslmode=require` (or `verify-full` with a CA
certificate) in `DATABASE_URL` whenever the database is reachable over a
network — e.g.
`postgresql://user:pass@host:5432/lifeos?sslmode=require`.
Loopback-only development databases may omit it.

**Serverless note (Netlify/Vercel):** each instance holds its own small pool,
so set `DATABASE_POOL_MAX` to match your provider's connection ceiling and
prefer a pooled endpoint (e.g. Neon's pooler or PgBouncer in transaction
mode).

## 5. Production checklist

- [ ] Run `scripts/bootstrap-admin.ts`, then **sign in and change the admin password**
- [ ] Never run `db:seed` (demo content + demo accounts) against production
- [ ] Replace the `@lifeos.example` contact/privacy emails in
      `src/components/platform/footer.tsx`, `about-view.tsx` and `privacy-view.tsx`
- [ ] Enforce TLS on the PostgreSQL connection (`sslmode=require` or stronger)
- [ ] Serve exclusively over HTTPS (HSTS is enabled automatically in production
      builds; terminate TLS at your proxy/CDN)
- [ ] Schedule PostgreSQL backups (`pg_dump`) and test a restore
- [ ] Ship stdout/stderr to a log platform and alert on error-rate spikes and
      repeated 401/429 bursts
- [ ] Re-run `npm audit` after any dependency change

## 6. Migrations

During early development `prisma db push` keeps the schema in sync. When you
have production data, switch to versioned migrations:

```bash
npx prisma migrate dev --name <change>   # create a migration
npx prisma migrate deploy                # apply in production (non-interactive)
```

## 7. Updating

```bash
git pull                     # or copy the new source
bun install                  # or npm install
npx prisma generate
npx prisma migrate deploy    # or: npx prisma db push
npm run build
# restart the process manager
```

## 8. AI assistant (optional)

The assistant widget calls `/api/ai/assistant`, which uses the
`z-ai-web-dev-sdk` server-side. If the SDK is not configured in your
environment the route fails closed: users see a friendly "assistant is
unavailable" message (503) and everything else keeps working. The SDK
initialization credentials come from your deployment environment, never from
the browser bundle.

## 9. Local development database

Any PostgreSQL 14+ server works. The quickest options:

- **Docker:** `docker run -d --name lifeos-pg -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=lifeos -p 5432:5432 postgres:17`
- **Managed:** create a free Neon/Supabase database and copy its connection
  string into `.env`

Then run `npx prisma db push` and (optionally, development only)
`npm run db:seed` for demo content.
