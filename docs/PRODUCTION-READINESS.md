# Production readiness: database, Supabase, deployment

Runbook for turning on staff sign-in, invoicing, invoice history, projects and
the public gallery on https://jlrrconstruction.com. Every step marked
**OWNER** needs the owner's approval or the owner's own login. Nothing here has
been run against production.

## 0. What production is today

- Vercel project `contruction-site`, deploys from `main` (currently `66139dc`).
- Production environment variables: `DATABASE_URL`, `NEXT_PUBLIC_SITE_URL`
  only. No Supabase variables, so `/admin`, `/auth/*` and the portals show
  "not configured"; the public site runs without login.
- No database is attached through Vercel (no Vercel storage, no integrations):
  `DATABASE_URL` points to an external PostgreSQL host. **Which provider is
  not yet confirmed.** To find out without exposing the value: Vercel →
  Project → Settings → Environment Variables → `DATABASE_URL` → reveal, and
  read only the host name (`…neon.tech` = Neon, `…supabase.co` /
  `…pooler.supabase.com` = Supabase, other = ask). Do not paste the full
  string anywhere.
- The live public pages do not read the database at all (the old portfolio
  query is switched off by a flag), so the database's state is unknown from
  the outside.
- Most likely state of that database: created by the template's
  `npm run setup` (`prisma db push` of the original schema, plus demo seed
  data). `prisma/migrations/0_init/migration.sql` is byte-for-byte what that
  original schema produces (checked with `prisma migrate diff`).

## 1. Migrations

| Migration | What it does | Data effect |
|---|---|---|
| `0_init` | The original template schema. | None when *baselined* (see below). |
| `20261215000000_invoicing` | Invoicing tables (lines, attachments, events, branches, catalog, settings), new nullable/defaulted columns, two new `PaymentMethod` values. | Additive. Existing invoices get `invoiceDate` = the day the migration runs (see step 1.6). |
| `20261216000000_projects_gallery` | `GalleryStatus`, `ProjectPhoto`, gallery columns on `Project`, indexes. | Additive. `Project.clientId` becomes optional; the foreign key keeps `ON DELETE RESTRICT`. Existing projects become gallery **Draft** (private). |

No migration contains `DROP`, `TRUNCATE` or `DELETE`.

### Baselining vs creating tables

- `prisma migrate resolve --applied 0_init` **runs no SQL**. It only writes a
  row in `_prisma_migrations` saying "this database already has 0_init". It is
  correct only for a database whose tables already match `0_init` (one made
  by `db push`). On an empty database it would make Prisma believe tables
  exist that do not, and the next migration would fail.
- `prisma migrate deploy` **runs** each migration not yet recorded, in order,
  and records it.
- Running `migrate deploy` on a `db push` database without the baseline is
  refused with `P3005` (schema not empty) and changes nothing.

Rehearsed locally on a throwaway database built exactly like production is
believed to be (db push of the original schema + legacy users, customer,
project, partially paid invoice, payment, portfolio entry): `deploy` without
baseline → P3005, nothing changed; `resolve --applied 0_init` → history row
with 0 steps, no columns created; `deploy` → both migrations applied; then
`migrate status` up to date, `migrate diff` against `schema.prisma` empty,
and every legacy row byte-identical before and after.

### Steps (OWNER approval for each)

1. **Confirm the provider** (section 0) and get the **direct, non-pooled**
   connection string for migrations (Neon: the host *without* `-pooler`).
   Set it only in the shell that runs the commands, never in a file in the
   repo.
2. **Inspect, read-only**:
   `npx prisma migrate status` and `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script > plan.sql`.
   Expected: no `_prisma_migrations` table, and `plan.sql` equal to the two
   new migrations. Also record row counts:
   `SELECT 'User',count(*) FROM "User" UNION ALL SELECT 'Client',count(*) FROM "Client" UNION ALL SELECT 'Project',count(*) FROM "Project" UNION ALL SELECT 'Invoice',count(*) FROM "Invoice" UNION ALL SELECT 'Payment',count(*) FROM "Payment";`
   **Stop if** the database is empty (then it needs `migrate deploy` from
   scratch, no baseline), already has `_prisma_migrations`, or the diff shows
   anything else.
3. **Backup**: `pg_dump --format=custom --no-owner --file=jlrr-prod-YYYYMMDD.dump "<direct url>"`
   with a `pg_dump` at least as new as the server (`SELECT version();`).
   On Neon, additionally create a branch of production as an instant restore
   point. Keep the dump off the repository.
4. **Verify the backup**: `pg_restore --list` succeeds; restore it into a
   scratch database (local or a Neon branch) and compare the row counts from
   step 2.
5. **Baseline and migrate**:
   `npx prisma migrate resolve --applied 0_init` then `npx prisma migrate deploy`.
6. **Optional, separate approval**: `prisma/manual/backfill-legacy-invoice-dates.sql`
   sets pre-existing invoices' `invoiceDate` to the day they were created
   (otherwise Invoice History lists them under the migration day). Only that
   column of those invoices changes. Run in a transaction, check the count,
   commit. Tested locally.
7. **Verify**: `migrate status` up to date, `migrate diff` empty, row counts
   unchanged.

Rollback: restore the backup (or the Neon branch). A manual down script for
the projects migration is in `prisma/rollback/` (drops gallery data; only
with a backup).

Never run `prisma db push`, `prisma migrate reset`, `prisma db seed` or
`npm run setup` against production. `npm run setup` now only runs
`migrate deploy`, and loads demo data only with `--with-demo-data`.

## 2. Supabase (auth + private file storage)

**Status (2026-12-15):** organization "JLRR Construction" (Free plan) and
project "JLRR Construction" created: reference `bgxquoxcxuvnrldzbguf`, URL
`https://bgxquoxcxuvnrldzbguf.supabase.co`, region West US (North
California, `us-west-1`), status Healthy. Data API turned off at creation (the
app uses Supabase only for sign-in and storage); RLS on new tables on.
Bucket `invoice-files` created: private, 0 policies, 5 MB limit, JPEG/PNG
only (the app itself allows 4 MB). Anonymous requests to it are refused.
Anonymous sign-ins and manual linking are off. Steps 1, 2 (keys exist, not
yet copied anywhere) and 6 below are done; Google provider (3–4), URL
configuration (5) and the Vercel variables are not.

Use a **new** Supabase project for JLRR (OWNER creates it; free plan). Do not
reuse the existing unrelated projects.

1. **Create project** "JLRR Construction", region US West. Save the
   database password in the owner's password manager.
2. **Keys** (Project Settings → API): Project URL, `anon` public key,
   `service_role` key.
3. **Google OAuth client** (OWNER, Google Cloud Console → APIs & Services):
   - OAuth consent screen: External; app name "JLRR Construction"; support
     email info@jlrrconstruction.com; scopes only `openid`, `email`,
     `profile` (non-sensitive, no Google verification needed). Either publish
     it, or leave it in *Testing* and add the two staff Gmail addresses as
     test users (extra restriction).
   - Credentials → OAuth client ID → Web application.
     **Authorised redirect URI:** `https://<project-ref>.supabase.co/auth/v1/callback`
     (the Supabase one, not the site's).
4. **Supabase → Authentication → Providers → Google**: enable, paste the
   Google client ID and secret. Leave email/password sign-up off for staff
   (the app only offers Google).
5. **Authentication → URL Configuration**:
   - Site URL: `https://jlrrconstruction.com`
   - Redirect URLs: `https://jlrrconstruction.com/auth/callback**`
     (add `http://localhost:3000/auth/callback**` only for local testing).
6. **Storage**: bucket `invoice-files`, **private** (public off). The app
   creates it private on first use if missing and refuses to run if it is
   public. Invoice photos (`invoices/…`), branch logos (`branches/…`) and
   project photos (`projects/…`) all live there.
   **Policies: add none.** The server reads and writes with the service-role
   key; with no policies the browser (anon/authenticated keys) cannot list or
   read any file. Public gallery photos are streamed by the app's
   `/project-photos/<id>` route only while their project is published.
   Do not create the template's public `documents` bucket.
7. **Do not keep business data in this project's Postgres** unless its Data
   API is disabled or RLS is enabled on every table: the `anon` key is in
   every browser and the Data API would otherwise expose Prisma tables.
8. **Staff accounts**: nothing to create in advance. The first Google
   sign-in of an approved email creates its auth user; the app then creates
   or updates its staff record with the role from `STAFF_ACCESS`. Any other
   Google account is signed out immediately and gets no record. Optional
   hardening once both staff have signed in once: Authentication → Sign In /
   Providers → turn off "Allow new users to sign up".
9. **Roles**: set in `STAFF_ACCESS` (Vercel). Changing a role there takes
   effect at that person's next sign-in, after a redeploy.

## 3. Environment variables (Vercel → Project → Settings → Environment Variables, Production)

| Variable | Where it is used | Value | Status |
|---|---|---|---|
| `DATABASE_URL` | server | pooled connection string | set |
| `NEXT_PUBLIC_SITE_URL` | server + browser | `https://jlrrconstruction.com` | set |
| `NEXT_PUBLIC_SUPABASE_URL` | server + browser (public by design) | `https://<ref>.supabase.co` | to add |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | server + browser (public by design) | anon key | to add |
| `SUPABASE_SERVICE_ROLE_KEY` | **server only**, mark Sensitive | service_role key | to add |
| `STAFF_ACCESS` | **server only**, mark Sensitive | `email=ROLE, email=ROLE` | to add once roles are decided |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `ADMIN_NOTIFICATION_EMAIL` | server | email provider | not configured: emailing invoices stays unavailable |
| `ANTHROPIC_API_KEY`, `STRIPE_SECRET_KEY`, `TWILIO_*` | server | optional features | not configured, not needed |
| `DEV_ADMIN_EMAIL` | local development only | — | never set in Vercel (ignored there anyway) |

Checked: the browser bundles of a production build contain none of
`SUPABASE_SERVICE_ROLE_KEY`, `STAFF_ACCESS`, `DATABASE_URL`, `DEV_ADMIN_EMAIL`.

## 4. Deployment order

1. Verified production backup (1.3–1.4).
2. Approved migrations (1.5, optionally 1.6), verified (1.7).
3. Supabase project, Google OAuth, URLs, bucket (section 2).
4. Roles decided → `STAFF_ACCESS` and Supabase variables set in Vercel.
5. Push the approved commits.
6. Deploy (merge to `main`; Vercel deploys).
7. Verify production (section 5).

Deploying the new code **before** migrating does not break the public site
(tested locally against an unmigrated database: home, contact, blog,
portfolio, sitemap 200; unknown project and photo URLs 404), but staff pages
would error until the migrations run, so keep the order.

## 5. Production verification plan (after deploy, with real staff accounts)

Use clearly marked test records only where noted, and void/archive them
afterwards (nothing is deleted).

- Anonymous: `/admin`, `/admin/invoices/history`, `/api/v1/invoices`,
  `/admin/projects/photos/<id>` → redirect to login / 401.
- Sign in with each approved Google account → console with the expected role;
  sign in with any other Google account → refused, signed out.
- Projects: create a draft "TEST — delete me" project, upload a phone photo
  and a desktop photo, set cover, caption, reorder, mark one private; preview;
  publish; open `/portfolio` and the project page in a private window; check
  the private photo URL returns 404; unpublish → page and photos 404 (an
  already-open browser may show a photo for up to 60 s); archive it.
- Redeploy once and confirm the photos still load (storage persistence).
- Invoices: open existing invoices (amounts, payments unchanged), Invoice
  History search and filters, PDF download, audit history. Create invoices
  only when a real one is due; no fake production transactions.
- Mobile: repeat the photo upload from a phone.

## 6. Staff accounts: email + password (added 2026-12-15)

Staff can sign in with email + password or with Google. Both are limited
to `STAFF_ACCESS`; password accounts must also have been created by
`scripts/provision-staff.mjs` (server-only marker `app_metadata.jlrr_staff`),
so an account someone registers for themselves is refused.

1. OWNER: put `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and
   `SUPABASE_SERVICE_ROLE_KEY` of project `bgxquoxcxuvnrldzbguf` in
   `.env.local` (git-ignored; never commit it).
2. `node scripts/provision-staff.mjs --dry-run <email> <email>`, then without
   `--dry-run`. Each account gets a random 32-character temporary password
   that is never shown or stored, and `must_change_password = true`.
3. Each person gets in by proving they own the address: "Continue with
   Google" (Gmail) or "Forgot password?" (Supabase emails a one-time link;
   its built-in mailer only reaches members of the Supabase organization
   until a mail provider is configured). They must then choose their own
   password (12+ characters) before any staff page, action, file or API
   call works. The flag is cleared only by the server.
4. Vercel → Production: `STAFF_ACCESS="<email>=ADMINISTRATOR, <email>=ADMINISTRATOR"`
   (roles decided 2026-12-15; addresses in the owner's private notes).
5. After both administrators have signed in once: Supabase → Authentication
   → turn off "Allow new users to sign up".

Redirects: Supabase Auth accepts any address on the Site URL's own host
(same scheme, host and port), so `/auth/callback?redirectTo=%2F…` is
accepted; no wildcard is needed.
