import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireInvoicingPage } from "@/lib/invoicing/session";
import { Panel } from "@/components/invoicing/ui";
import { NewCustomer } from "./form";

export const metadata: Metadata = { title: "New customer" };

export default async function NewCustomerPage() {
  await requireInvoicingPage("customers.edit");
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link href="/admin/customers" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Customers
      </Link>
      <h1 className="text-2xl font-bold">New customer</h1>
      <Panel><NewCustomer /></Panel>
    </div>
  );
}
