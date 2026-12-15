"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireInvoicing } from "@/lib/invoicing/session";
import { removeFile } from "@/lib/invoicing/storage";
import type { ActionResult } from "./actions";

const updateSchema = z.object({
  caption: z.string().trim().max(300).nullable(),
  showOnInvoice: z.boolean(),
  lineItemId: z.string().uuid().nullable(),
});

export async function updateAttachment(id: string, raw: unknown): Promise<ActionResult> {
  const { dbUser } = await requireInvoicing("invoices.edit");
  const parsed = updateSchema.safeParse(raw);
  if (!parsed.success) return { error: "Check the photo details." };
  const a = await prisma.invoiceAttachment.findUnique({ where: { id }, include: { invoice: { select: { status: true } } } });
  if (!a) return { error: "Photo not found." };
  const { caption, showOnInvoice, lineItemId } = parsed.data;
  if (a.invoice.status !== "DRAFT" && showOnInvoice !== a.showOnInvoice) {
    return { error: "The invoice is finalised, so the photos on its PDF can't change. Create a revision instead." };
  }
  if (lineItemId) {
    const line = await prisma.invoiceLineItem.findFirst({ where: { id: lineItemId, invoiceId: a.invoiceId } });
    if (!line) return { error: "That line is not on this invoice (save the invoice first)." };
  }
  await prisma.$transaction([
    prisma.invoiceAttachment.update({ where: { id }, data: { caption: caption || null, showOnInvoice, lineItemId } }),
    prisma.invoiceEvent.create({
      data: { invoiceId: a.invoiceId, userId: dbUser.id, type: "photo_updated", message: a.fileName },
    }),
  ]);
  revalidatePath(`/admin/invoices/${a.invoiceId}`);
  return { ok: true };
}

export async function deleteAttachment(id: string): Promise<ActionResult> {
  const { dbUser } = await requireInvoicing("invoices.edit");
  const a = await prisma.invoiceAttachment.findUnique({ where: { id }, include: { invoice: { select: { status: true } } } });
  if (!a) return { error: "Photo not found." };
  if (a.invoice.status !== "DRAFT" && a.showOnInvoice) {
    return { error: "This photo is on the issued invoice and is kept with it." };
  }
  await prisma.$transaction([
    prisma.invoiceAttachment.delete({ where: { id } }),
    prisma.invoiceEvent.create({
      data: { invoiceId: a.invoiceId, userId: dbUser.id, type: "photo_removed", message: a.fileName },
    }),
  ]);
  await removeFile(a.storagePath).catch((e) => console.error("[invoice-photo] storage delete failed", e));
  revalidatePath(`/admin/invoices/${a.invoiceId}`);
  return { ok: true };
}

export async function reorderAttachments(invoiceId: string, ids: string[]): Promise<ActionResult> {
  await requireInvoicing("invoices.edit");
  const own = await prisma.invoiceAttachment.findMany({ where: { invoiceId }, select: { id: true } });
  const set = new Set(own.map((a) => a.id));
  if (ids.length !== set.size || ids.some((i) => !set.has(i))) return { error: "Reload the page and try again." };
  await prisma.$transaction(ids.map((id, position) => prisma.invoiceAttachment.update({ where: { id }, data: { position } })));
  revalidatePath(`/admin/invoices/${invoiceId}`);
  return { ok: true };
}
