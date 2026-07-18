@AGENTS.md

## Project status (checkpoint 2026-07-17)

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

**Not yet done:** Resend and Cloudinary are fully unwired (contact form /
careers application just `console.log`). No dedicated API-key system for
the REST API (session-cookie auth only). Document/image uploads need a
real Supabase Storage bucket. No Gantt/calendar-grid view for
scheduling (day-grouped list only). E-signature is a plain canvas PNG
capture, not compliance-grade.

**Verification status:** `tsc --noEmit` clean, `next build` compiles all
74 routes, `npm test` passes (12 tests), and a live dev-server smoke test
confirmed every top-level route responds correctly. Never tested against a
real logged-in session — Supabase/Stripe/Twilio/Anthropic credentials in
`.env.local` are still placeholders.

**MCP servers:** `filesystem` (rooted at `/Users/jose`) and `token-savior`
were added scoped to this project directory (`claude mcp add -s local`).
