import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getT } from "@/lib/admin-i18n/server";
import { prisma } from "@/lib/prisma";
import { requireInvoicingPage } from "@/lib/invoicing/session";
import { can } from "@/lib/invoicing/permissions";
import { ensureDefaultBranch, formatInvoiceNumber, getNumbering } from "@/lib/invoicing/service";
import { NewInvoiceStart } from "./start";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("New invoice") };
}

export default async function NewInvoicePage({ searchParams }: { searchParams: Promise<{ customer?: string }> }) {
  const { dbUser } = await requireInvoicingPage("invoices.edit");
  const { t } = await getT();
  await ensureDefaultBranch();
  const { customer } = await searchParams;
  const [branches, numbering, preset] = await Promise.all([
    prisma.companyBranch.findMany({ where: { active: true }, orderBy: [{ isDefault: "desc" }, { name: "asc" }] }),
    getNumbering(),
    customer ? prisma.client.findUnique({ where: { id: customer } }) : null,
  ]);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link href="/admin/invoices" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {t("Invoices")}
      </Link>
      <div>
        <h1 className="text-2xl font-bold">{t("New invoice")}</h1>
        <p className="text-muted-foreground">
          {t("Choose the customer and branch. The invoice gets its number (next: {number}) when you continue, then you add materials, photos and totals.", {
            number: formatInvoiceNumber(numbering.prefix, numbering.nextNumber, numbering.padding),
          })}
        </p>
      </div>
      <NewInvoiceStart
        branches={branches.map((b) => ({ id: b.id, label: `${b.name} — ${b.companyName}`, address: b.address }))}
        canAddCustomer={can(dbUser.role, "customers.edit")}
        preset={
          preset
            ? {
                id: preset.id,
                label: preset.customerType === "BUSINESS" && preset.companyName ? `${preset.companyName} (${preset.contactName})` : preset.contactName,
                serviceAddress: preset.serviceAddress,
              }
            : null
        }
      />
    </div>
  );
}
