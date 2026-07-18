"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { twilioClient } from "@/lib/twilio";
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
  await prisma.invoice.update({ where: { id: invoiceId }, data: { status } });
  revalidatePath("/admin/invoices");
  revalidatePath(`/admin/invoices/${invoiceId}`);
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

  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
  if (!invoice) {
    return { error: "Invoice not found." };
  }

  await prisma.$transaction([
    prisma.payment.create({
      data: { invoiceId, amount, method, reference: (formData.get("reference") as string) || null },
    }),
    prisma.invoice.update({
      where: { id: invoiceId },
      data: {
        amountPaid: Number(invoice.amountPaid) + amount,
        status:
          Number(invoice.amountPaid) + amount >= Number(invoice.total)
            ? "PAID"
            : "PARTIAL",
      },
    }),
  ]);

  revalidatePath(`/admin/invoices/${invoiceId}`);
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
