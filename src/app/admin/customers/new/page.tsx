import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getT } from "@/lib/admin-i18n/server";
import { requireInvoicingPage } from "@/lib/invoicing/session";
import { Panel } from "@/components/invoicing/ui";
import { NewCustomer } from "./form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("New customer") };
}

export default async function NewCustomerPage() {
  await requireInvoicingPage("customers.edit");
  const { t } = await getT();
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link href="/admin/customers" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {t("Customers")}
      </Link>
      <h1 className="text-2xl font-bold">{t("New customer")}</h1>
      <Panel><NewCustomer /></Panel>
    </div>
  );
}
