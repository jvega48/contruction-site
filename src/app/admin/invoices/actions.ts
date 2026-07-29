"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { twilioClient } from "@/lib/twilio";
import { escapeHtml, sendEmail } from "@/lib/email";
import type { InvoiceStatus, InvoiceType, PaymentMethod } from "@/generated/prisma/enums";

async function nextInvoiceNumber() {
  const count = await prisma.invoice.count();
  return `INV-${2001 + count}`;
}

export async function createInvoice(formData: FormData) {
  await getAdminSession();

  const clientId = formData.get("clientId") as string;
  const lineItemsRaw = formData.get("lineItems") as string;
  const subtotal = Number(formData.get("subtotal") || 0);
  const taxAmount = Number(formData.get("taxAmount") || 0);
  const discount = Number(formData.get("discount") || 0);

  if (!clientId) {
    return { error: "Client is required." };
  }

  let lineItems: unknown;
  try {
    lineItems = JSON.parse(lineItemsRaw || "[]");
  } catch {
    lineItems = [];
  }

  const total = Math.max(0, subtotal + taxAmount - discount);
  const dueDate = formData.get("dueDate") as string;

  const invoice = await prisma.invoice.create({
    data: {
      number: await nextInvoiceNumber(),
      clientId,
      projectId: (formData.get("projectId") as string) || null,
      type: (formData.get("type") as InvoiceType) || "DRAFT",
      lineItems: lineItems as never,
      subtotal,
      taxAmount,
      discount,
      total,
      dueDate: dueDate ? new Date(dueDate) : null,
      notes: (formData.get("notes") as string) || null,
    },
  });

  revalidatePath("/admin/invoices");
  redirect(`/admin/invoices/${invoice.id}`);
}

export async function duplicateInvoice(invoiceId: string) {
  await getAdminSession();

  const source = await prisma.invoice.findUnique({ where: { id: invoiceId } });
  if (!source) {
    return { error: "Invoice not found." };
  }

  const invoice = await prisma.invoice.create({
    data: {
      number: await nextInvoiceNumber(),
      clientId: source.clientId,
      projectId: source.projectId,
      type: source.type,
      status: "DRAFT",
      lineItems: source.lineItems as never,
      subtotal: source.subtotal,
      taxAmount: source.taxAmount,
      discount: source.discount,
      total: source.total,
      notes: source.notes,
    },
  });

  revalidatePath("/admin/invoices");
  redirect(`/admin/invoices/${invoice.id}`);
}

export async function updateInvoiceStatus(invoiceId: string, status: InvoiceStatus) {
  await getAdminSession();
  const invoice = await prisma.invoice.update({
    where: { id: invoiceId },
    data: { status },
    include: { client: true },
  });
  revalidatePath("/admin/invoices");
  revalidatePath(`/admin/invoices/${invoiceId}`);

  if (status === "SENT") {
    await sendEmail({
      to: invoice.client.email,
      subject: `Invoice ${invoice.number} from Ubices Construction`,
      html: `
        <p>Hi ${escapeHtml(invoice.client.contactName)},</p>
        <p>A new invoice is ready for your review.</p>
        <p><strong>Invoice:</strong> ${invoice.number}<br />
        <strong>Total:</strong> $${Number(invoice.total).toLocaleString()}${
          invoice.dueDate ? `<br /><strong>Due:</strong> ${invoice.dueDate.toLocaleDateString()}` : ""
        }</p>
        <p>Log in to your client portal to view the full invoice and make a payment.</p>
      `,
    });
  }

  return { success: true };
}

export async function recordPayment(formData: FormData) {
  await getAdminSession();

  const invoiceId = formData.get("invoiceId") as string;
  const amount = Number(formData.get("amount"));
  const method = formData.get("method") as PaymentMethod;

  if (!invoiceId || Number.isNaN(amount) || amount <= 0) {
    return { error: "Enter a valid payment amount." };
  }

  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId }, include: { client: true } });
  if (!invoice) {
    return { error: "Invoice not found." };
  }

  const newAmountPaid = Number(invoice.amountPaid) + amount;
  const newStatus = newAmountPaid >= Number(invoice.total) ? "PAID" : "PARTIAL";

  await prisma.$transaction([
    prisma.payment.create({
      data: { invoiceId, amount, method, reference: (formData.get("reference") as string) || null },
    }),
    prisma.invoice.update({
      where: { id: invoiceId },
      data: { amountPaid: newAmountPaid, status: newStatus },
    }),
  ]);

  revalidatePath(`/admin/invoices/${invoiceId}`);

  if (newStatus === "PAID") {
    await sendEmail({
      to: invoice.client.email,
      subject: `Payment received for invoice ${invoice.number}`,
      html: `
        <p>Hi ${escapeHtml(invoice.client.contactName)},</p>
        <p>We've received your payment in full for invoice ${invoice.number}. Thank you!</p>
        <p><strong>Total paid:</strong> $${newAmountPaid.toLocaleString()}</p>
      `,
    });
  }

  return { success: true };
}

export async function sendSmsReminder(invoiceId: string) {
  await getAdminSession();

  if (!twilioClient) {
    return { error: "SMS reminders are not configured. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER." };
  }

  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId }, include: { client: true } });
  if (!invoice) {
    return { error: "Invoice not found." };
  }
  if (!invoice.client.phone) {
    return { error: "This client has no phone number on file." };
  }

  const amountDue = Number(invoice.total) - Number(invoice.amountPaid);

  try {
    await twilioClient.messages.create({
      to: invoice.client.phone,
      from: process.env.TWILIO_FROM_NUMBER,
      body: `Ubices Construction: Invoice ${invoice.number} for $${amountDue.toLocaleString()} is ${invoice.status === "OVERDUE" ? "overdue" : "due"}. Please contact us to arrange payment.`,
    });
    return { success: true };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Failed to send SMS." };
  }
}
