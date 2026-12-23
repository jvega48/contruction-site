import { notFound } from "next/navigation";
import Link from "next/link";
import { Metadata } from "next";
import { Download } from "lucide-react";
import { getPortalSession } from "@/lib/portal-auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { InvoicePayButton } from "./pay-button";
import { flags } from "@/lib/flags";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const { client } = await getPortalSession();
  const invoice = await prisma.invoice.findFirst({ where: { id, clientId: client.id, status: { not: "DRAFT" } } });
  return { title: invoice ? `Invoice ${invoice.number}` : "Invoice" };
}

type LineItem = { description: string; quantity: number; unitPrice: number };

export default async function PortalInvoiceDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ paid?: string }>;
}) {
  const { id } = await params;
  const { paid } = await searchParams;
  const { client } = await getPortalSession();

  const invoice = await prisma.invoice.findFirst({
    where: { id, clientId: client.id, status: { not: "DRAFT" } },
    include: { project: true, payments: { orderBy: { paidAt: "desc" } } },
  });

  if (!invoice) {
    notFound();
  }

  const lineItems = Array.isArray(invoice.lineItems) ? (invoice.lineItems as unknown as LineItem[]) : [];
  const amountDue = Number(invoice.total) - Number(invoice.amountPaid);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {paid === "true" && (
        <div className="rounded-lg bg-accent px-4 py-3 text-sm text-accent-foreground">
          Thank you. Your payment is being processed. This invoice will show it once the payment is confirmed.
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Invoice {invoice.number}</h1>
          <p className="text-muted-foreground">{invoice.project?.name}</p>
        </div>
        <Badge variant="secondary" className="bg-secondary/15 text-secondary">
          {invoice.status}
        </Badge>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Line Items</CardTitle>
          <Link
            href={`/portal/invoices/${invoice.id}/pdf`}
            target="_blank"
            className="flex items-center gap-1.5 text-sm text-secondary hover:underline"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </Link>
        </CardHeader>
        <CardContent>
          <div className="divide-y">
            {lineItems.map((item, i) => (
              <div key={i} className="flex justify-between py-2 text-sm">
                <span>
                  {item.description} × {item.quantity}
                </span>
                <span>${(item.quantity * item.unitPrice).toLocaleString()}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-1 border-t pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>${Number(invoice.subtotal).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tax</span>
              <span>${Number(invoice.taxAmount).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Discount</span>
              <span>-${Number(invoice.discount).toLocaleString()}</span>
            </div>
            <div className="flex justify-between font-semibold">
              <span>Total</span>
              <span>${Number(invoice.total).toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Paid</span>
              <span>${Number(invoice.amountPaid).toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-base font-bold">
              <span>Amount Due</span>
              <span>${amountDue.toLocaleString()}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {invoice.payments.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Payment History</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {invoice.payments.map((payment) => (
              <div key={payment.id} className="flex justify-between text-sm">
                <span>{payment.paidAt.toLocaleDateString()} · {payment.method}</span>
                <span>${Number(payment.amount).toLocaleString()}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {amountDue > 0 && flags.stripePayments && (
        <InvoicePayButton invoiceId={invoice.id} amountDue={amountDue} />
      )}
    </div>
  );
}
