# Pending decisions

Decisions the owner has deliberately deferred. Nothing below is guessed or
filled in by the code. Until each item is decided, the behaviour described in
"Until then" applies.

## 1. Staff Google accounts and roles

| # | Google email | Role | Decided by / date |
|---|---|---|---|
| 1 | _pending_ | _pending_ | |
| 2 | _pending_ | _pending_ | |

Roles available (see `docs/INVOICING.md` → Roles):

- `ADMINISTRATOR`: everything, including invoice settings, numbering and branches.
- `OFFICE_MANAGER`: everything except settings, including payments, voids and publishing projects.
- `ESTIMATOR`: invoices and customers; no payments, voids or publishing.
- `PROJECT_MANAGER`: views invoices, edits projects and photos; cannot publish.

**Until then:** `STAFF_ACCESS` is empty, so **no one** can sign in to the
staff console in production. Google sign-in is not open to arbitrary
accounts: it is restricted on the server to the listed emails.

**To apply once decided** (owner action, in Vercel → Project → Settings →
Environment Variables, Production):

```
STAFF_ACCESS="first.person@example.com=ROLE, second.person@example.com=ROLE"
```

Then redeploy. Replace the example addresses with the real ones; do not
commit real addresses to the repository.

## 2. Production prerequisites still waiting on the owner

These are not deferred decisions but they block production use. See
`docs/INVOICING.md` → "Turning it on in production".

- Where the production PostgreSQL database is hosted (needed for a verified backup before migrating).
- A Supabase project for JLRR (staff Google sign-in and private photo storage).
- Approval to run the migrations against production, after a verified backup.
- What to do with the template's demo records (labelled "Demo" in the console; not deleted).
