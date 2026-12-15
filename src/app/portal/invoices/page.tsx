import Link from "next/link";
import { Metadata } from "next";
import { getPortalSession } from "@/lib/portal-auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Invoices" };

const statusColor: Record<string, string> = {
  DRAFT: "bg-muted text-muted-foreground",
  SENT: "bg-secondary/15 text-secondary",
  PARTIAL: "bg-secondary/15 text-secondary",
  PAID: "bg-accent text-accent-foreground",
  OVERDUE: "bg-destructive/10 text-destructive",
  VOID: "bg-muted text-muted-foreground",
};

export default async function PortalInvoicesPage() {
  const { client } = await getPortalSession();

  const invoices = await prisma.invoice.findMany({
    where: { clientId: client.id, status: { not: "DRAFT" } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Invoices</h1>
        <p className="text-muted-foreground">View and pay invoices for your projects.</p>
      </div>

      {invoices.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            No invoices yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {invoices.map((invoice) => (
            <Link
              key={invoice.id}
              href={`/portal/invoices/${invoice.id}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card p-4 hover:bg-muted/50"
            >
              <div>
                <p className="font-medium">Invoice {invoice.number}</p>
                <p className="text-xs text-muted-foreground">
                  {invoice.dueDate ? `Due ${invoice.dueDate.toLocaleDateString()}` : "No due date"}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-semibold">${Number(invoice.total).toLocaleString()}</span>
                <Badge className={statusColor[invoice.status]}>{invoice.status}</Badge>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
