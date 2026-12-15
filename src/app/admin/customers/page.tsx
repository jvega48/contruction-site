import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireInvoicingPage } from "@/lib/invoicing/session";
import { can } from "@/lib/invoicing/permissions";
import { formatCents, toCents } from "@/lib/invoicing/money";
import { btn, BtnLink, DemoBadge, inputCls, isDemoEmail } from "@/components/invoicing/ui";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { dbUser } = await requireInvoicingPage("invoices.view");
  const q = ((await searchParams).q ?? "").trim();
  const customers = await prisma.client.findMany({
    where: q
      ? {
          OR: [
            { contactName: { contains: q, mode: "insensitive" } },
            { companyName: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { phone: { contains: q } },
            { address: { contains: q, mode: "insensitive" } },
          ],
        }
      : undefined,
    include: { invoices: { where: { status: { notIn: ["DRAFT", "VOID"] } }, select: { total: true, amountPaid: true } } },
    orderBy: { contactName: "asc" },
    take: 300,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Customers</h1>
          <p className="text-muted-foreground">Contact details, invoices and balances.</p>
        </div>
        {can(dbUser.role, "customers.edit") && (
          <BtnLink href="/admin/customers/new" variant="primary"><Plus /> New customer</BtnLink>
        )}
      </div>
      <form className="flex gap-2" role="search">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input name="q" defaultValue={q} className={`${inputCls} pl-9`} placeholder="Search name, business, phone, email or address" aria-label="Search customers" />
        </div>
        <button className={btn("dark")}>Search</button>
      </form>
      {customers.length === 0 ? (
        <p className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">{q ? "No customers match." : "No customers yet."}</p>
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {customers.map((c) => {
            const billed = c.invoices.reduce((a, i) => a + toCents(i.total.toString()), BigInt(0));
            const paid = c.invoices.reduce((a, i) => a + toCents(i.amountPaid.toString()), BigInt(0));
            return (
              <li key={c.id}>
                <Link href={`/admin/customers/${c.id}`} className="flex flex-wrap items-center justify-between gap-2 p-4 hover:bg-muted/50">
                  <span>
                    <span className="block font-semibold">{c.customerType === "BUSINESS" && c.companyName ? c.companyName : c.contactName}{isDemoEmail(c.email) && <DemoBadge />}</span>
                    <span className="block text-sm text-muted-foreground">
                      {[c.customerType === "BUSINESS" ? c.contactName : c.companyName, c.phone, c.email].filter(Boolean).join(" · ") || "No contact details"}
                    </span>
                  </span>
                  <span className="text-right text-sm">
                    <span className="block">{c.invoices.length} invoice{c.invoices.length === 1 ? "" : "s"}</span>
                    <span className={`block font-semibold ${billed - paid > BigInt(0) ? "text-secondary" : "text-muted-foreground"}`}>Balance {formatCents(billed - paid)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
