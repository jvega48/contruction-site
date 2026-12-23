import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireInvoicingPage } from "@/lib/invoicing/session";
import { can } from "@/lib/invoicing/permissions";
import { loadFullInvoice } from "@/lib/invoicing/service";
import { storageDriver } from "@/lib/invoicing/storage";
import { getT } from "@/lib/admin-i18n/server";
import { InvoiceEditor } from "./editor";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Edit invoice") };
}

function trimDecimal(v: string, minFrac = 0) {
  if (!v.includes(".")) return minFrac ? `${v}.${"0".repeat(minFrac)}` : v;
  const [w, f] = v.split(".");
  let t = f.replace(/0+$/, "");
  if (t.length < minFrac) t = t.padEnd(minFrac, "0");
  return t ? `${w}.${t}` : w;
}

export default async function EditInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { dbUser } = await requireInvoicingPage("invoices.edit");
  const { t } = await getT();
  const inv = await loadFullInvoice(id);
  if (!inv) notFound();
  if (inv.status !== "DRAFT") redirect(`/admin/invoices/${id}`);

  const [branches, revisionOf] = await Promise.all([
    prisma.companyBranch.findMany({ where: { OR: [{ active: true }, { id: inv.branchId ?? "" }] }, orderBy: [{ isDefault: "desc" }, { name: "asc" }] }),
    inv.revisionOfId ? prisma.invoice.findUnique({ where: { id: inv.revisionOfId }, select: { number: true } }) : null,
  ]);
  const c = inv.client;
  const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <Link href={`/admin/invoices/${id}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {t("Invoice overview")}
      </Link>
      <InvoiceEditor
        invoiceId={inv.id}
        number={inv.number}
        revisionOf={revisionOf?.number ?? null}
        canAddCustomer={can(dbUser.role, "customers.edit")}
        storageReady={storageDriver() !== null}
        branches={branches.map((b) => ({ id: b.id, label: `${b.name} — ${b.companyName}${b.active ? "" : ` (${t("inactive##branch")})`}` }))}
        photos={inv.attachments.map((a) => ({
          id: a.id,
          fileName: a.fileName,
          caption: a.caption,
          showOnInvoice: a.showOnInvoice,
          lineItemId: a.lineItemId,
          sizeBytes: a.sizeBytes,
          width: a.width,
          height: a.height,
        }))}
        initial={{
          customer: {
            id: c.id,
            label: c.customerType === "BUSINESS" && c.companyName ? `${c.companyName} (${c.contactName})` : c.contactName,
            serviceAddress: c.serviceAddress,
          },
          branchId: inv.branchId ?? "",
          invoiceDate: day(inv.invoiceDate),
          dueDate: day(inv.dueDate),
          projectName: inv.projectName ?? "",
          jobAddress: inv.jobAddress ?? "",
          poNumber: inv.poNumber ?? "",
          notes: inv.notes ?? "",
          internalNotes: inv.internalNotes ?? "",
          paymentInstructions: inv.paymentInstructions ?? "",
          terms: inv.terms ?? "",
          taxEnabled: inv.taxEnabled,
          taxRate: trimDecimal(inv.taxRate.toString()),
          discountType: inv.discountType,
          discountValue: trimDecimal(inv.discountValue.toString()),
          items: inv.items.map((i) => ({
            id: i.id,
            kind: i.kind,
            material: i.material,
            description: i.description ?? "",
            quantity: trimDecimal(i.quantity.toString()),
            unit: i.unit,
            unitPrice: trimDecimal(i.unitPrice.toString(), 2),
            taxable: i.taxable,
            catalogItemId: i.catalogItemId,
          })),
        }}
      />
    </div>
  );
}
