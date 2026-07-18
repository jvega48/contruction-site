# Ubices Construction

Construction management platform for Ubices Construction — marketing site,
client portal, admin dashboard, CRM, project management, estimating,
invoicing, and more.

**Building Excellence. Delivering Quality.**

## Status

This repository currently has:

- ✅ Marketing website (Home, About, Services, Portfolio, Blog, Careers, Contact)
- ✅ Supabase authentication (email/password, Google/Microsoft OAuth, password reset)
- ✅ Role-based route protection (`/portal` for clients, `/admin` for staff)
- ✅ Prisma schema covering CRM, projects, tasks, estimates, invoices, payments,
  employees, scheduling, equipment, inventory, documents, and more
- 🚧 Client portal, admin dashboard, CRM UI, and other internal modules are
  stubbed as placeholders — build out next

## Tech Stack

- **Frontend:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, shadcn/ui (Base UI primitives)
- **Backend:** Next.js Server Actions/Route Handlers, Prisma ORM 7, PostgreSQL
- **Auth & Storage:** Supabase (Auth, Storage, Realtime)
- **Payments:** Stripe (stubbed — add real keys to enable)
- **Email/SMS:** Resend, Twilio (stubbed)
- **Images:** Cloudinary (stubbed)

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Fill in at minimum:

- `DATABASE_URL` — a PostgreSQL connection string (Supabase project settings > Database)
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` — from Supabase project settings > API

Without real Supabase credentials, the marketing site still renders, but
sign-in/sign-up and any `/portal` or `/admin` routes will not work.

### 3. Set up the database

```bash
npx prisma migrate dev --name init
npx prisma generate
```

This creates the tables defined in `prisma/schema.prisma`. Note: the `User`
table's `id` should mirror the Supabase `auth.users.id` for a given user —
wire up a Supabase database trigger (or a server action on first login) to
insert a matching `User` row when someone signs up.

### 4. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project Structure

```
src/
  app/
    (marketing)/     # Public site: home, about, services, portfolio, blog, careers, contact
    auth/            # Login, signup, password reset, OAuth callback
    portal/          # Client portal (stub — role: CLIENT)
    admin/           # Admin dashboard (stub — role: ADMINISTRATOR/OFFICE_MANAGER)
  components/
    ui/              # shadcn/ui primitives (Base UI based)
    marketing/       # Marketing site sections (hero, header, footer, etc.)
  lib/
    supabase/        # Browser + server Supabase clients
    prisma.ts        # Prisma client singleton (uses @prisma/adapter-pg)
    nav.ts           # Shared nav/company data
  proxy.ts           # Auth session refresh + route protection (Next.js 16 "proxy", formerly middleware)
prisma/
  schema.prisma      # Full data model: CRM, projects, invoices, estimates, employees, etc.
```

## Notes on Next.js 16

This project uses Next.js 16, which has several breaking changes from
earlier versions worth knowing about:

- `middleware.ts` is renamed to `proxy.ts` (see `src/proxy.ts`)
- `params` and `searchParams` in pages are async (`await searchParams`)
- Turbopack is the default bundler for `dev` and `build`

## Deployment

- **App:** Vercel
- **Database/Auth/Storage:** Supabase
- **CDN:** Cloudflare (optional, in front of Vercel)

Set the same environment variables from `.env.example` in your Vercel
project settings before deploying.

## Roadmap

The following modules from the full product spec are not yet built:

- Client portal (project tracking, document uploads, e-signatures, payments)
- Admin dashboard (CRM, project management views, invoicing UI, reporting)
- Estimating and invoicing UI + PDF generation
- Employee portal (clock in/out, GPS tracking, safety checklists)
- Scheduling (drag-and-drop calendar)
- Equipment and inventory management UI
- Document management UI
- Real-time messaging
- AI assistant features
- Stripe billing integration (schema and env vars are in place; UI is not)
