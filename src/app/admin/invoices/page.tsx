import Link from "next/link";
import type { Metadata } from "next";
import { Copy, FileDown, Pencil, Plus, Search, Settings, Package, Users, History } from "lucide-react";
import { getT } from "@/lib/admin-i18n/server";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { requireInvoicingPage } from "@/lib/invoicing/session";
import { can } from "@/lib/invoicing/permissions";
import { companyToday, effectiveStatus } from "@/lib/invoicing/service";
import { formatCents, toCents } from "@/lib/invoicing/money";
import { BtnLink, DemoBadge, isDemoEmail, fmtDate, inputCls, StatusBadge, STATUS_LABEL, btn } from "@/components/invoicing/ui";
import { ActionButton } from "@/components/invoicing/action-button";
import { duplicateInvoiceAction } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Invoices") };
}

const FILTERS = ["ALL", "DRAFT", "SENT", "PARTIAL", "OVERDUE", "PAID", "VOID"] as const;
type Filter = (typeof FILTERS)[number];

function statusWhere(filter: Filter, today: Date): Prisma.InvoiceWhereInput {
  switch (filter) {
    case "ALL":
      return {};
    case "OVERDUE":
      return { OR: [{ status: "OVERDUE" }, { status: { in: ["SENT", "PARTIAL"] }, dueDate: { lt: today } }] };
    case "SENT":
    case "PARTIAL":
      return { status: filter, OR: [{ dueDate: null }, { dueDate: { gte: today } }] };
    default:
      return { status: filter };
  }
}

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { dbUser } = await requireInvoicingPage("invoices.view");
  const { t, lang } = await getT();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const filter: Filter = (FILTERS as readonly string[]).includes(sp.status ?? "") ? (sp.status as Filter) : "ALL";
  const today = companyToday();
  const canEdit = can(dbUser.role, "invoices.edit");

  const search: Prisma.InvoiceWhereInput = q
    ? {
        OR: [
          { number: { contains: q, mode: "insensitive" } },
          { projectName: { contains: q, mode: "insensitive" } },
          { jobAddress: { contains: q, mode: "insensitive" } },
          { poNumber: { contains: q, mode: "insensitive" } },
          { client: { contactName: { contains: q, mode: "insensitive" } } },
          { client: { companyName: { contains: q, mode: "insensitive" } } },
        ],
      }
    : {};

  const overdueWhere: Prisma.InvoiceWhereInput = {
    OR: [{ status: "OVERDUE" }, { status: { in: ["SENT", "PARTIAL"] }, dueDate: { lt: today } }],
  };
  const [counts, overdueCount, issuedSums, invoices] = await Promise.all([
    prisma.invoice.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.invoice.count({ where: overdueWhere }),
    prisma.invoice.aggregate({
      where: { status: { notIn: ["DRAFT", "VOID"] } },
      _sum: { total: true, amountPaid: true },
    }),
    prisma.invoice.findMany({
      where: { AND: [statusWhere(filter, today), search] },
      include: { client: true },
      orderBy: [{ invoiceDate: "desc" }, { createdAt: "desc" }],
      take: 200,
    }),
  ]);

  const count = (s: string) => counts.find((c) => c.status === s)?._count._all ?? 0;
  const totalCount = counts.reduce((a, c) => a + c._count._all, 0);
  const invoiced = toCents(issuedSums._sum.total?.toString() ?? "0");
  const paid = toCents(issuedSums._sum.amountPaid?.toString() ?? "0");

  const stats = [
    { label: t("Total invoices"), value: String(totalCount), href: "?status=ALL" },
    { label: t("Drafts"), value: String(count("DRAFT")), href: "?status=DRAFT" },
    { label: t("Sent##count"), value: String(count("SENT") + count("PARTIAL")), href: "?status=SENT" },
    { label: t("Paid##count"), value: String(count("PAID")), href: "?status=PAID" },
    { label: t("Overdue##count"), value: String(overdueCount), href: "?status=OVERDUE", alert: overdueCount > 0 },
    { label: t("Total invoiced"), value: formatCents(invoiced) },
    { label: t("Total paid"), value: formatCents(paid) },
    { label: t("Outstanding"), value: formatCents(invoiced - paid), strong: true },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{t("Invoices")}</h1>
          <p className="text-muted-foreground">{t("Create, send and track invoices.")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <BtnLink href="/admin/invoices/history" variant="outline"><History /> {t("History")}</BtnLink>
          <BtnLink href="/admin/customers" variant="outline"><Users /> {t("Customers")}</BtnLink>
          <BtnLink href="/admin/invoices/catalog" variant="outline"><Package /> {t("Catalog")}</BtnLink>
          {can(dbUser.role, "settings.edit") && (
            <BtnLink href="/admin/invoices/settings" variant="outline"><Settings /> {t("Settings")}</BtnLink>
          )}
          {canEdit && (
            <BtnLink href="/admin/invoices/new" variant="primary" className="px-5"><Plus /> {t("New invoice")}</BtnLink>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => {
          const body = (
            <>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{s.label}</p>
              <p className={`mt-1 text-xl font-bold sm:text-2xl ${s.alert ? "text-red-600" : ""} ${s.strong ? "text-secondary" : ""}`}>{s.value}</p>
            </>
          );
          return s.href ? (
            <Link key={s.label} href={s.href} className="rounded-xl border bg-card p-4 transition-colors hover:border-secondary">{body}</Link>
          ) : (
            <div key={s.label} className="rounded-xl border bg-card p-4">{body}</div>
          );
        })}
      </div>
      <p className="-mt-3 text-xs text-muted-foreground">{t("Totals include finalised invoices only (not drafts or void).")}</p>

      <form className="flex flex-col gap-2 sm:flex-row" role="search">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input name="q" defaultValue={q} placeholder={t("Search by invoice #, customer, project, address or PO")} className={`${inputCls} pl-9`} aria-label={t("Search invoices")} />
        </div>
        <select name="status" defaultValue={filter} className={`${inputCls} sm:w-48`} aria-label={t("Filter by status")}>
          {FILTERS.map((f) => (
            <option key={f} value={f}>{f === "ALL" ? t("All statuses") : t(STATUS_LABEL[f])}</option>
          ))}
        </select>
        <button className={btn("dark")} type="submit">{t("Search")}</button>
      </form>

      {invoices.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <p className="font-medium">{q || filter !== "ALL" ? t("No invoices match.") : t("No invoices yet.")}</p>
          {canEdit && !q && filter === "ALL" && (
            <BtnLink href="/admin/invoices/new" variant="primary" className="mt-4"><Plus /> {t("Create the first invoice")}</BtnLink>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <div className="hidden gap-4 border-b bg-muted/40 px-4 py-2 text-xs font-medium uppercase text-muted-foreground 2xl:flex">
            <div className="grid flex-1 grid-cols-[8rem_minmax(0,1fr)_6.5rem_7.5rem_7.5rem_7.5rem_7rem] gap-4">
              <span>{t("Invoice")}</span><span>{t("Customer / project")}</span><span>{t("Date")}</span><span>{t("Due##heading")}</span><span className="text-right">{t("Total")}</span><span className="text-right">{t("Balance")}</span><span>{t("Status")}</span>
            </div>
            <span className="w-[13.5rem]">{t("Actions")}</span>
          </div>
          <ul className="divide-y">
            {invoices.map((inv) => {
              const status = effectiveStatus(inv);
              const balance = toCents(inv.total.toString()) - toCents(inv.amountPaid.toString());
              const customer = inv.client.companyName && inv.client.customerType === "BUSINESS" ? inv.client.companyName : inv.client.contactName;
              return (
                <li key={inv.id} className="flex flex-col gap-3 p-4 2xl:flex-row 2xl:items-center">
                  <Link href={`/admin/invoices/${inv.id}`} className="min-w-0 flex-1">
                    {/* phone / tablet */}
                    <div className="space-y-1 2xl:hidden">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-secondary">{inv.number}</span>
                        <StatusBadge status={status} />
                      </div>
                      <p className="truncate font-medium">
                        {customer}
                        {isDemoEmail(inv.client.email) && <DemoBadge />}
                        {inv.projectName && <span className="font-normal text-muted-foreground"> · {inv.projectName}</span>}
                      </p>
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span>{fmtDate(inv.invoiceDate, lang)}</span>
                        <span>{inv.dueDate ? t("Due {date}", { date: fmtDate(inv.dueDate, lang) }) : t("No due date")}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>{t("Total")} <strong>{formatCents(toCents(inv.total.toString()))}</strong></span>
                        <span>{status === "VOID" ? "" : <>{t("Balance")} <strong>{formatCents(balance)}</strong></>}</span>
                      </div>
                    </div>
                    {/* desktop */}
                    <div className="hidden items-center gap-4 2xl:grid 2xl:grid-cols-[8rem_minmax(0,1fr)_6.5rem_7.5rem_7.5rem_7.5rem_7rem]">
                      <span className="font-semibold text-secondary">{inv.number}</span>
                      <span className="truncate">
                        <span className="font-medium">{customer}
                        {isDemoEmail(inv.client.email) && <DemoBadge />}</span>
                        {inv.projectName && <span className="text-muted-foreground"> · {inv.projectName}</span>}
                      </span>
                      <span className="text-sm text-muted-foreground">{fmtDate(inv.invoiceDate, lang)}</span>
                      <span className="text-sm text-muted-foreground">{inv.dueDate ? t("Due {date}", { date: fmtDate(inv.dueDate, lang) }) : t("No due date")}</span>
                      <span className="text-right text-sm tabular-nums">{formatCents(toCents(inv.total.toString()))}</span>
                      <span className="text-right text-sm font-semibold tabular-nums">{status === "VOID" ? "—" : formatCents(balance)}</span>
                      <span><StatusBadge status={status} /></span>
                    </div>
                  </Link>
                  <div className="flex flex-wrap gap-2 2xl:w-[13.5rem] 2xl:justify-end">
                    {inv.status === "DRAFT" && canEdit && (
                      <BtnLink href={`/admin/invoices/${inv.id}/edit`} variant="outline" className="min-h-10"><Pencil /> {t("Edit")}</BtnLink>
                    )}
                    <a href={`/admin/invoices/${inv.id}/pdf?download=1`} className={btn("outline", "min-h-10")}><FileDown /> PDF</a>
                    {canEdit && (
                      <ActionButton action={duplicateInvoiceAction.bind(null, inv.id)} className="min-h-10" pendingLabel={t("Copying…")}>
                        <Copy /> {t("Duplicate")}
                      </ActionButton>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {invoices.length === 200 && <p className="text-sm text-muted-foreground">{t("Showing the 200 most recent. Search to narrow down.")}</p>}
    </div>
  );
}
