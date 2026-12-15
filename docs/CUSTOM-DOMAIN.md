# Custom domain: jlrrconstruction.com

Goal: the app at **https://jlrrconstruction.com** (www redirects to it), with
**info@jlrrconstruction.com** (Google Workspace) as the official company
email, without interrupting company email.

Run `npm run check:domain` before and after every DNS change. It is
read-only: it confirms the Google Workspace records are intact and checks
HTTPS, the www redirect, canonical URLs, robots.txt, the contact email and
the API. It reads DNS from Google's public DNS over HTTPS and sends its web
requests to the addresses public DNS returns. Some networks answer every
port-53 DNS query from their own cache, even one addressed to 8.8.8.8, so a
plain lookup can keep showing old records for hours. The checker prints what
this machine's own resolver sees as an INFO line.

## 1. Where things stand

**Update, 2026-12-15: cutover done.** The Squarespace Defaults preset was deleted and `A @ 216.198.79.1` and `CNAME www c86ec8037cf66705.vercel-dns-017.com` were added. The Google records, `_domainconnect` and the nameservers are unchanged. Vercel shows both domains as Valid Configuration with Let's Encrypt certificates, and `npm run check:domain` passes. The table below is the state before the cutover.

Before the cutover (checked 2026-12-15, public DNS and HTTP only):

| Item | Finding |
|---|---|
| Registrar | Squarespace Domains (IANA 895), probably moved over from Google Domains. Registered 2025-09-19, expires 2027-09-19 |
| DNS provider | Squarespace Domains. Nameservers are `ns-cloud-a1..a4.googledomains.com`, and records are edited in the Squarespace Domains dashboard → DNS |
| Website today | Squarespace "Coming Soon" page. Apex A records `198.49.23.144`, `198.49.23.145`, `198.185.159.144`, `198.185.159.145`; `www` is a CNAME to `ext-sq.squarespace.com` |
| This app on Vercel | No deployment found. `contruction-site.vercel.app` serves a different site ("Building Dreams, One Brick at a Time"; none of this app's routes exist there). Check the Vercel dashboard for the real project |
| Email | Google Workspace. Details below |

## 2. Google Workspace records: never delete or change

| Type | Name | Value |
|---|---|---|
| MX | `@` | `1 smtp.google.com` |
| TXT (SPF) | `@` | `v=spf1 include:_spf.google.com ~all` |
| TXT (DKIM) | `google._domainkey` | `v=DKIM1; k=rsa; p=MIIBIjANBg…` (Google's key) |

There is no DMARC record and no google-site-verification TXT today. Leave
every other record you didn't create yourself alone too.

The website change below only touches the apex **A** records and the
**www CNAME**. Neither is used by email, so the cutover can't interrupt
Google Workspace. If a step ever asks you to edit or remove an MX or TXT
record on `@`, stop.

## 3. Vercel (owner does this)

1. Import the GitHub repo `jvega48/contruction-site` into Vercel (or open the existing project).
2. **Settings → Environment Variables (Production):**
   - `NEXT_PUBLIC_SITE_URL=https://jlrrconstruction.com`: apex, no trailing slash.
   - `DATABASE_URL`: the Neon *pooled* string.
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
   - `ADMIN_NOTIFICATION_EMAIL=info@jlrrconstruction.com` (optional; it is already the default).
   - The email-sending vars only after section 6 is approved.
3. Deploy, and check the `*.vercel.app` URL works first.
4. **Settings → Domains:** add `jlrrconstruction.com`, then add `www.jlrrconstruction.com` and choose **Redirect to `jlrrconstruction.com`** (permanent, 308). The apex is the primary domain.
5. Vercel then shows the exact DNS records each domain needs. **Use exactly those values.** Vercel has historically documented `A @ 76.76.21.21` and `CNAME www cname.vercel-dns.com`, but it now issues project-specific values. The dashboard is the source of truth.
6. Vercel issues the HTTPS certificates itself once DNS points at it. Nothing to buy.
7. `NEXT_PUBLIC_*` values are compiled into the build. **Redeploy** after setting or changing them. Vercel only accepts `NEXT_PUBLIC_*` variables as type **Config**, not Secret.
8. `FEATURE_PUBLIC_CMS_CONTENT` stays unset (off) until the demo-seed testimonials, portfolio projects and blog posts in the production database are replaced by real ones.

Status, 2026-12-15: project `contruction-site` is deployed from `main` at `joseluisconstruction.vercel.app`. `NEXT_PUBLIC_SITE_URL` is set for Production. Both domains are added (apex = Production, www = 308 to apex) and wait for DNS. No Supabase variables are set yet.

## 4. DNS change at Squarespace Domains (owner does this, after step 3.5)

In Squarespace Domains → `jlrrconstruction.com` → **DNS**:

1. **Screenshot all current records first** (rollback copy).
2. If the domain is connected to the Squarespace "Coming Soon" site, disconnect it there first, so Squarespace doesn't put its web records back.
3. Remove **only** the 4 Squarespace apex **A** records (`198.49.23.144/145`, `198.185.159.144/145`) and the **`www` CNAME `ext-sq.squarespace.com`**. If they're grouped as a "Squarespace Defaults" preset, remove that preset. **Do not** remove a "Google Workspace" preset or any MX or TXT record.
4. Add the records Vercel assigned to this project. These were read from Vercel → contruction-site → Settings → Domains on 2026-12-15:

   | Type | Host | Value |
   |---|---|---|
   | A | `@` | `216.198.79.1` |
   | CNAME | `www` | `c86ec8037cf66705.vercel-dns-017.com.` |

   If Vercel's Domains page ever shows different values, use those instead.
5. Wait for Vercel to show both domains as *Valid Configuration* (TTL is 5 minutes here, so usually quick), then run `npm run check:domain`.

**Rollback:** delete the Vercel records and re-add the four Squarespace A records and the www CNAME from the screenshot.

## 5. Supabase (owner does this)

**Authentication → URL Configuration**

- **Site URL:** `https://jlrrconstruction.com`
- **Redirect URLs:** add `https://jlrrconstruction.com/**`. Keep `http://localhost:3000/**` for development if you use it. Add the `*.vercel.app` URL only if you test logins there.

**Authentication → Email Templates.** Point the links at the app's new `/auth/confirm` route. This works across devices and is required for staff invites:

| Template | Link `href` |
|---|---|
| Confirm signup | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/portal` |
| Invite user | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/auth/update-password` |
| Reset password | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/auth/update-password` |

**Authentication → SMTP Settings.** Supabase's built-in mailer is meant for testing only: it has a very low hourly limit and may only deliver to the project's team members. Before clients and staff need password resets or invites, set custom SMTP. If Resend is approved (section 6), its SMTP endpoint is `smtp.resend.com`, port `465`, user `resend`, password = a Resend API key, sender `info@jlrrconstruction.com`.

**OAuth (Google/Microsoft), only if enabled:** the provider's authorised redirect URI stays the Supabase one (`https://<project>.supabase.co/auth/v1/callback`). The app's `/auth/callback` only needs to be covered by the Redirect URLs entry above.

## 6. Email: recommendation (needs approval before anything is configured)

**Receiving:** nothing changes. Customers write to info@jlrrconstruction.com in Gmail, as today. The app now shows that address on the site, sends all form notifications to it, and sets every app email's **Reply-To** so replies land correctly. Notifications from contact forms, careers and service requests reply to the customer; invoice emails reply to info@.

**Sending, recommended: Resend.** It is already integrated (no code change), free for 3,000 emails/month, and works alongside Google Workspace:

- Resend's records live on **subdomains**: an MX and an SPF TXT on a bounce subdomain such as `send`, and a DKIM TXT at `resend._domainkey`. They don't touch the root MX or root SPF, so Google Workspace is unaffected and there's **no second SPF record** on `@`.
- Copy the exact values from Resend → Domains after adding `jlrrconstruction.com`. Don't type them from memory.
- Messages show as `JLRR Construction <info@jlrrconstruction.com>`. Resend only signs and delivers them; it creates no mailbox. Replies land in the existing Google Workspace inbox (or go to the customer, for form notifications).
- The same Resend account can power Supabase's auth emails (section 5).

**Why not Google Workspace SMTP:**

- It needs a new dependency (nodemailer).
- A mailbox's credentials or app password would have to sit on Vercel.
- It is tied to one user's account and its daily sending limits.

It is fine for a person sending mail, and a poor fit for a server sending notifications.

**Optional, later:** add a DMARC record, `_dmarc` TXT `v=DMARC1; p=none; rua=mailto:info@jlrrconstruction.com`. It monitors only (`p=none`) and blocks nothing. Add it only with the owner's approval.

## 7. What changed in the app

- Company email → `info@jlrrconstruction.com`, shown as a `mailto:` link in the footer and on the contact page.
- Notification recipient defaults to the company email (`ADMIN_NOTIFICATION_EMAIL` still overrides). Reply-To is set on every email.
- `src/lib/site.ts`: one source for the site URL, and safe redirect paths.
- `metadataBase` comes from the site URL; per-page canonical URLs on the marketing pages; new `robots.txt` (portals, auth and API excluded) and `sitemap.xml`.
- Auth links:
  - Sign-up confirmation goes to `/auth/callback`.
  - Password reset goes through `/auth/callback` to `/auth/update-password`. Before this, the reset link landed on a page with no session, so it couldn't work.
  - New `/auth/confirm` route for template links.
- Fixed an open redirect: `redirectTo` on `/auth/callback` and the MFA challenge now accept same-site paths only.
- Proxy fix: signed-in users are bounced to `/portal` only from login, sign-up and reset. Previously every `/auth/*` page bounced them, which blocked the MFA challenge and the password update.
- `npm run check:domain` added. It now uses DNS over HTTPS, so a stale local DNS cache can't fake a failure.
- Public site content: only confirmed company facts (name, phone, email, mailing address, domain). Template content removed: slogan, 19-service list, "in-house teams", mission, vision and values, and the photo placeholder. `/services` redirects to `/contact` until the services are confirmed.
- Contact and careers forms appear only when Resend is configured (`RESEND_API_KEY`). Otherwise visitors get email and phone links. The forms no longer report success when the email wasn't sent.
- The header shows "Client Portal" only when Supabase auth is configured.

The www → apex redirect is done by Vercel (section 3.4), not in code.
