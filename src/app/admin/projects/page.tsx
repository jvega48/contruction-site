import Link from "next/link";
import { Metadata } from "next";
import { ImageIcon, Images, Plus, Search } from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/admin-i18n/server";
import { requireInvoicingPage } from "@/lib/invoicing/session";
import { can } from "@/lib/invoicing/permissions";
import { BtnLink, btn, fmtDate, inputCls } from "@/components/invoicing/ui";
import { GalleryBadge } from "./gallery-badge";
import { categoryLabel } from "./category-label";
import { GALLERY_STATUSES, GALLERY_STATUS_LABEL, staffPhotoUrl } from "@/lib/projects/service";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Projects") };
}

const SORTS = {
  updated: { label: "Recently updated", order: [{ updatedAt: "desc" }] },
  completed: { label: "Completion date", order: [{ completionDate: { sort: "desc", nulls: "last" } }, { updatedAt: "desc" }] },
  name: { label: "Title A–Z", order: [{ name: "asc" }] },
  created: { label: "Newest first", order: [{ createdAt: "desc" }] },
} satisfies Record<string, { label: string; order: Prisma.ProjectOrderByWithRelationInput[] }>;
type SortKey = keyof typeof SORTS;

const PAGE_SIZE = 24;

export default async function AdminProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; category?: string; sort?: string; page?: string }>;
}) {
  const { dbUser } = await requireInvoicingPage("projects.view");
  const { t, lang } = await getT();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const status = (GALLERY_STATUSES as readonly string[]).includes(sp.status ?? "") ? (sp.status as (typeof GALLERY_STATUSES)[number]) : null;
  const category = (sp.category ?? "").trim().slice(0, 60) || null;
  const sort: SortKey = sp.sort && sp.sort in SORTS ? (sp.sort as SortKey) : "updated";
  const page = Math.max(1, Math.min(10_000, Number.parseInt(sp.page ?? "1", 10) || 1));

  const where: Prisma.ProjectWhereInput = {
    ...(status ? { galleryStatus: status } : { galleryStatus: { not: "ARCHIVED" } }),
    ...(category ? { category: { equals: category, mode: "insensitive" } } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { category: { contains: q, mode: "insensitive" } },
            { location: { contains: q, mode: "insensitive" } },
            { reference: { contains: q, mode: "insensitive" } },
            { summary: { contains: q, mode: "insensitive" } },
            { client: { contactName: { contains: q, mode: "insensitive" } } },
            { client: { companyName: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [projects, total, counts, categories] = await Promise.all([
    prisma.project.findMany({
      where,
      orderBy: SORTS[sort].order,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        client: { select: { contactName: true, companyName: true, customerType: true } },
        photos: { where: { isCover: true }, take: 1, select: { id: true, updatedAt: true } },
        _count: { select: { photos: true, invoices: true } },
      },
    }),
    prisma.project.count({ where }),
    prisma.project.groupBy({ by: ["galleryStatus"], _count: { _all: true } }),
    prisma.project.findMany({ where: { category: { not: null } }, distinct: ["category"], select: { category: true }, orderBy: { category: "asc" } }),
  ]);
  const countOf = (s: string) => counts.find((c) => c.galleryStatus === s)?._count._all ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const qs = (over: Record<string, string | number | null>) => {
    const p = new URLSearchParams();
    const base: Record<string, string | number | null> = { q: q || null, status, category, sort: sort === "updated" ? null : sort, page: null, ...over };
    for (const [k, v] of Object.entries(base)) if (v !== null && v !== "") p.set(k, String(v));
    const s = p.toString();
    return s ? `/admin/projects?${s}` : "/admin/projects";
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t("Projects")}</h1>
          <p className="text-muted-foreground">{t("Completed projects, their photos and what is on the website.")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <BtnLink href="/admin/projects/gallery">
            <Images /> {t("Gallery")}
          </BtnLink>
          {can(dbUser.role, "projects.edit") && (
            <BtnLink href="/admin/projects/new" variant="primary">
              <Plus /> {t("New project")}
            </BtnLink>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        <Link href={qs({ status: null })} className={btn(status === null ? "dark" : "outline", "min-h-9")}>
          {t("Active ({n})##projects", { n: countOf("DRAFT") + countOf("COMPLETED") + countOf("PUBLISHED") })}
        </Link>
        {GALLERY_STATUSES.map((s) => (
          <Link key={s} href={qs({ status: s })} className={btn(status === s ? "dark" : "outline", "min-h-9")}>
            {t(GALLERY_STATUS_LABEL[s])} ({countOf(s)})
          </Link>
        ))}
      </div>

      <form className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_12rem_auto]" role="search">
        {status && <input type="hidden" name="status" value={status} />}
        <label className="relative">
          <span className="sr-only">{t("Search projects")}</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input name="q" defaultValue={q} placeholder={t("Title, location, customer, reference…")} className={`${inputCls} pl-9`} />
        </label>
        <select name="category" defaultValue={category ?? ""} className={inputCls} aria-label={t("Category")}>
          <option value="">{t("All categories")}</option>
          {categories.map((c) => (
            <option key={c.category} value={c.category!}>{categoryLabel(t, c.category)}</option>
          ))}
        </select>
        <select name="sort" defaultValue={sort} className={inputCls} aria-label={t("Sort")}>
          {Object.entries(SORTS).map(([k, v]) => (
            <option key={k} value={k}>{t(v.label)}</option>
          ))}
        </select>
        <button className={btn("dark")} type="submit">{t("Apply")}</button>
      </form>

      {projects.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-10 text-center text-muted-foreground">
          {q || category || status ? (
            <>{t("No projects match.")} <Link href="/admin/projects" className="underline">{t("Clear filters")}</Link></>
          ) : (
            t("No projects yet. Create one to start your completed-projects gallery.")
          )}
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => {
            const cover = p.photos[0];
            const customer = p.client ? (p.client.customerType === "BUSINESS" && p.client.companyName ? p.client.companyName : p.client.contactName) : null;
            return (
              <li key={p.id}>
                <Link href={`/admin/projects/${p.id}`} className="flex h-full flex-col overflow-hidden rounded-xl border bg-card shadow-xs hover:shadow-md">
                  <div className="aspect-[16/10] bg-muted">
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`${staffPhotoUrl(cover.id)}?v=${cover.updatedAt.getTime()}`} alt="" loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-muted-foreground"><ImageIcon className="size-8" /></div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-1.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold">{p.name}</span>
                      <GalleryBadge status={p.galleryStatus} />
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {[categoryLabel(t, p.category), p.location].filter(Boolean).join(" · ") || t("No category or location yet")}
                    </span>
                    {customer && <span className="text-sm">{t("Customer: {name}", { name: customer })}</span>}
                    <span className="mt-auto pt-2 text-xs text-muted-foreground">
                      {p._count.photos === 1 ? t("{n} photo", { n: 1 }) : t("{n} photos", { n: p._count.photos })} · {p._count.invoices === 1 ? t("{n} invoice", { n: 1 }) : t("{n} invoices", { n: p._count.invoices })}
                      {p.completionDate ? ` · ${t("completed {date}", { date: fmtDate(p.completionDate, lang) })}` : ""}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label={t("Pages")} className="flex items-center justify-center gap-3 text-sm">
          {page > 1 ? <Link className={btn()} href={qs({ page: page - 1 })}>{t("Previous")}</Link> : <span className={btn("outline", "opacity-50")}>{t("Previous")}</span>}
          <span>{t("Page {page} of {pages}", { page, pages })}</span>
          {page < pages ? <Link className={btn()} href={qs({ page: page + 1 })}>{t("Next")}</Link> : <span className={btn("outline", "opacity-50")}>{t("Next")}</span>}
        </nav>
      )}
    </div>
  );
}
