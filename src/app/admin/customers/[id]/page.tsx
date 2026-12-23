import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, History, Plus } from "lucide-react";
import { getT } from "@/lib/admin-i18n/server";
import { prisma } from "@/lib/prisma";
import { requireInvoicingPage } from "@/lib/invoicing/session";
import { can } from "@/lib/invoicing/permissions";
import { effectiveStatus } from "@/lib/invoicing/service";
import { formatCents, toCents } from "@/lib/invoicing/money";
import { BtnLink, DemoBadge, isDemoEmail, fmtDate, PAYMENT_METHOD_LABEL, Panel, StatusBadge } from "@/components/invoicing/ui";
import { EditCustomer } from "./edit-customer";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const c = await prisma.client.findUnique({ where: { id: (await params).id }, select: { contactName: true } });
  const { t } = await getT();
  return { title: c?.contactName ?? t("Customer") };
}

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { dbUser } = await requireInvoicingPage("invoices.view");
  const { t, lang } = await getT();
  const c = await prisma.client.findUnique({
    where: { id },
    include: {
      invoices: { orderBy: { invoiceDate: "desc" } },
    },
  });
  if (!c) notFound();
  const payments = await prisma.payment.findMany({
    where: { invoice: { clientId: id }, reversedAt: null },
    include: { invoice: { select: { number: true, id: true } } },
    orderBy: { paidAt: "desc" },
    take: 100,
  });
  const issued = c.invoices.filter((i) => i.status !== "DRAFT" && i.status !== "VOID");
  const billed = issued.reduce((a, i) => a + toCents(i.total.toString()), BigInt(0));
  const paid = issued.reduce((a, i) => a + toCents(i.amountPaid.toString()), BigInt(0));
  const name = c.customerType === "BUSINESS" && c.companyName ? c.companyName : c.contactName;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link href="/admin/customers" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {t("Customers")}
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{name}{isDemoEmail(c.email) && <DemoBadge />}</h1>
          <p className="text-muted-foreground">{c.customerType === "BUSINESS" ? t("Business · contact {name}", { name: c.contactName }) : t("Individual")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <BtnLink href={`/admin/invoices/history?customer=${c.id}`}><History /> {t("Invoice history")}</BtnLink>
          {can(dbUser.role, "invoices.edit") && (
            <BtnLink href={`/admin/invoices/new?customer=${c.id}`} variant="primary"><Plus /> {t("New invoice")}</BtnLink>
          )}
          {can(dbUser.role, "customers.edit") && (
            <EditCustomer
              id={c.id}
              initial={{
                customerType: c.customerType,
                contactName: c.contactName,
                companyName: c.companyName ?? "",
                phone: c.phone ?? "",
                email: c.email ?? "",
                address: c.address ?? "",
                serviceAddress: c.serviceAddress ?? "",
                notes: c.notes ?? "",
              }}
            />
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4"><p className="text-xs uppercase text-muted-foreground">{t("Invoiced")}</p><p className="text-2xl font-bold tabular-nums">{formatCents(billed)}</p></div>
        <div className="rounded-xl border bg-card p-4"><p className="text-xs uppercase text-muted-foreground">{t("Paid##amount")}</p><p className="text-2xl font-bold tabular-nums text-emerald-600">{formatCents(paid)}</p></div>
        <div className="rounded-xl border bg-card p-4"><p className="text-xs uppercase text-muted-foreground">{t("Balance")}</p><p className="text-2xl font-bold tabular-nums text-secondary">{formatCents(billed - paid)}</p></div>
      </div>

      <Panel title={t("Contact")}>
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div><dt className="text-muted-foreground">{t("Phone")}</dt><dd>{c.phone ? <a className="underline" href={`tel:${c.phone}`}>{c.phone}</a> : "—"}</dd></div>
          <div><dt className="text-muted-foreground">{t("Email")}</dt><dd>{c.email ? <a className="underline" href={`mailto:${c.email}`}>{c.email}</a> : "—"}</dd></div>
          <div><dt className="text-muted-foreground">{t("Billing address")}</dt><dd className="whitespace-pre-line">{c.address || "—"}</dd></div>
          <div><dt className="text-muted-foreground">{t("Job / service address")}</dt><dd className="whitespace-pre-line">{c.serviceAddress || "—"}</dd></div>
          {c.notes && <div className="sm:col-span-2"><dt className="text-muted-foreground">{t("Internal notes")}</dt><dd className="whitespace-pre-line">{c.notes}</dd></div>}
        </dl>
      </Panel>

      <Panel title={t("Invoices")}>
        {c.invoices.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("No invoices yet.")}</p>
        ) : (
          <ul className="divide-y text-sm">
            {c.invoices.map((i) => (
              <li key={i.id}>
                <Link href={`/admin/invoices/${i.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 hover:text-secondary">
                  <span><span className="font-semibold">{i.number}</span> · {fmtDate(i.invoiceDate, lang)}{i.projectName ? ` · ${i.projectName}` : ""}</span>
                  <span className="flex items-center gap-3">
                    <span className="tabular-nums">{formatCents(toCents(i.total.toString()))}</span>
                    <StatusBadge status={effectiveStatus(i)} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title={t("Payments received")}>
        {payments.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("No payments recorded.")}</p>
        ) : (
          <ul className="divide-y text-sm">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-wrap justify-between gap-2 py-3">
                <span>{fmtDate(p.paidAt, lang)} · {t(PAYMENT_METHOD_LABEL[p.method] ?? p.method)}{p.reference ? ` · ${t("Ref {reference}", { reference: p.reference })}` : ""} · <Link className="underline" href={`/admin/invoices/${p.invoice.id}`}>{p.invoice.number}</Link></span>
                <span className="font-semibold tabular-nums">{formatCents(toCents(p.amount.toString()))}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
