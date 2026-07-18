import { notFound } from "next/navigation";
import Link from "next/link";
import { Metadata } from "next";
import { Download } from "lucide-react";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { InvoiceStatusControls } from "./status-controls";
import { PaymentForm } from "./payment-form";
import { SmsReminderButton } from "./sms-reminder-button";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const invoice = await prisma.invoice.findUnique({ where: { id } });
  return { title: invoice ? `Invoice ${invoice.number}` : "Invoice" };
}

type LineItem = { description: string; quantity: number; unitPrice: number };

export default async function AdminInvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await getAdminSession();

  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: { client: true, project: true, payments: { orderBy: { paidAt: "desc" } } },
  });

  if (!invoice) {
    notFound();
  }

  const lineItems = Array.isArray(invoice.lineItems) ? (invoice.lineItems as unknown as LineItem[]) : [];
  const amountDue = Number(invoice.total) - Number(invoice.amountPaid);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Invoice {invoice.number}</h1>
          <p className="text-muted-foreground">
            {invoice.client.contactName} {invoice.project ? `· ${invoice.project.name}` : ""}
          </p>
        </div>
        <InvoiceStatusControls invoiceId={invoice.id} status={invoice.status} />
      </div>

      {(invoice.status === "SENT" || invoice.status === "OVERDUE" || invoice.status === "PARTIAL") && (
        <SmsReminderButton invoiceId={invoice.id} />
      )}

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Line Items</CardTitle>
          <Link
            href={`/admin/invoices/${invoice.id}/pdf`}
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

      <Card>
        <CardHeader>
          <CardTitle>Payments</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <PaymentForm invoiceId={invoice.id} />
          <div className="space-y-2">
            {invoice.payments.length === 0 && (
              <p className="text-sm text-muted-foreground">No payments recorded.</p>
            )}
            {invoice.payments.map((payment) => (
              <div key={payment.id} className="flex justify-between text-sm">
                <span>
                  {payment.paidAt.toLocaleDateString()} · {payment.method}
                  {payment.reference ? ` · ${payment.reference}` : ""}
                </span>
                <span>${Number(payment.amount).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
