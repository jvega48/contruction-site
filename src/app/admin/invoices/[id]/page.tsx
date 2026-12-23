import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Copy, FilePen, FileDown, Eye, Lock, Pencil } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireInvoicingPage } from "@/lib/invoicing/session";
import { can } from "@/lib/invoicing/permissions";
import { effectiveStatus, loadFullInvoice } from "@/lib/invoicing/service";
import { storageDriver } from "@/lib/invoicing/storage";
import { formatCents, formatQuantity, formatUnitPrice, toCents } from "@/lib/invoicing/money";
import { isEmailConfigured } from "@/lib/email";
import { ActionButton } from "@/components/invoicing/action-button";
import { BtnLink, DemoBadge, isDemoEmail, btn, fmtDate, fmtDateTime, KIND_LABEL, PAYMENT_METHOD_LABEL, Panel, StatusBadge, Notice } from "@/components/invoicing/ui";
import { getT } from "@/lib/admin-i18n/server";
import type { Translate } from "@/lib/admin-i18n/core";
import { duplicateInvoiceAction, reviseInvoiceAction } from "../actions";
import { PhotoManager } from "./edit/photos";
import { RecordPayment, ReversePayment } from "./payments";
import { ShareTools } from "./share";
import { VoidPanel } from "./void";
import { ProjectLink } from "./project-link";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const inv = await prisma.invoice.findUnique({ where: { id }, select: { number: true } });
  const { t } = await getT();
  return { title: inv ? `${t("Invoice")} ${inv.number}` : t("Invoice") };
}

const EVENT_LABEL: Record<string, string> = {
  created: "Created##invoice",
  issued: "Finalised and marked sent",
  payment_recorded: "Payment recorded",
  payment_reversed: "Payment reversed",
  voided: "Voided",
  revision_started: "Revision started",
  share_link_created: "Secure link created",
  share_link_revoked: "Secure link turned off",
  share_link_opened: "Secure link opened",
  pdf_downloaded: "PDF downloaded",
  printed: "Printed",
  shared_from_device: "Shared from device",
  link_copied: "Secure link copied",
  emailed: "Emailed",
  photo_added: "Photo added",
  photo_updated: "Photo updated",
  photo_removed: "Photo removed",
  project_linked: "Linked to project",
  project_unlinked: "Project link removed",
};

/** Reasons typed by staff stay as written; only the app's own "Replaced by revision …" is translated. */
function reasonText(reason: string, t: Translate) {
  return /^Replaced by revision \S+$/.test(reason) ? t(reason) : reason;
}

/** History text: translates what the app wrote, never names, file names or reasons typed by staff. */
function eventText(type: string, message: string, t: Translate) {
  if (type === "voided") return reasonText(message, t);
  if (type === "payment_reversed") {
    const m = /^Payment of (\S+) reversed: ([\s\S]*)$/.exec(message);
    return m ? t("Payment of {amount} reversed: {reason}", { amount: m[1], reason: m[2] }) : message;
  }
  return ["created", "issued", "revision_started", "payment_recorded", "emailed"].includes(type) ? t(message) : message;
}

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { dbUser } = await requireInvoicingPage("invoices.view");
  const { t, lang } = await getT();
  const inv = await loadFullInvoice(id);
  if (!inv) notFound();

  const [payments, events, revisions, revisionOf, createdBy, linkedProject, projectChoices] = await Promise.all([
    prisma.payment.findMany({
      where: { invoiceId: id },
      orderBy: { paidAt: "desc" },
      include: { recordedBy: { select: { fullName: true, email: true } } },
    }),
    prisma.invoiceEvent.findMany({
      where: { invoiceId: id },
      orderBy: { createdAt: "desc" },
      include: { user: { select: { fullName: true, email: true } } },
      take: 200,
    }),
    prisma.invoice.findMany({ where: { revisionOfId: id }, select: { id: true, number: true, status: true } }),
    inv.revisionOfId ? prisma.invoice.findUnique({ where: { id: inv.revisionOfId }, select: { id: true, number: true } }) : null,
    inv.createdById ? prisma.user.findUnique({ where: { id: inv.createdById }, select: { fullName: true, email: true } }) : null,
    inv.projectId ? prisma.project.findUnique({ where: { id: inv.projectId }, select: { id: true, name: true } }) : null,
    can(dbUser.role, "invoices.edit")
      ? prisma.project.findMany({ where: { galleryStatus: { not: "ARCHIVED" } }, select: { id: true, name: true }, orderBy: { name: "asc" }, take: 500 })
      : [],
  ]);

  const status = effectiveStatus(inv);
  const role = dbUser.role;
  const canEdit = can(role, "invoices.edit");
  const canPay = can(role, "payments.record");
  const isDraft = inv.status === "DRAFT";
  const isVoid = inv.status === "VOID";
  const total = toCents(inv.total.toString());
  const paid = toCents(inv.amountPaid.toString());
  const balance = total - paid;
  const c = inv.client;
  const who = (u: { fullName: string; email: string } | null) => (u ? u.fullName || u.email : t("System"));
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link href="/admin/invoices" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {t("Invoices")}
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold">{inv.number}</h1>
            <StatusBadge status={status} />
            {isDemoEmail(c.email) && <DemoBadge />}
          </div>
          <p className="text-muted-foreground">
            <Link href={`/admin/customers/${c.id}`} className="font-medium text-foreground hover:text-secondary">
              {c.customerType === "BUSINESS" && c.companyName ? c.companyName : c.contactName}
            </Link>
            {inv.projectName && <> · {inv.projectName}</>}
          </p>
          {revisionOf && (
            <p className="text-sm text-muted-foreground">
              {t("Revision of")} <Link className="underline" href={`/admin/invoices/${revisionOf.id}`}>{revisionOf.number}</Link>
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {isDraft && canEdit && (
            <BtnLink href={`/admin/invoices/${id}/edit`} variant="primary"><Pencil /> {t("Edit draft")}</BtnLink>
          )}
          <a href={`/admin/invoices/${id}/pdf`} target="_blank" rel="noreferrer" className={btn("outline")}><Eye /> {t("View PDF")}</a>
          <a href={`/admin/invoices/${id}/pdf?download=1`} className={btn("outline")}><FileDown /> {t("Download")}</a>
          {canEdit && (
            <ActionButton action={duplicateInvoiceAction.bind(null, id)} pendingLabel={t("Copying…")}><Copy /> {t("Duplicate")}</ActionButton>
          )}
          {canEdit && !isDraft && !isVoid && paid === BigInt(0) && (
            <ActionButton action={reviseInvoiceAction.bind(null, id)} pendingLabel={t("Opening…")}><FilePen /> {t("Revise")}</ActionButton>
          )}
        </div>
      </div>

      {isVoid && (
        <Notice tone="warn">
          {inv.voidedAt
            ? t("Void since {date}. Reason: {reason}", { date: fmtDate(inv.voidedAt, lang), reason: inv.voidReason ? reasonText(inv.voidReason, t) : "—" })
            : t("Void. Reason: {reason}", { reason: inv.voidReason ? reasonText(inv.voidReason, t) : "—" })}
        </Notice>
      )}
      {isDraft && <Notice tone="info">{t("This is a draft. The customer can’t see it. Finalise it in the editor when it’s ready.")}</Notice>}
      {revisions.length > 0 && (
        <Notice tone="info">
          {t("Revisions:")}{" "}
          {revisions.map((r, i) => (
            <span key={r.id}>
              {i > 0 && ", "}
              <Link className="font-semibold underline" href={`/admin/invoices/${r.id}`}>{r.number}</Link> ({t(r.status.toLowerCase())})
            </span>
          ))}
        </Notice>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs uppercase text-muted-foreground">{t("Invoice total")}</p>
          <p className="text-2xl font-bold tabular-nums">{formatCents(total)}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs uppercase text-muted-foreground">{t("Paid##amount")}</p>
          <p className="text-2xl font-bold tabular-nums text-emerald-600">{formatCents(paid)}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs uppercase text-muted-foreground">{t("Balance due")}</p>
          <p className="text-2xl font-bold tabular-nums text-secondary">{isVoid ? "—" : formatCents(balance)}</p>
        </div>
      </div>

      {!isDraft && !isVoid && (
        <ShareTools
          invoiceId={id}
          number={inv.number}
          canEdit={canEdit}
          shareUrl={inv.shareToken ? `${siteUrl}/i/${inv.shareToken}` : null}
          emailConfigured={isEmailConfigured()}
          customerEmail={c.email}
        />
      )}

      {!isDraft && !isVoid && canPay && balance > BigInt(0) && <RecordPayment invoiceId={id} balance={formatCents(balance)} />}

      <Panel title={t("Details")}>
        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-muted-foreground">{t("Customer")}</dt>
            <dd className="font-medium">{c.contactName}{c.companyName ? ` · ${c.companyName}` : ""}</dd>
            {c.phone && <dd>{c.phone}</dd>}
            {c.email && <dd>{c.email}</dd>}
          </div>
          <div><dt className="text-muted-foreground">{t("Billing address")}</dt><dd className="whitespace-pre-line">{c.address || "—"}</dd></div>
          <div><dt className="text-muted-foreground">{t("Job address")}</dt><dd className="whitespace-pre-line">{inv.jobAddress || "—"}</dd></div>
          <div><dt className="text-muted-foreground">{t("Invoice date")}</dt><dd>{fmtDate(inv.invoiceDate, lang)}</dd></div>
          <div><dt className="text-muted-foreground">{t("Due date")}</dt><dd>{fmtDate(inv.dueDate, lang)}</dd></div>
          <div><dt className="text-muted-foreground">{t("PO / reference")}</dt><dd>{inv.poNumber || "—"}</dd></div>
          <div>
            <dt className="text-muted-foreground">{t("Project")}</dt>
            <ProjectLink invoiceId={id} current={linkedProject} projects={projectChoices} canEdit={canEdit} />
            {inv.projectName && inv.projectName !== linkedProject?.name && <dd className="text-xs text-muted-foreground">{t("Printed as “{name}”", { name: inv.projectName })}</dd>}
          </div>
          <div><dt className="text-muted-foreground">{t("Branch")}</dt><dd>{inv.branch ? `${inv.branch.name} — ${inv.branch.companyName}` : "—"}</dd></div>
          <div><dt className="text-muted-foreground">{t("Created##invoice")}</dt><dd>{fmtDateTime(inv.createdAt, lang)} {t("by {name}", { name: who(createdBy) })}</dd></div>
          <div><dt className="text-muted-foreground">{t("Finalised")}</dt><dd>{inv.issuedAt ? fmtDateTime(inv.issuedAt, lang) : t("Not yet")}</dd></div>
        </dl>
      </Panel>

      <Panel title={t("Lines")}>
        {inv.items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {Array.isArray(inv.lineItems) && inv.lineItems.length
              ? t("This invoice was created before line details were kept. Its PDF shows the stored totals.")
              : t("No lines.")}
          </p>
        ) : (
          <div className="-mx-4 overflow-x-auto sm:mx-0">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="border-b text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="p-2">#</th><th className="p-2">{t("Item")}</th><th className="p-2 text-right">{t("Qty")}</th><th className="p-2">{t("Unit")}</th>
                  <th className="p-2 text-right">{t("Unit price")}</th><th className="p-2 text-center">{t("Taxable")}</th><th className="p-2 text-right">{t("Total")}</th>
                </tr>
              </thead>
              <tbody>
                {inv.items.map((i, idx) => (
                  <tr key={i.id} className="border-b align-top last:border-0">
                    <td className="p-2 text-muted-foreground">{idx + 1}</td>
                    <td className="p-2">
                      <span className="text-xs font-semibold uppercase text-secondary">{t(KIND_LABEL[i.kind])}</span>
                      <span className="block font-medium">{i.material}</span>
                      {i.description && <span className="block text-muted-foreground">{i.description}</span>}
                    </td>
                    <td className="p-2 text-right tabular-nums">{formatQuantity(i.quantity.toString())}</td>
                    <td className="p-2">{i.unit}</td>
                    <td className="p-2 text-right tabular-nums">{formatUnitPrice(i.unitPrice.toString())}</td>
                    <td className="p-2 text-center">{i.taxable ? t("Yes") : t("No")}</td>
                    <td className="p-2 text-right font-semibold tabular-nums">{formatCents(toCents(i.lineTotal.toString()))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <dl className="ml-auto mt-4 max-w-sm space-y-1 text-sm tabular-nums">
          <div className="flex justify-between"><dt>{t("Subtotal")}</dt><dd>{formatCents(toCents(inv.subtotal.toString()))}</dd></div>
          {toCents(inv.discount.toString()) > BigInt(0) && (
            <div className="flex justify-between"><dt>{t("Discount")}</dt><dd>-{formatCents(toCents(inv.discount.toString()))}</dd></div>
          )}
          {inv.taxEnabled && (
            <div className="flex justify-between">
              <dt>{t("Tax ({rate}% on {amount})", { rate: inv.taxRate.toString().replace(/\.?0+$/, ""), amount: formatCents(toCents(inv.taxableSubtotal.toString())) })}</dt>
              <dd>{formatCents(toCents(inv.taxAmount.toString()))}</dd>
            </div>
          )}
          <div className="flex justify-between border-t pt-1 text-base font-bold"><dt>{t("Total")}</dt><dd>{formatCents(total)}</dd></div>
        </dl>
      </Panel>

      {(inv.notes || inv.internalNotes) && (
        <div className="grid gap-4 md:grid-cols-2">
          {inv.notes && (
            <Panel title={t("Notes for the customer")}><p className="whitespace-pre-line text-sm">{inv.notes}</p></Panel>
          )}
          {inv.internalNotes && (
            <Panel
              title={<span className="inline-flex items-center gap-2"><Lock className="size-4" /> {t("Internal notes")}</span>}
              className="border-amber-300 bg-amber-50/40 dark:bg-amber-950/20"
            >
              <p className="whitespace-pre-line text-sm">{inv.internalNotes}</p>
              <p className="mt-2 text-xs text-muted-foreground">{t("Staff only. Never on the PDF.")}</p>
            </Panel>
          )}
        </div>
      )}

      <PhotoManager
        invoiceId={id}
        storageReady={storageDriver() !== null}
        editablePdfFlag={isDraft}
        canEdit={canEdit && !isVoid}
        lines={inv.items.map((i, idx) => ({ id: i.id, label: `${idx + 1}. ${i.material}` }))}
        initial={inv.attachments.map((a) => ({
          id: a.id,
          fileName: a.fileName,
          caption: a.caption,
          showOnInvoice: a.showOnInvoice,
          lineItemId: a.lineItemId,
          sizeBytes: a.sizeBytes,
          width: a.width,
          height: a.height,
        }))}
      />

      <Panel title={t("Payments")}>
        {payments.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("No payments recorded.")}</p>
        ) : (
          <ul className="divide-y text-sm">
            {payments.map((p) => (
              <li key={p.id} className={`flex flex-wrap items-start justify-between gap-2 py-3 ${p.reversedAt ? "opacity-60" : ""}`}>
                <div>
                  <p className="font-semibold tabular-nums">
                    {formatCents(toCents(p.amount.toString()))} · {t(PAYMENT_METHOD_LABEL[p.method] ?? p.method)}
                    {p.reference ? ` · ${t("Ref {reference}", { reference: p.reference })}` : ""}
                  </p>
                  <p className="text-muted-foreground">{t("Received {date} · recorded by {name}", { date: fmtDate(p.paidAt, lang), name: who(p.recordedBy) })}</p>
                  {p.notes && <p className="text-muted-foreground">{p.notes}</p>}
                  {p.reversedAt && <p className="font-medium text-destructive">{t("Reversed {date}: {reason}", { date: fmtDate(p.reversedAt, lang), reason: p.reversalReason ?? "" })}</p>}
                </div>
                {!p.reversedAt && !isVoid && canPay && <ReversePayment paymentId={p.id} />}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {can(role, "invoices.void") && !isVoid && <VoidPanel invoiceId={id} number={inv.number} hasPayments={paid > BigInt(0)} />}

      <Panel title={t("History")}>
        <ol className="space-y-2 text-sm">
          {events.map((e) => (
            <li key={e.id} className="flex flex-wrap gap-x-2">
              <span className="text-muted-foreground">{fmtDateTime(e.createdAt, lang)}</span>
              <span className="font-medium">{t(EVENT_LABEL[e.type] ?? e.type)}</span>
              {e.message && <span className="text-muted-foreground">— {eventText(e.type, e.message, t)}</span>}
              <span className="text-muted-foreground">· {e.user ? who(e.user) : e.type === "share_link_opened" ? t("Customer link") : t("System")}</span>
            </li>
          ))}
          {events.length === 0 && <li className="text-muted-foreground">{t("No history recorded.")}</li>}
        </ol>
      </Panel>
    </div>
  );
}
