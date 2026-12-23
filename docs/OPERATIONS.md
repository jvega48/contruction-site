# JLRR Construction: operations handbook

How production is set up and how to run it day to day. Status as of
2026-12-21. Nothing here contains a secret; never paste key values into this
file, a chat, a ticket or a commit.

## 1. Production configuration

| Piece | Where | Notes |
|---|---|---|
| Website + admin | Vercel project `contruction-site`, domain `jlrrconstruction.com` | Deploys automatically from `main` on GitHub (`jvega48/contruction-site`, public repo). Pushing to `main` = deploying to production. |
| Database | Neon project `contruction` (`restless-thunder-01158458`), branch `production` | Prisma schema; 4 migrations applied (`0_init`, `invoicing`, `projects_gallery`, `project_photo_category`). |
| Sign-in | Supabase project `bgxquoxcxuvnrldzbguf` | Email + password only. Site URL `https://jlrrconstruction.com`, redirect `https://jlrrconstruction.com/auth/callback**`. |
| Files | Supabase Storage bucket `invoice-files` (**private**) | Project photos, invoice photos and branch logos. The app refuses to run if the bucket is ever made public. |
| Email | Not configured (`RESEND_API_KEY` unset) | The "Email invoice" button stays off; invoices can be downloaded, printed or shared by secure link. |

Vercel Production environment variables (values only in Vercel):

- `DATABASE_URL`: Neon connection string (Sensitive)
- `NEXT_PUBLIC_SITE_URL`: `https://jlrrconstruction.com`
- `NEXT_PUBLIC_SUPABASE_URL`: Supabase project URL (public by design)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase **publishable** key `sb_publishable_…` (public by design; type Config)
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase **secret** key `sb_secret_…` (Sensitive; server only)
- `STAFF_ACCESS`: who may use the admin and with which role, e.g. `a@x.com=ADMINISTRATOR,b@y.com=ADMINISTRATOR` (Sensitive)

After changing any variable, redeploy the current production deployment
(Vercel → Deployments → ⋯ → Redeploy). `NEXT_PUBLIC_*` values are baked in at
build time, so leave "Use existing Build Cache" unticked.

## 2. Administrator access

Access is decided on the server, on every request:

1. The person must have a Supabase account (created only by
   `scripts/provision-staff.mjs`; public sign-up is switched off and
   redirects to the login page), **and**
2. their email must be listed in `STAFF_ACCESS` (the role comes from there), **and**
3. they must have replaced the temporary password (`must_change_password`).

Current administrators: Jose (active, password set 2026-12-21) and Luis
(account ready, has not signed in yet).

**Giving someone access / sending a setup link** (run from the repo folder,
with `.env.local` holding the Supabase URL and secret key):

```
node scripts/provision-staff.mjs --status person@example.com
node scripts/provision-staff.mjs --setup-link="C:\Users\vegaj\Documents\JLRR-setup-links" --site=https://jlrrconstruction.com person@example.com
```

The link is written to `<email>.txt` in that folder, never printed. It works
**once** and expires after Supabase's "Email OTP expiration" (1 hour by
default), so create it only when the person is ready, and send it privately.
Opening it signs them in and makes them choose their own password.

**Removing someone:** delete their entry from `STAFF_ACCESS` and redeploy.
They are refused on their next request even if their Supabase account stays.

**Forgot password:** `/auth/reset-password` emails a one-time link through
Supabase's built-in mailer. If that mail doesn't arrive, create a setup link
as above.

## 3. Projects and photos (Admin → Projects)

1. **New project** → name, project type (category), general location,
   summary, description. The *Private details* box (customer, job-site
   address, internal notes, budget) is never shown on the website.
2. Save draft → **Choose photos** (JPEG/PNG/WebP, up to 30 MB each, 60 per
   project). Each photo gets a preview and must be labelled **Before**,
   **After**, **During construction** or **Other** before upload. Photos are
   resized and location data is removed.
3. Per photo: caption, description, *Show on the website*, *Make cover*,
   reorder, **Replace** (keeps label and caption) and **Remove**.
4. **Publish to website** (needs at least one photo shown on the website).
   Published projects appear at `/portfolio` with Before & After side by side.
5. **Unpublish** takes it off the website immediately without deleting
   anything; **Archive** hides it from the default admin list as well.
   There is no "delete project" button by design.

Privacy: draft, completed, archived and unpublished projects, and photos with
*Show on the website* off, return 404 publicly. Staff photo URLs
(`/admin/projects/photos/…`) require sign-in.

## 4. Invoices (Admin → Invoices)

1. **New invoice** → pick or add a customer, pick the branch → a draft gets
   the next number (`INV-1001` onwards; change under Invoice Settings).
2. Add lines (Material, Labor, Equipment, Other or from the catalog), optional
   tax and discount, notes, payment instructions, terms. Totals update live.
3. **Preview PDF** at any time (drafts carry a DRAFT watermark).
4. **Finalise and mark sent** freezes the invoice; the PDF is always rebuilt
   from that frozen snapshot, so it never changes afterwards. Corrections use
   **Revise**; cancellations use **Void** (keeps the number).
5. **Record a payment** (cash, check, bank transfer, card, other); balance
   and status (Partially paid / Paid) update automatically. Payments can be
   reversed with a reason.
6. **Share**: Print, Download, or **Create secure link** for the customer
   (a private 192-bit link; drafts and void invoices are never shared;
   **Turn link off** disables it immediately).
7. **History** (Invoice History): search by number, customer or project;
   filter by status, customer and date range; sort; open or download any PDF.

Totals on the Invoices page and the Dashboard count finalised invoices only
(not drafts or void). Invoice photos are private (staff only) unless marked
"Show on invoice PDF".

## 5. Backups and recovery

Neon keeps 6 hours of point-in-time history on the current (Free) plan. On
top of that, take a **named backup branch before any risky change**:

Neon console → Branches → Create branch → name
`backup-YYYY-MM-DD-<reason>`, parent `production`, **Auto-delete: Never**,
"Branch data and schema" → Create. Verify with a row count in its SQL Editor.

Existing backup branches:

| Branch | Taken | Contents |
|---|---|---|
| `backup-2026-12-15` | 2026-12-15 | Before the Dec 16 migrations |
| `backup-2026-12-18-pre-photo-category` | 2026-12-18 | Before the photo-category migration |
| `backup-2026-12-21-pre-sample-cleanup` (`br-flat-paper-afqfjlto`) | 2026-12-21 | Before the template's sample data was removed (11 users, 3 projects, 3 invoices, $79,740 sample outstanding) |

**Restore:** Neon → Backup & Restore (or the branch's "Reset from parent" /
"Restore") to bring `production` back to a backup branch or a point in time.
Neon takes its own backup of the current state as part of a restore. Files in
Supabase Storage are not part of Neon backups.

Do **not** run `npm run setup` or `prisma/seed.ts` against production: the
seed creates the template's fictional company ("Ubices Construction"),
customers and invoices. (`setup.mjs` skips seeding when users exist.)

## 6. Security actions still open

1. **GitHub tokens pasted in chat (Dec 2026): treat as compromised.** Nothing
   in the repo, the git remote or the site uses them (the remote uses Git
   Credential Manager). Revoke them at GitHub → Settings → Developer settings
   → Personal access tokens. Check "Last used" first; nothing should break.
2. **Supabase JWT secret pasted in chat: treat as compromised.** The site uses
   the new `sb_publishable_` / `sb_secret_` keys, not the legacy JWT-based
   anon/service_role keys, and no code reads a JWT secret. Safe order:
   Supabase → Project Settings → JWT Keys → switch to (or rotate to) a new
   asymmetric signing key → then revoke the legacy JWT secret, and under API
   Keys disable the legacy anon/service_role keys. Effect: everyone is signed
   out once and signs in again; nothing else changes.
3. Turn on 2FA for the Vercel, Neon, Supabase and GitHub accounts.
4. Delete local copies of secrets you no longer need (`.env.local` holds the
   Supabase secret key for the admin scripts; it is git-ignored).

## Client Portal sign-in

Customers sign in at `/auth/client/login` (the website's **Client Portal**
button). Staff sign in at `/admin`. Each has its own session cookie, so signing
in or out of one never affects the other. A customer needs a confirmed Supabase
account and a `User` row with role `CLIENT`, the same email, and a `Client`
record whose `userId` points to it. There is no screen or script that sets this
up yet.
