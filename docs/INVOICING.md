# Invoicing

Staff console: **Admin → Invoices** (`/admin/invoices`), **Admin → Customers** (`/admin/customers`).

## What it does

- Dashboard: invoice counts (total, drafts, sent, paid, overdue) and money totals (invoiced, paid, outstanding) for finalised invoices.
- Searchable list (invoice number, customer, project, job address, PO) with status filter; View, Edit draft, PDF and Duplicate on every row.
- Guided creation: customer (search or add inline, with duplicate warning) → branch → invoice details → materials/labor/equipment/other lines → photos → tax and discount → notes → preview → finalise.
- Exact money: all amounts are computed with integer arithmetic (`src/lib/invoicing/money.ts`, unit-tested). The server recomputes every total; the browser's numbers are never trusted.
- Tax is off by default and applies only to lines marked **Taxable**. A discount (amount or percent) is shared across lines in proportion, so tax is charged on the discounted taxable amount.
- Statuses: Draft → Sent (on finalise) → Partially paid / Paid (from recorded payments). Overdue is derived from the due date. Void keeps the record and its number.
- Finalised invoices are locked; the customer copy is stored as a snapshot (`issuedSnapshot`). Changes are made with **Revise** (creates `<number>-R1`; finalising it voids the original as "Replaced by …").
- Payments: cash, check, bank transfer, card, other; date, reference, notes. Overpayment is refused. A mistaken payment is **reversed**, never deleted. Nothing is ever marked paid automatically.
- Photos: uploaded from desktop or phone (drag-and-drop, multiple, camera), resized in the browser to at most 2000 px JPEG, checked again on the server (JPEG/PNG bytes only, 4 MB max). Each photo has a caption, can be linked to a line, and is **internal only** unless "Show on invoice PDF" is on.
- PDF (`@react-pdf/renderer`): letter size, multi-page with repeated table header and "Page X of Y", branch details and logo, bill-to, job site, lines, totals, notes, payment instructions, terms, customer-facing photos. Internal notes and internal photos are never included. Drafts carry a DRAFT watermark.
- Sharing: View, Download, Print, Share PDF (device share sheet), and a revocable **secure link** (`/i/<random 32-character token>`, no-index, works only for finalised, non-void invoices). Email is available **only** when Resend is configured; otherwise the button says "Email not set up".
- History: every create, finalise, payment, reversal, void, revision, photo change, share, print, download and email is recorded with who and when.
- Settings (administrators): invoice numbering (prefix, next number, digits; numbers are taken atomically and never repeat), default due days, default tax rate, default payment instructions, terms and customer note, branches (name, printed company name, address, phone, email, license text, logo, default/active).
- Catalog: name, description, type, unit, default price, category, SKU, active. Lines copy catalog values, so catalog edits never change existing invoices.
- Client portal shows only finalised invoices and uses the same customer-safe PDF.

Nothing is pre-filled that the company has not confirmed: payment instructions, bank details and terms start empty. The first branch is created from the confirmed company details (JLRR Construction, PO Box 3219, 701 N. Loara St., Anaheim, CA 92803, 714-659-7600, info@jlrrconstruction.com) and its license, CSLB Lic. # 1142649. A branch created before the license was added needs it entered in Settings.

## Roles

| Action | Administrator | Office manager | Estimator | Project manager |
|---|---|---|---|---|
| View invoices, PDFs, customers | ✓ | ✓ | ✓ | ✓ |
| Create/edit drafts, photos, finalise, duplicate, revise, share | ✓ | ✓ | ✓ | |
| Add/edit customers | ✓ | ✓ | ✓ | |
| Record/reverse payments, void | ✓ | ✓ | | |
| Edit catalog | ✓ | ✓ | | |
| Settings, numbering, branches | ✓ | | | |

Foremen, employees and clients have no access to invoicing in the staff console. Every check runs on the server.

## Who can sign in

Staff sign in only with **Continue with Google**. Password sign-in and self-registration are closed.

`STAFF_ACCESS` (Vercel, Production, server-only) is the allowlist and the source of each person's role:

```
STAFF_ACCESS="first.person@example.com=ADMINISTRATOR, second.person@example.com=OFFICE_MANAGER"
```

- The Google account must have a Google-verified email matching an entry exactly (case-insensitive).
- Anyone else is signed out immediately after the Google step and shown "not authorized". The same check runs on every staff page, server action, file route and `/api/v1` call, so direct URLs and API calls are refused too.
- The role is written to the user's record at each sign-in, so a role changed in the app is reset to the listed one. To change access, edit `STAFF_ACCESS` and redeploy.
- An empty or missing `STAFF_ACCESS` lets nobody in.

## Turning it on in production (owner steps)

The code is deployed, but the production staff console needs these, in order:

1. **Database migrations.** Production was created with `prisma db push`, so it has no migration history. With the production `DATABASE_URL` in your shell (never commit it):

   ```sh
   npx prisma migrate resolve --applied 0_init        # marks the existing schema as the baseline
   npx prisma migrate deploy                          # applies 20261215000000_invoicing
   ```

   `0_init` is the schema as it was before invoicing. If `migrate deploy` reports drift, stop and compare before going further. The invoicing migration only adds tables, columns and enum values, and makes `Client.email` optional; it deletes nothing.

2. **Supabase** (staff sign-in and private photo storage). Set in Vercel → Project → Environment Variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server only, marked Sensitive) and `STAFF_ACCESS` (see above). In Supabase → Authentication: enable the Google provider, set Site URL to `https://jlrrconstruction.com`, add `https://jlrrconstruction.com/auth/callback` and `https://www.jlrrconstruction.com/auth/callback` to Redirect URLs, and turn off email sign-ups. The app creates a **private** bucket `invoice-files` on the first upload and refuses to use it if it is public. Then create staff users with the right roles.

3. **Email (optional).** `RESEND_API_KEY` (and `RESEND_FROM_EMAIL` on a verified domain) enables the Email button. Without it, invoices are downloaded, printed or shared instead.

4. **Settings.** In Invoices → Settings, review the branch, add a logo and license text if wanted, and write payment instructions and terms.

The production database still contains the template's demo records (clients, invoices). They were not deleted. Decide whether to remove them before using the system; they appear in the invoice list and dashboard totals.

## Local development

`next dev` can run the staff console without Supabase: set `DEV_ADMIN_EMAIL` to the email of an existing staff user in your local database. This only works when `NODE_ENV=development`, outside Vercel, and when Supabase auth is not configured; production builds ignore it. Photos are stored in `.data/invoice-files` (git-ignored) in that mode.

Use a throwaway local database, never production:

```sh
DATABASE_URL=postgresql://…local… npx prisma migrate deploy
DATABASE_URL=postgresql://…local… DEV_ADMIN_EMAIL=you@example.test npm run dev
```
