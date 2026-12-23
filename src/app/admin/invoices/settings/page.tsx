import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getT } from "@/lib/admin-i18n/server";
import { prisma } from "@/lib/prisma";
import { requireInvoicingPage } from "@/lib/invoicing/session";
import { ensureDefaultBranch, formatInvoiceNumber, getNumbering, getSettings } from "@/lib/invoicing/service";
import { storageDriver } from "@/lib/invoicing/storage";
import { isEmailConfigured } from "@/lib/email";
import { Notice, Panel } from "@/components/invoicing/ui";
import { BranchForm, DefaultsForm, NumberingForm } from "./forms";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Invoice settings") };
}

export default async function InvoiceSettingsPage() {
  await requireInvoicingPage("settings.edit");
  const { t } = await getT();
  await ensureDefaultBranch();
  const [settings, numbering, branches, used] = await Promise.all([
    getSettings(),
    getNumbering(),
    prisma.companyBranch.findMany({ orderBy: [{ isDefault: "desc" }, { name: "asc" }] }),
    prisma.invoice.count(),
  ]);
  const storage = storageDriver();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/admin/invoices" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {t("Invoices")}
      </Link>
      <h1 className="text-2xl font-bold">{t("Invoice settings")}</h1>

      <Panel title={t("Services")}>
        <ul className="space-y-2 text-sm">
          <li><strong>{t("Photo storage:")}</strong> {storage === "supabase" ? t("Supabase Storage (private bucket “invoice-files”)") : storage === "local" ? t("Local folder (development only)") : t("Not configured — photo and logo uploads are off.")}</li>
          <li><strong>{t("Email:")}</strong> {isEmailConfigured() ? t("Resend is configured; invoices can be emailed.") : t("Not configured — the Email button is off. Invoices can still be downloaded, printed and shared.")}</li>
        </ul>
      </Panel>

      <Panel title={t("Invoice numbers")} description={used === 1
        ? t("Numbers are given out one at a time, so two people never get the same number. {n} invoice exist; numbers already used are skipped.", { n: used })
        : t("Numbers are given out one at a time, so two people never get the same number. {n} invoices exist; numbers already used are skipped.", { n: used })}>
        <NumberingForm initial={{ prefix: numbering.prefix, nextNumber: numbering.nextNumber, padding: numbering.padding }} example={formatInvoiceNumber(numbering.prefix, numbering.nextNumber, numbering.padding)} />
      </Panel>

      <Panel title={t("Defaults for new invoices")} description={t("Copied onto each new invoice, where they can still be changed. Leave anything empty that hasn’t been decided.")}>
        <Notice tone="info">{t("Payment instructions and terms are the company’s own wording. Nothing has been filled in for you.")}</Notice>
        <div className="mt-4"><DefaultsForm initial={settings} /></div>
      </Panel>

      <Panel id="branches" title={t("Branches")} description={t("The issuing branch prints at the top of the invoice. Issued invoices keep the details they were issued with.")}>
        <div className="space-y-6">
          {branches.map((b) => (
            <details key={b.id} className="rounded-lg border p-4" open={branches.length === 1}>
              <summary className="cursor-pointer font-semibold">{b.name} — {b.companyName}{b.isDefault ? ` ${t("(default)")}` : ""}{b.active ? "" : ` ${t("(inactive)##branch")}`}</summary>
              <div className="mt-4">
                <BranchForm
                  storageReady={storage !== null}
                  branch={{
                    id: b.id,
                    name: b.name,
                    companyName: b.companyName,
                    address: b.address,
                    phone: b.phone ?? "",
                    email: b.email ?? "",
                    licenseInfo: b.licenseInfo ?? "",
                    otherInfo: b.otherInfo ?? "",
                    active: b.active,
                    isDefault: b.isDefault,
                    hasLogo: !!b.logoPath,
                  }}
                />
              </div>
            </details>
          ))}
          <details className="rounded-lg border border-dashed p-4">
            <summary className="cursor-pointer font-semibold">{t("Add a branch")}</summary>
            <div className="mt-4"><BranchForm storageReady={storage !== null} /></div>
          </details>
        </div>
      </Panel>
    </div>
  );
}
