"use server";

import { redirect } from "next/navigation";
import { getPortalSession } from "@/lib/portal-auth";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { flags } from "@/lib/flags";

export async function createInvoiceCheckout(invoiceId: string) {
  const { client } = await getPortalSession();

  const invoice = await prisma.invoice.findFirst({
    where: { id: invoiceId, clientId: client.id, status: { notIn: ["DRAFT", "VOID", "PAID"] } },
  });

  if (!invoice) {
    return { error: "Invoice not found" };
  }

  if (!flags.stripePayments || !stripe) {
    return { error: "Online payments are not available right now. Please contact your project manager." };
  }

  const amountDue = Number(invoice.total) - Number(invoice.amountPaid);

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: "usd",
          product_data: { name: `Invoice ${invoice.number}` },
          unit_amount: Math.round(amountDue * 100),
        },
        quantity: 1,
      },
    ],
    success_url: `${process.env.NEXT_PUBLIC_SITE_URL}/portal/invoices/${invoice.id}?paid=true`,
    cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/portal/invoices/${invoice.id}`,
    metadata: { invoiceId: invoice.id },
  });

  if (!session.url) {
    return { error: "Could not start checkout session" };
  }

  redirect(session.url);
}
