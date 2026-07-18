import Link from "next/link";
import { Metadata } from "next";
import { Plus } from "lucide-react";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Invoices" };

const statusColor: Record<string, string> = {
  DRAFT: "bg-muted text-muted-foreground",
  SENT: "bg-secondary/15 text-secondary",
  PARTIAL: "bg-secondary/15 text-secondary",
  PAID: "bg-accent text-accent-foreground",
  OVERDUE: "bg-destructive/10 text-destructive",
  VOID: "bg-muted text-muted-foreground",
};

export default async function AdminInvoicesPage() {
  await getAdminSession();

  const invoices = await prisma.invoice.findMany({
    orderBy: { createdAt: "desc" },
    include: { client: true },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Invoices</h1>
          <p className="text-muted-foreground">Create, send, and track invoice payments.</p>
        </div>
        <Button nativeButton={false} render={<Link href="/admin/invoices/new" />}>
          <Plus className="mr-1.5 h-4 w-4" />
          New Invoice
        </Button>
      </div>

      {invoices.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">No invoices yet.</CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {invoices.map((invoice) => (
            <Link
              key={invoice.id}
              href={`/admin/invoices/${invoice.id}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card p-4 hover:bg-muted/50"
            >
              <div>
                <p className="font-medium">{invoice.number}</p>
                <p className="text-xs text-muted-foreground">{invoice.client.contactName}</p>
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
