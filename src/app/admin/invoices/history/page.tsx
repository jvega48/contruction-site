import Link from "next/link";
import { Metadata } from "next";
import { ArrowDown, ArrowUp, History, Search } from "lucide-react";
import { getT } from "@/lib/admin-i18n/server";
import { prisma } from "@/lib/prisma";
import { requireInvoicingPage } from "@/lib/invoicing/session";
import { companyToday, effectiveStatus } from "@/lib/invoicing/service";
import { formatCents, toCents } from "@/lib/invoicing/money";
import {
  buildHistoryOrder,
  buildHistoryWhere,
  HISTORY_PAGE_SIZE,
  HISTORY_SORT_LABEL,
  HISTORY_SORTS,
  HISTORY_STATUS_LABEL,
  HISTORY_STATUSES,
  historyQuery,
  isFiltered,
  parseHistoryParams,
  PAYMENT_FILTER_LABEL,
  PAYMENT_FILTERS,
  type HistoryFilters,
} from "@/lib/invoicing/history";
import { btn, DemoBadge, fmtDate, inputCls, isDemoEmail, StatusBadge } from "@/components/invoicing/ui";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Invoice history") };
}

function SortHeader({ f, col, children, className }: { f: HistoryFilters; col: HistoryFilters["sort"]; children: React.ReactNode; className?: string }) {
  const active = f.sort === col;
  const dir = active && f.dir === "desc" ? "asc" : "desc";
  return (
    <Link
      href={`/admin/invoices/history${historyQuery(f, { sort: col, dir })}`}
      className={`inline-flex items-center gap-1 hover:text-foreground ${active ? "text-foreground" : ""} ${className ?? ""}`}
      aria-sort={active ? (f.dir === "asc" ? "ascending" : "descending") : undefined}
    >
      {children}
      {active && (f.dir === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
    </Link>
  );
}

export default async function InvoiceHistoryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireInvoicingPage("invoices.view");
  const { t, lang } = await getT();
  const f = parseHistoryParams(await searchParams);
  const where = buildHistoryWhere(f, companyToday());

  const [total, invoices, customers, projects, allCount] = await Promise.all([
    prisma.invoice.count({ where }),
    prisma.invoice.findMany({
      where,
      orderBy: buildHistoryOrder(f),
      skip: (f.page - 1) * HISTORY_PAGE_SIZE,
      take: HISTORY_PAGE_SIZE,
      select: {
        id: true,
        number: true,
        status: true,
        invoiceDate: true,
        dueDate: true,
        total: true,
        amountPaid: true,
        projectName: true,
        revisionOf: { select: { number: true } },
        _count: { select: { revisions: true, payments: true } },
        client: { select: { contactName: true, companyName: true, customerType: true, email: true } },
        project: { select: { id: true, name: true } },
      },
    }),
    prisma.client.findMany({
      where: { invoices: { some: {} } },
      select: { id: true, contactName: true, companyName: true, customerType: true },
      orderBy: { contactName: "asc" },
      take: 1000,
    }),
    prisma.project.findMany({ where: { invoices: { some: {} } }, select: { id: true, name: true }, orderBy: { name: "asc" }, take: 1000 }),
    prisma.invoice.count(),
  ]);
  const pages = Math.max(1, Math.ceil(total / HISTORY_PAGE_SIZE));
  const label = (c: { contactName: string; companyName: string | null; customerType: string }) =>
    c.customerType === "BUSINESS" && c.companyName ? c.companyName : c.contactName;
  const base = "/admin/invoices/history";

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <History className="size-6" /> {t("Invoice history")}
          </h1>
          <p className="text-muted-foreground">
            {t("Every invoice ever created ({n}): drafts, finalised, paid, void and revisions. Nothing is removed from here when an invoice is paid, voided or revised.", { n: allCount })}
          </p>
        </div>
      </div>

      <form className="space-y-3 rounded-xl border bg-card p-4" role="search" aria-label={t("Search invoice history")}>
        <label className="relative block">
          <span className="sr-only">{t("Search")}</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            name="q"
            defaultValue={f.q}
            placeholder={t("Invoice number, customer, email, project, PO, or exact amount like 398.00")}
            className={`${inputCls} pl-9`}
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select name="status" defaultValue={f.status ?? ""} className={inputCls} aria-label={t("Invoice status")}>
            <option value="">{t("Any status")}</option>
            {HISTORY_STATUSES.map((s) => (
              <option key={s} value={s}>{t(HISTORY_STATUS_LABEL[s])}</option>
            ))}
          </select>
          <select name="pay" defaultValue={f.pay ?? ""} className={inputCls} aria-label={t("Payment status")}>
            <option value="">{t("Any payment status")}</option>
            {PAYMENT_FILTERS.map((s) => (
              <option key={s} value={s}>{t(PAYMENT_FILTER_LABEL[s])}</option>
            ))}
          </select>
          <select name="customer" defaultValue={f.customer ?? ""} className={inputCls} aria-label={t("Customer")}>
            <option value="">{t("Any customer")}</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>{label(c)}</option>
            ))}
          </select>
          <select name="project" defaultValue={f.project ?? ""} className={inputCls} aria-label={t("Project")}>
            <option value="">{t("Any project")}</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[10rem_1fr_1fr_1fr_1fr]">
          <select name="dateField" defaultValue={f.dateField} className={inputCls} aria-label={t("Date to filter by")}>
            <option value="invoice">{t("Invoice date")}</option>
            <option value="due">{t("Due date")}</option>
          </select>
          <label className="flex items-center gap-2 text-sm">
            <span className="min-w-10 shrink-0 text-muted-foreground">{t("From##date")}</span>
            <input type="date" name="from" defaultValue={f.from ?? ""} className={inputCls} />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <span className="min-w-10 shrink-0 text-muted-foreground">{t("To##date")}</span>
            <input type="date" name="to" defaultValue={f.to ?? ""} className={inputCls} />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <span className="min-w-10 shrink-0 text-muted-foreground">{t("Min $")}</span>
            <input name="min" inputMode="decimal" defaultValue={f.min ?? ""} className={inputCls} />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <span className="min-w-10 shrink-0 text-muted-foreground">{t("Max $")}</span>
            <input name="max" inputMode="decimal" defaultValue={f.max ?? ""} className={inputCls} />
          </label>
        </div>
        <div className="grid items-center gap-3 sm:grid-cols-[14rem_11rem_auto_auto_1fr]">
          <select name="sort" defaultValue={f.sort} className={inputCls} aria-label={t("Sort by")}>
            {HISTORY_SORTS.map((s) => (
              <option key={s} value={s}>{t("Sort: {field}", { field: t(HISTORY_SORT_LABEL[s]) })}</option>
            ))}
          </select>
          <select name="dir" defaultValue={f.dir} className={inputCls} aria-label={t("Order")}>
            <option value="desc">{t("Descending")}</option>
            <option value="asc">{t("Ascending")}</option>
          </select>
          <button type="submit" className={btn("dark")}>{t("Search")}</button>
          {isFiltered(f) ? (
            <Link href={base} className={btn("ghost")}>{t("Clear all")}</Link>
          ) : (
            <span className="hidden sm:block" />
          )}
          <span className="text-sm text-muted-foreground sm:text-right" aria-live="polite">
            {total === 1 ? t("{n} match", { n: total }) : t("{n} matches", { n: total })}
          </span>
        </div>
      </form>

      {invoices.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-10 text-center text-muted-foreground">
          {allCount === 0 ? t("No invoices yet.") : <>{t("No invoices match these filters.")} <Link href={base} className="underline">{t("Clear all")}</Link></>}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <div className="hidden grid-cols-[9rem_minmax(0,1.4fr)_minmax(0,1fr)_6.5rem_6.5rem_7rem_7rem_8rem] gap-3 border-b bg-muted/40 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground lg:grid">
            <SortHeader f={f} col="number">{t("Number")}</SortHeader>
            <SortHeader f={f} col="customer">{t("Customer")}</SortHeader>
            <span>{t("Project")}</span>
            <SortHeader f={f} col="date">{t("Date")}</SortHeader>
            <SortHeader f={f} col="due">{t("Due##heading")}</SortHeader>
            <SortHeader f={f} col="amount" className="justify-end">{t("Total")}</SortHeader>
            <span className="text-right">{t("Balance")}</span>
            <span>{t("Status")}</span>
          </div>
          <ul className="divide-y">
            {invoices.map((inv) => {
              const status = effectiveStatus(inv);
              const totalC = toCents(inv.total.toString());
              const balance = totalC - toCents(inv.amountPaid.toString());
              const live = inv.status !== "DRAFT" && inv.status !== "VOID";
              const projectLabel = inv.project?.name ?? inv.projectName;
              const revision = inv.revisionOf ? t("Revision of {number}", { number: inv.revisionOf.number }) : inv._count.revisions ? t("Revised ({n})", { n: inv._count.revisions }) : null;
              return (
                <li key={inv.id}>
                  <Link href={`/admin/invoices/${inv.id}`} className="block px-4 py-3 hover:bg-muted/50">
                    <div className="space-y-1 lg:hidden">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-secondary">{inv.number}</span>
                        <StatusBadge status={status} />
                      </div>
                      <p className="truncate font-medium">
                        {label(inv.client)}
                        {isDemoEmail(inv.client.email) && <DemoBadge />}
                      </p>
                      {projectLabel && <p className="truncate text-sm text-muted-foreground">{projectLabel}</p>}
                      <div className="flex flex-wrap justify-between gap-x-3 text-sm text-muted-foreground">
                        <span>{fmtDate(inv.invoiceDate, lang)}{inv.dueDate ? ` · ${t("due {date}", { date: fmtDate(inv.dueDate, lang) })}` : ""}</span>
                        <span className="font-semibold text-foreground">{formatCents(totalC)}</span>
                      </div>
                      {(live || revision) && (
                        <p className="text-xs text-muted-foreground">
                          {live ? t("Balance {amount}", { amount: formatCents(balance) }) : ""}
                          {live && revision ? " · " : ""}
                          {revision}
                        </p>
                      )}
                    </div>
                    <div className="hidden grid-cols-[9rem_minmax(0,1.4fr)_minmax(0,1fr)_6.5rem_6.5rem_7rem_7rem_8rem] items-center gap-3 text-sm lg:grid">
                      <span className="min-w-0">
                        <span className="block font-semibold text-secondary">{inv.number}</span>
                        {revision && <span className="block truncate text-xs text-muted-foreground">{revision}</span>}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium">
                          {label(inv.client)}
                          {isDemoEmail(inv.client.email) && <DemoBadge />}
                        </span>
                        {inv.client.email && <span className="block truncate text-xs text-muted-foreground">{inv.client.email}</span>}
                      </span>
                      <span className="truncate text-muted-foreground">{projectLabel ?? "—"}</span>
                      <span>{fmtDate(inv.invoiceDate, lang)}</span>
                      <span>{inv.dueDate ? fmtDate(inv.dueDate, lang) : "—"}</span>
                      <span className="text-right font-medium tabular-nums">{formatCents(totalC)}</span>
                      <span className="text-right tabular-nums">{live ? formatCents(balance) : "—"}</span>
                      <span><StatusBadge status={status} /></span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {pages > 1 && (
        <nav aria-label={t("Pages")} className="flex flex-wrap items-center justify-center gap-3 text-sm">
          {f.page > 1 ? (
            <Link className={btn()} href={`${base}${historyQuery(f, { page: f.page - 1 })}`}>{t("Previous")}</Link>
          ) : (
            <span className={btn("outline", "opacity-50")}>{t("Previous")}</span>
          )}
          <span>
            {t("Page {page} of {pages}", { page: f.page, pages })}
          </span>
          {f.page < pages ? (
            <Link className={btn()} href={`${base}${historyQuery(f, { page: f.page + 1 })}`}>{t("Next")}</Link>
          ) : (
            <span className={btn("outline", "opacity-50")}>{t("Next")}</span>
          )}
        </nav>
      )}
    </div>
  );
}
