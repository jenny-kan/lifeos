# LifeOS — Security Audit Report (OWASP Top 10:2025)

**Audit date:** 2026-11-28 (PostgreSQL build)
**Scope:** Full application — Next.js 16 App Router, all API routes, Prisma 7.10.1 + PostgreSQL (driver adapter `@prisma/adapter-pg`), session auth, admin panel, AI assistant, tool presets, community moderation.
**Method:** Static review of every API route and security-relevant module; 55 automated functional/authorization checks; live adversarial probes (SQL injection, stored XSS, oversized payloads, HTTP method abuse, privilege escalation, database-outage failover); HTTP header and cookie inspection; dependency/supply-chain audit; browser-verified rendering and flows.

---

## Summary

| Category (OWASP Top 10:2025) | Status |
| --- | --- |
| A01 Broken Access Control | **Pass** |
| A02 Security Misconfiguration | **Pass** |
| A03 Supply Chain Vulnerabilities | Pass (1 accepted, dev-only advisory) |
| A04 Cryptographic Failures | Pass |
| A05 Injection | Pass |
| A06 Insecure Design | Pass |
| A07 Authentication Failures | Pass |
| A08 Software or Data Integrity Failures | Pass |
| A09 Security Logging & Alerting Failures | Pass |
| A10 Mishandling of Exceptional Conditions | **Pass** (verified via induced database outage) |

**Functional audit:** 55/55 automated checks passing on the PostgreSQL build.
**Open items requiring operator action before commercial launch:** 3 (see end).

---

## A01:2025 — Broken Access Control

- Every `/api/admin/*` route requires `admin` (user management) or `staff` (content moderation) role — anonymous 401, member 403 (all tested live).
- All `/api/account/*` routes derive the acting user from the server-side session; object ownership never comes from client-supplied IDs.
- Admins cannot change their own role or ban themselves (400; code-verified and guarded by ID comparison).
- One vote per user per target is enforced by database unique constraints (`@@unique([userId, guideId])`, `@@unique([userId, tipId])`) — now backed by PostgreSQL unique indexes.
- Premium (paid) guides enforce the paywall **server-side**: anonymous/free visitors receive only the first two steps plus a `lockedSteps` count; the full step list is never serialized (verified by API probes: `2 4` anonymous vs `6 0` for Pro).
- Unpublished guides 404 publicly; pending tips appear only in the staff moderation queue.
- Session cookie: `httpOnly`, `SameSite=Lax`, `Secure` in production, 30-day expiry, server-side revocation (sessions are opaque database rows).

## A02:2025 — Security Misconfiguration

- Security headers verified live on the running app: CSP (`default-src 'self'`; `object-src 'none'`; `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera/mic/geo/payment/usb disabled), `Cross-Origin-Opener-Policy: same-origin`, `X-Frame-Options: DENY`, HSTS in production builds.
- `X-Powered-By` disabled; no framework/version fingerprints in responses.
- Dev-only CSP relaxations (`unsafe-eval`, `ws:`) apply only when `NODE_ENV=development`; the production build drops them automatically.
- Error responses return generic messages; details (including database error objects) are logged server-side only — verified during the induced-outage test that no connection string, host, or credentials appear in logs or responses.
- No debug routes, no demo credentials in the UI or client bundle, no scaffold endpoints.
- **Known limitation (documented):** `script-src` includes `'unsafe-inline'` because Next.js App Router injects inline bootstrap scripts. A nonce-based CSP can be layered via middleware later; all other directives are strict and `connect-src 'self'` blocks external exfiltration.

## A03:2025 — Supply Chain Vulnerabilities

- Production dependency tree audit-clean (verified against the refreshed lockfile, runtime-only scope).
- Prisma pinned to **7.10.1** (latest stable 7.x; 8.x is RC only), Next.js **16.4.6** (patched), exact-version pinning for critical packages; `bun.lock` committed as the single lockfile.
- Runtime database drivers are `@prisma/adapter-pg` + `pg` (pure JS, no native build step — smaller supply-chain surface than the previous native `better-sqlite3`).
- Package lifecycle scripts are blocked by default in this environment (`bun pm untrusted` clean apart from one dev-tooling check that remains blocked).
- **Accepted risk (dev tooling only):** `effect@3.20.0` (ReDoS in schema parsing) is reachable only through the `prisma` CLI devDependency. It is not imported by any runtime code path and cannot be triggered by remote input. Revisit when Prisma ships an updated `@prisma/config`.

## A04:2025 — Cryptographic Failures

- Passwords hashed with **scrypt** (16-byte random salt, 64-byte derived key); verification uses `timingSafeEqual`.
- Session tokens are 32 random bytes (`crypto.randomBytes`), used as opaque database keys — nothing decodable client-side.
- Password hashes never leave the server (`toPublicUser` maps explicit fields only; verified in API responses).
- Database credentials live only in `DATABASE_URL` server-side; `.env` is gitignored; `.env.example` ships with placeholders, not secrets.
- Production database connections should enforce TLS — documented in DEPLOYMENT.md (the local sandbox uses loopback + SCRAM-SHA-256).

## A05:2025 — Injection

- All database access goes through Prisma's parameterized query engine; **zero** `$queryRaw`/`$executeRaw` usages (grep-verified).
- Live SQL-injection probes on the search parameter (`'; DROP TABLE Guide;--`, `' OR 1=1 --`) returned normal empty results, all 11 tables intact.
- Stored-XSS probe: a tip containing `<img src=x onerror=...>` and `<script>` payloads was submitted, approved by an admin, and rendered in the browser **as escaped text with zero injected DOM nodes** (React escaping; no `dangerouslySetInnerHTML` on user content — the only usage is a static, app-defined JSON-LD block).
- Source URLs are validated to absolute `http(s)` before being rendered as links (blocks `javascript:` schemes); external links carry `rel="noopener noreferrer"`.
- All request bodies are parsed with strict `typeof` checks, enum whitelists, and length caps before use.
- PostgreSQL search filters use `mode: 'insensitive'` (parameterized `ILIKE`), preserving case-insensitive search without string concatenation.

## A06:2025 — Insecure Design

- Rate limiting on abuse-prone endpoints (all live-verified, 429 observed): login 10/min/IP, registration 5/min/IP, newsletter 5/min/IP, consent logging 20/min/IP, tip creation 5/min/user, AI assistant 15/5min/IP.
- Community content is quarantined (`pending`) until staff approval — nothing user-generated is published without moderation.
- Tool presets capped at 50/user; pagination caps (`pageSize` ≤ 24) prevent scraping/enumeration.
- Database connection pool is bounded (`DATABASE_POOL_MAX`, default 10) with statement and connect timeouts (15s/10s) so a pathological query cannot pin workers.
- Newsletter endpoint does not confirm existence beyond "already subscribed" and is rate limited.
- GDPR: account deletion cascades sessions/votes/presets while preserving denormalized authorship on published content; full data-export endpoint provided; cookie consent is logged with a record.

## A07:2025 — Authentication Failures

- Login returns a single generic "Invalid email or password" for unknown email and wrong password (no account enumeration; tested).
- Password policy: ≥10 characters with lower/upper/digit, enforced client- and server-side (tested: weak passwords rejected 400).
- Password change requires the current password; old password rejected after change (tested).
- Banned users: login blocked and existing sessions treated as logged out immediately.
- Session fixation: a fresh random token is issued at every login; expiry enforced server-side (expired sessions deleted on sight).
- Registration revealing existing emails (409) is an accepted UX tradeoff, mitigated by the 5/min/IP rate limit.

## A08:2025 — Software or Data Integrity Failures

- No `eval`, `new Function`, or dynamic code execution in application code (grep-verified).
- All persisted JSON (`Guide.sources`, `ToolConfig.config`) is parsed defensively: `try/catch` + shape validation before use; malformed values degrade to safe defaults rather than crashing.
- Lockfile committed; production dependencies pinned; the build fails on TypeScript errors (`ignoreBuildErrors: false`).
- AI assistant route constrains the system prompt, caps history (20 messages, 2000 chars each, strict role/content validation) and cannot be steered to fetch URLs.
- In-memory rate-limiter state is bounded (5,000 keys with opportunistic cleanup) to prevent memory exhaustion.

## A09:2025 — Security Logging & Alerting Failures

- All server-side failures log structured messages (`[route] action failed:`) with the error object — server-side only, never to clients.
- Verified during the induced database outage: failure events (query errors, auth failures) are logged with full context **without leaking credentials or connection strings**.
- Security-relevant events (failed logins, rate-limit hits, admin/moderation actions) are observable in the logs.
- Admin dashboard surfaces operational stats (member growth, moderation queue, engagement).

**Limitation / operator action:** logs are stdout/stderr only — ship them to a log platform and **configure alerting on error-rate spikes and repeated 401/429 bursts** (see DEPLOYMENT.md).

## A10:2025 — Mishandling of Exceptional Conditions

**Verified by induced-failure testing** (PostgreSQL stopped mid-run):

- API routes fail **closed and quiet**: generic JSON errors with 500, no stack traces, no driver details, no connection strings — while the log retained the operator-side detail.
- The static application shell kept rendering (200) during the outage; only data-dependent sections degraded.
- The connection pool recovered automatically when the database returned — no restart, no zombie state, no duplicated sessions.
- Invalid input shapes (malformed JSON, oversized bodies, wrong types, unknown enum values) produce precise 400s, never 500s.
- Unsupported HTTP methods return 405 instead of falling through.

---

## Operator checklist (before commercial launch)

1. **Never seed production** — create the first admin via `scripts/bootstrap-admin.ts` from environment variables, then rotate the password.
2. **Replace the `@lifeos.example` contact/privacy emails** and set `NEXT_PUBLIC_SITE_URL`; enforce TLS on the PostgreSQL connection (`sslmode=require` or stronger) outside loopback.
3. **Independent penetration test** before processing significant user data, and legal review of the privacy policy. This audit is thorough but is not a substitute for external review.

## Verification evidence

- 55/55 automated functional/authorization checks passing on the PostgreSQL build (`functional-audit.sh`).
- Adversarial probes executed live: SQLi (2 payloads, tables intact), stored XSS (escaped, 0 DOM injections), oversized payload (400), method abuse (405), rate limits (429), premium gate (anonymous vs Pro), privilege escalation (401/403), database outage (fail-safe + recovery).
- `eslint` clean; production dependency audit clean (one documented dev-only advisory).
- Browser-verified on PostgreSQL: rendering, search, auth, voting, moderation, tools, consent, AI assistant, mobile layout, sticky footer — zero console errors.
