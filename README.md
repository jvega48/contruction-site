# JLRR Construction

> **Running the live site?** Start with [`docs/OPERATIONS.md`](./docs/OPERATIONS.md):
> production setup, admin access, projects/photos, invoices, backups and open
> security actions.

A full construction-management SaaS platform: marketing site, client
portal, admin dashboard (CRM, project management, estimating, invoicing,
scheduling, equipment/inventory, reporting, CMS), employee portal, and a
documented REST API — built as a demo of an enterprise construction
business platform.

**Building Excellence. Delivering Quality.**

## Overview

Three portals share one Postgres database via Prisma:

- **Marketing site** (`/`, `/about`, `/services`, `/portfolio`, `/blog`, `/careers`, `/contact`) — public, no auth.
- **Client portal** (`/portal`) — clients track their projects, estimates, invoices (with online payment), schedule, documents, messages, and warranty/service requests.
- **Admin dashboard** (`/admin`) — staff manage CRM leads, projects, estimates, invoices, employees, equipment/inventory, scheduling, reporting, and marketing content (CMS).
- **Employee portal** (`/employee`) — time clock, schedule, safety checklists, time-off requests, announcements.

Every external integration (Stripe, Resend, Twilio, Anthropic) is
null-gated: the app runs and demos fully with zero of them configured,
degrading each feature to a stub (a console-logged email, a disabled
button, a "not configured" message) rather than crashing.

## Architecture

```
                      ┌─────────────────────────┐
                      │        Next.js 16        │
                      │  (App Router, Turbopack)  │
                      │  Server Components +      │
                      │  Server Actions + Route    │
                      │  Handlers (/api/v1/*)      │
                      └────────────┬─────────────┘
                                   │
              ┌────────────────────┼───────────────────────┐
              │                    │                        │
    ┌─────────▼─────────┐ ┌────────▼────────┐   ┌───────────▼───────────┐
    │      Supabase       │ │  Prisma 7 ORM    │   │   Optional services    │
    │  Auth + Storage +    │ │ (@prisma/adapter- │   │  Stripe / Resend /     │
    │  TOTP MFA (AAL2)     │ │  pg driver adapter)│   │  Twilio / Anthropic    │
    └──────────────────────┘ └────────┬─────────┘   │  (env-gated, all       │
                                       │              │  optional for a demo)  │
                             ┌─────────▼─────────┐   └────────────────────────┘
                             │   Postgres (Neon)   │
                             │  or any Postgres URL │
                             └──────────────────────┘
```

Auth and primary data storage are intentionally decoupled: **Supabase**
owns authentication (email/password, OAuth, TOTP MFA) and file storage
(the `documents` bucket); **any Postgres provider** (Neon recommended,
Supabase's own Postgres also works) holds the application data via
Prisma. A `User.authId` column links a Prisma `User` row to its Supabase
`auth.users.id`, resolved by email on first login — so seeded demo users
and staff invited before they've ever signed in both work correctly.

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack, Server Components + Actions) |
| Language | TypeScript 5 (strict) |
| UI | React 19, Tailwind CSS v4, shadcn/ui on Base UI primitives |
| ORM | Prisma 7 (`@prisma/adapter-pg` driver-adapter pattern) |
| Database | Any Postgres — Neon (recommended free tier) or Supabase Postgres |
| Auth / Storage | Supabase (email/password, OAuth, TOTP MFA, file storage) |
| Payments | Stripe (optional) |
| Email | Resend (optional — falls back to console log) |
| SMS | Twilio (optional) |
| AI | Anthropic SDK (optional — project summaries, CRM follow-up drafts) |
| PDF generation | `@react-pdf/renderer` |
| Testing | Vitest + React Testing Library |
| CI | GitHub Actions (`.github/workflows/ci.yml`) — lint, typecheck, test, build; no secrets required |

## Local Development

Requires Node.js 20+.

```bash
git clone <this-repo>
cd ubices-construction
npm install
cp .env.example .env.local   # fill in DATABASE_URL + Supabase vars, see below
npm run setup                # generates Prisma client, pushes schema, seeds demo data
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

`npm run setup` (`scripts/setup.mjs`) is the one-command bootstrap: it
validates `.env.local`, runs `prisma generate`, applies the schema with
`prisma db push`, seeds demo data (skipping if the database is already
seeded), and — if `SUPABASE_SERVICE_ROLE_KEY` is set — creates matching
Supabase auth accounts for every seeded user so demo logins work
immediately. Re-run it any time; it's safe on an already-set-up database.

Useful scripts:

| Command | Does |
|---|---|
| `npm run setup` | Full local bootstrap (see above) |
| `npm run seed:auth` | (Re)create Supabase auth accounts for seeded users only |
| `npm run healthcheck` | Smoke-test a running instance (see below) |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type check |
| `npm test` | Vitest unit tests |
| `npm run deploy` | `setup` → `build` → `start`, chained for a single-command local "production" run |

## Production Deployment

**Recommended path: Vercel (app) + Neon (database) + Supabase (auth/storage).** All three have working free tiers.

1. **Create a Neon database** at [neon.tech](https://neon.tech) — copy the **pooled** connection string (hostname contains `-pooler`).
2. **Create a Supabase project** at [supabase.com](https://supabase.com) — copy the Project URL, anon key, and service_role key from **Project Settings → API**. For JLRR, staff files live in the **private** `invoice-files` bucket (see [`docs/PRODUCTION-READINESS.md`](./docs/PRODUCTION-READINESS.md)); do not create a public bucket for customer documents.
3. **Deploy to Vercel:** import the repo, set the environment variables from the table below in **Project Settings → Environment Variables**, deploy.
**Custom domain (jlrrconstruction.com), DNS, Supabase URLs and email:** follow [`docs/CUSTOM-DOMAIN.md`](./docs/CUSTOM-DOMAIN.md). Run `npm run check:domain` before and after DNS changes.

4. **Database: do NOT run `npm run setup`, `prisma db push` or `prisma db seed` against production.** Production schema changes go only through the reviewed migrations in `prisma/migrations`, after a verified backup, following [`docs/PRODUCTION-READINESS.md`](./docs/PRODUCTION-READINESS.md).

No Dockerfile changes are needed to deploy elsewhere that runs a Node.js
server (Railway, Render, Fly.io) — `Dockerfile` produces a
`next start`-compatible standalone build (`output: "standalone"` in
`next.config.ts`). `docker-compose.yml` is provided for running the built
container locally against your cloud Postgres/Supabase (there is no local
Postgres container — this app targets a cloud Postgres provider):

```bash
docker compose up --build
```

### CI

`.github/workflows/ci.yml` runs lint, typecheck, unit tests, and a full
production build on every push/PR using placeholder env vars — no
repository secrets required, since `next build` and `prisma generate`
don't need a real database or Supabase project.

## Environment Variables

Full reference with purpose and free-tier notes lives in
[`.env.example`](./.env.example) — copy it to `.env.local` and fill in
real values. Summary:

| Variable | Required | Purpose | Free alternative |
|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Yes | Base URL for redirects/links | N/A — always required |
| `DATABASE_URL` | Yes | Postgres connection string (Prisma) | Neon free tier (recommended) or Supabase Postgres |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL | Supabase free tier |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase client key | Supabase free tier |
| `SUPABASE_SERVICE_ROLE_KEY` | Recommended | Server-side admin ops: staff invites, demo user creation | Supabase free tier |
| `DEMO_SEED_PASSWORD` | No | Password for seeded demo logins (default `Demo1234!`) | N/A |
| `STRIPE_SECRET_KEY` | No | "Pay Now" on invoices | Stripe test mode (free) |
| `RESEND_API_KEY` / `RESEND_FROM_EMAIL` / `ADMIN_NOTIFICATION_EMAIL` | No | Transactional email | Resend free tier (3k/mo) |
| `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_FROM_NUMBER` | No | SMS invoice reminders | No real free tier — leave unset for a demo |
| `ANTHROPIC_API_KEY` | No | AI project summaries + CRM email drafts | No free tier, ~$1-3 for a full demo walkthrough |
| `FEATURE_STRIPE_PAYMENTS` / `FEATURE_AI` / `FEATURE_ESIGNATURE` | No | Hide a feature in the UI regardless of API key presence | N/A |

Every optional variable left unset degrades its feature gracefully — see
`.env.example` for exactly what breaks (or doesn't) without each one.

## Demo Credentials

After `npm run setup` completes with `SUPABASE_SERVICE_ROLE_KEY` set, every
seeded user can sign in at `/auth/login` with their email and the password
in `DEMO_SEED_PASSWORD` (default `Demo1234!`):

| Email | Role | Portal |
|---|---|---|
| `admin@ubicesconstruction.com` | Administrator | `/admin` |
| `elena@ubicesconstruction.com` | Office Manager | `/admin` |
| `james@ubicesconstruction.com` | Project Manager | `/admin` |
| `priya@ubicesconstruction.com` | Project Manager | `/admin` |
| `tom@ubicesconstruction.com` | Estimator | `/admin` |
| `carlos@ubicesconstruction.com` | Foreman | `/employee` |
| `sam@ubicesconstruction.com` | Employee | `/employee` |
| `dana@ubicesconstruction.com` | Employee | `/employee` |
| `sarah.mitchell@example.com` | Client | `/portal` |
| `david.chen@example.com` | Client | `/portal` |

MFA is not enforced for these accounts until a user manually enrolls a
TOTP factor from account settings — do that only if you want to see the
AAL2 step-up flow.

If `SUPABASE_SERVICE_ROLE_KEY` wasn't set during setup, run
`npm run seed:auth` once it is, or sign up manually at `/auth/signup`.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `npm run setup` fails with "still placeholders" | Fill in real values for the listed variables in `.env.local`, then re-run. |
| `prisma db push` can't connect | Use Neon's **pooled** connection string (hostname has `-pooler`) and confirm `sslmode=require` is present. |
| Sign-in redirects back to `/auth/login` in a loop | `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY` mismatch, or the user has no matching `authId`-linked `User` row — run `npm run seed:auth` or sign up fresh. |
| Demo login works but shows no data | The Supabase auth account was created without running `prisma db seed` first (or against a different database than the app is reading) — run `npm run setup` against the same `DATABASE_URL` the app uses. |
| File upload / e-signature fails | Create a public `documents` bucket in Supabase Storage (**Storage → New bucket**). |
| AI / Stripe / email / SMS buttons show "not configured" | Expected when the corresponding API key is unset — this is the intended degrade path, not a bug. |
| `next build` fails in CI | CI builds with placeholder env vars (no real DB/Supabase needed) — a failure here usually means a real type/lint error, not a missing secret. |

## Known Limitations

- No dedicated API-key system for the REST API (`/api/v1/*`) — it's session-cookie authenticated only, not meant for third-party integration yet.
- No Gantt/calendar-grid view for scheduling — day-grouped list only.
- E-signature capture is a plain canvas PNG (stored in Supabase Storage), not a compliance-grade e-signature (no audit trail, IP/timestamp binding, or identity verification).
- Careers applications are emailed but not persisted — there's no `JobApplication` table, and the "resume" field is a URL text input, not a real file upload.
- No Stripe webhook route — a successful Checkout payment does not automatically mark an invoice paid; staff reconcile manually via "Record Payment" in `/admin/invoices`.
- `prisma/schema.prisma` ships without a committed migration history — `setup.mjs` uses `prisma db push` rather than `migrate deploy`. Fine for a demo; add a real migration history before this becomes a production system of record.
- `prisma/seed.ts` is not idempotent — re-running it against an already-seeded database throws unique-constraint errors (this is why `setup.mjs` checks row count first rather than re-seeding).

## Future Improvements

- Add a `prisma/migrations` history and switch `setup.mjs`/CI to `prisma migrate deploy`.
- Add a Stripe webhook route (`/api/webhooks/stripe`) to auto-reconcile payments.
- Add an API-key system for `/api/v1/*` so it's usable outside the browser session.
- Replace the plain-canvas e-signature with a compliance-grade flow (audit trail, IP/timestamp binding).
- Add a `JobApplication` model + real file upload for careers applications.
- Add a Gantt/calendar-grid scheduling view.
- Add end-to-end tests (Playwright) covering the seeded demo accounts, complementing the existing Vitest unit tests.
