# Projects, gallery and invoice history

## Projects (Admin → Projects)

A project is one record used both for job tracking (tasks, daily logs, change
orders, budget) and for the public completed-projects gallery. Invoices can
be linked to it.

- **Create / edit**: title, category, short summary, detailed description,
  general location (city or area only), completion date, scope of work,
  materials or services. Private: optional customer, customer/job reference,
  job-site address, budget, internal notes.
- **Status** (gallery): Draft → Completed → Published → Archived. New projects
  start as private drafts. Nothing is ever deleted by these changes.
- **Project type** is the `category` field (Residential, Commercial, Roofing,
  Remodeling, Renovation, New Construction, Concrete, Industrial, Repairs,
  Other, or any type staff type in).
- **Photos**: drag-and-drop or choose several (JPEG, PNG or WebP, up to 30 MB
  each), or take a photo on a phone. Picked photos are first shown as
  previews, **not saved**: each must be labelled **Before, After, During
  construction or Other** ("Label all as" sets them together), and can be
  removed, before "Upload" saves them. Wrong types and oversized files are
  refused with a message; failed uploads stay listed with the reason for a
  retry. Resized in the browser (max 2000 px, JPEG, location data removed),
  checked again on the server (real JPEG/PNG bytes only, 4 MB, 60 per
  project), stored in the private storage bucket under `projects/`. Label,
  caption, description, cover photo, order, replace (keeps the label),
  remove, and "Show on the website" per photo. Filter chips show the photos
  of one label.
- **Public page**: Before and After photos are shown side by side in pairs
  (1st Before with 1st After, and so on, in the staff-chosen order), then
  During construction, then other photos. Every image carries its label. The
  gallery card shows a "Before & After" tag when the project has both.
- **Preview** shows exactly the public page, built from public fields only.
- **Search / filter / sort** by title, category, location, customer or
  reference; status and category filters; sort by updated, completion date,
  title, newest.
- **Project Gallery** (Admin → Project Gallery) lists what is on the website,
  what is ready to publish, and what still needs work.

Publishing requires a title, a short summary and at least one photo shown on
the website. A published project keeps its web address when renamed.

### Public website

- `/portfolio` lists published projects (category links appear when there
  are two or more categories). `/portfolio/<slug>` is the project page.
- Only these fields are ever sent to the public pages: title, category,
  summary, description, location, completion date, scope, materials, and the
  captions/descriptions of photos marked for the website
  (`publicProjectSelect` in `src/lib/projects/service.ts`). Customer,
  reference, address, budget, internal notes and invoices are never selected.
- Public photos are served by `/project-photos/<id>` only while the project is
  published and the photo is marked for the website; otherwise 404. Browsers
  may keep an already-loaded photo for up to one minute after unpublishing.
- Published projects are listed in `/sitemap.xml`.

## Invoice History (Admin → Invoice History)

Every invoice ever created, including drafts, void invoices and revisions.
Search by invoice number, customer name or email, project name or reference,
PO, or an exact amount (e.g. `398.00`). Filters: status (including Overdue,
worked out from the due date, and "Revised or a revision"), payment status
(unpaid / part paid / paid), invoice-date or due-date range, amount range,
customer, project. Sort by number, customer, invoice date, due date, amount.
25 per page. All filters combine. The rules are unit-tested in
`src/lib/invoicing/history.test.ts`.

Opening an invoice shows its full record: customer, branch, lines, totals,
payments and balance, photos (staff only), PDF, revision links in both
directions, and the full audit history.

### Invoice ↔ project

On an invoice's page, **Project → Link to a project** links or unlinks it
(any status, including finalised: it is filing information and never changes
amounts, the issued copy or the PDF). Each change is recorded in the invoice
history. The project page lists its invoices with totals. Invoices without a
project work as before.

## Permissions (checked on the server)

| Action | Admin | Office manager | Project manager | Estimator | Others |
|---|---|---|---|---|---|
| View projects, photos, preview, gallery page | ✓ | ✓ | ✓ | ✓ | |
| Create/edit projects, photos, job tracking | ✓ | ✓ | ✓ | | |
| Publish, unpublish, archive, restore | ✓ | ✓ | | | |
| Invoice History | ✓ | ✓ | ✓ | ✓ | |
| Link invoices to projects | ✓ | ✓ | | ✓ | |

Foremen and employees no longer open the admin project pages (they use the
employee area).

## Database

Migration `20261216000000_projects_gallery` is additive: new `GalleryStatus`
enum, new `ProjectPhoto` table, new nullable columns on `Project`, indexes on
`Invoice(projectId)`, `Invoice(dueDate)`, `Invoice(revisionOfId)`. The only
relaxation is `Project.clientId` becoming optional; the customer foreign key
keeps `ON DELETE RESTRICT`. A reviewed manual rollback is in
`prisma/rollback/20261216000000_projects_gallery.down.sql` (not run
automatically; it drops the gallery data, so back up first).

Migration `20261217000000_project_photo_category` is additive: new
`PhotoCategory` enum and `ProjectPhoto.category` (NOT NULL, default
`OTHER`, so existing photos become Other). Nothing is dropped or rewritten.

Production needs `prisma migrate deploy` (after the `0_init` baseline step in
`docs/INVOICING.md`) and Supabase storage before projects can be used there.
