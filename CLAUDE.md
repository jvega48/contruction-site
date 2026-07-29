@AGENTS.md

## Project status (checkpoint 2026-07-18)

Ubices Construction — a full construction management platform (marketing
site, client/admin/employee portals, CRM, PM, invoicing, AI features, etc.)
built from a large spec. Nearly the entire spec is implemented across 3
commits:

1. `3b60f49` — marketing site, Supabase auth, Prisma schema
2. `7db8726` — client portal (projects, invoices, estimates, schedule,
   messages, service requests)
3. `fc2355a` — admin dashboard (CRM, PM, estimating, invoicing, employees,
   equipment/inventory, scheduling, reporting, CMS), employee portal,
   PDF generation, e-signature, AI features (Anthropic), 2FA (Supabase MFA),
   global search, REST API + OpenAPI docs, Twilio SMS, Docker, Vitest suite

**Stack:** Next.js 16 (App Router, Turbopack) + React 19 + TypeScript +
Tailwind v4 + shadcn/ui (Base UI primitives) + Prisma 7 (driver-adapter
architecture, `@prisma/adapter-pg`) + Supabase (auth/storage/MFA) + Stripe +
Twilio + Anthropic SDK — all external integrations gated by env-var
presence and stubbed pending real credentials.

**Resend email (added 2026-07-18):** `src/lib/resend.ts` (client, null if
`RESEND_API_KEY` unset) + `src/lib/email.ts` (`sendEmail`, falls back to
`console.log` when unconfigured, matching the Stripe/Twilio degrade
pattern). Wired into: contact form (`src/components/marketing/contact-form.ts`),
careers application (`src/app/(marketing)/careers/actions.ts` — was
inline in the page, now extracted with zod validation + its own client
component `apply-form.tsx`), invoice sent/paid notifications
(`src/app/admin/invoices/actions.ts`), estimate approve/reject
notifications (`src/app/portal/estimates/[id]/actions.ts`), and service
request submissions (`src/app/portal/service-requests/actions.ts`). All
outbound notifications go to a single `ADMIN_NOTIFICATION_EMAIL` inbox
except invoice emails, which go to the client. Decided **not** to wire
Cloudinary — nothing in the codebase used it and Supabase Storage already
handles uploads; the corresponding block was dropped from `.env.example`.

**E-signature storage fixed:** estimate approval used to store the raw
canvas PNG as a `data:` URL string directly in the `Document.url` column.
It's now decoded and uploaded to the existing Supabase `documents`
storage bucket (same bucket as portal document uploads), so only a
public URL is persisted.

**Not yet done:** No dedicated API-key system for the REST API
(session-cookie auth only). No Gantt/calendar-grid view for scheduling
(day-grouped list only). E-signature capture itself is still a plain
canvas PNG, not compliance-grade — only its storage path changed. Careers
applications still have no `JobApplication` Prisma model (submissions are
emailed but not persisted), and the "resume" field is a URL text input,
not a real file upload.

**Verification status:** `tsc --noEmit` clean, `next build` compiles all
74 routes, `npm test` passes (12 tests). Never tested against a real
logged-in session or real Resend/Supabase/Stripe/Twilio/Anthropic
credentials — `.env.local` is still mostly placeholders (see README.md
for what to configure and how; `SETUP.md` was merged into README and
removed).

**MCP servers:** `filesystem` (rooted at `/Users/jose`) and `token-savior`
were added scoped to this project directory (`claude mcp add -s local`).

## Deployment automation (checkpoint 2026-07-29)

Completed the deployment-readiness/demo-simplification pass. No stack
changes — automation, docs, and scripts only.

- `scripts/env-utils.mjs` — shared `parseEnvFile`/`loadEnv` helper.
- `scripts/setup.mjs` — one-command bootstrap (`npm run setup`): validates
  `.env.local`, `prisma generate`, `prisma db push`, seeds demo data
  (skips if `scripts/check-seeded.mjs` reports existing rows — `seed.ts`
  is not idempotent), then `scripts/create-demo-users.mjs` if
  `SUPABASE_SERVICE_ROLE_KEY` is set.
- `scripts/create-demo-users.mjs` (`npm run seed:auth`) — creates real
  Supabase auth accounts for every seeded `User` row with `authId: null`,
  links `authId` by email. Password from `DEMO_SEED_PASSWORD` (default
  `Demo1234!`).
- `scripts/health-check.mjs` (`npm run healthcheck`) — hits a running
  instance (`BASE_URL` or `NEXT_PUBLIC_SITE_URL`): frontend load, auth
  pages, admin redirect-not-500, `/api/v1/openapi.json`, Prisma DB
  connection, Supabase `documents` bucket, AI-key presence, `.next`
  build artifacts.
- `npm run deploy` = `setup && build && start`.
- `.github/workflows/ci.yml` — lint/typecheck/test/build on push+PR using
  placeholder env vars (`prisma generate`/`next build` don't touch a real
  DB — verified locally with dummy `DATABASE_URL`/Supabase vars).
- Added `export const maxDuration = 30` to all 4 PDF route handlers.
- `docker-compose.yml` simplified: dropped the local Postgres `db`
  service (app targets cloud Neon/Supabase Postgres, not a local
  container); `app` service now just does `env_file: .env.local`.
- `.env.example` reorganized into REQUIRED vs optional, every var
  annotated with purpose/free-alt; removed unused `STRIPE_PUBLISHABLE_KEY`
  / `STRIPE_WEBHOOK_SECRET`; added `DEMO_SEED_PASSWORD`.
- README.md fully rewritten (Overview/Architecture/Tech
  Stack/Local Dev/Production Deployment/Env Vars/Demo
  Credentials/Troubleshooting/Known Limitations/Future Improvements) —
  `SETUP.md` deleted, content absorbed.
- All verification green as of this checkpoint: `tsc --noEmit`, `npm run
  lint`, `npm test` (12 tests), `npm run build` (with placeholder env
  vars, matching what CI does).
