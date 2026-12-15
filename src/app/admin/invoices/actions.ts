"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { escapeHtml, isEmailConfigured, sendEmail } from "@/lib/email";
import { ForbiddenError } from "@/lib/invoicing/permissions";
import { requireInvoicing } from "@/lib/invoicing/session";
import { renderInvoicePdf } from "@/lib/invoicing/render";
import { removeFile } from "@/lib/invoicing/storage";
import { formatCents, toCents } from "@/lib/invoicing/money";
import {
  createDraft,
  createShareLink,
  deleteDraft,
  duplicateInvoice,
  InvoiceError,
  issueInvoice,
  recordEvent,
  recordPayment,
  reversePayment,
  reviseInvoice,
  revokeShareLink,
  saveDraft,
  voidInvoice,
} from "@/lib/invoicing/service";

export type ActionResult = { error?: string; ok?: boolean; savedAt?: string; url?: string };

/** Turns expected problems into a message for the form; anything else is a real error. */
async function run(fn: () => Promise<ActionResult | void>): Promise<ActionResult> {
  try {
    return (await fn()) ?? { ok: true };
  } catch (e) {
    if (e instanceof InvoiceError || e instanceof ForbiddenError) return { error: e.message };
    throw e;
  }
}

function refresh(id?: string) {
  revalidatePath("/admin/invoices");
  if (id) revalidatePath(`/admin/invoices/${id}`);
}

export async function createInvoiceDraft(input: { clientId: string; branchId: string | null }): Promise<ActionResult> {
  let id = "";
  const result = await run(async () => {
    const { dbUser } = await requireInvoicing("invoices.edit");
    id = (await createDraft({ ...input, userId: dbUser.id })).id;
  });
  if (result.error) return result;
  refresh();
  redirect(`/admin/invoices/${id}/edit`);
}

export async function saveInvoiceDraft(id: string, input: unknown): Promise<ActionResult> {
  return run(async () => {
    const { dbUser } = await requireInvoicing("invoices.edit");
    const saved = await saveDraft(id, input, dbUser.id);
    refresh(id);
    return { ok: true, savedAt: saved.updatedAt.toISOString() };
  });
}

/** Saves the latest edits, then finalises: the invoice is locked and marked sent. */
export async function finalizeInvoice(id: string, input: unknown): Promise<ActionResult> {
  return run(async () => {
    const { dbUser } = await requireInvoicing("invoices.edit");
    await saveDraft(id, input, dbUser.id);
    await issueInvoice(id, dbUser.id);
    refresh(id);
    return { ok: true, url: `/admin/invoices/${id}` };
  });
}

export async function deleteInvoiceDraft(id: string): Promise<ActionResult> {
  const result = await run(async () => {
    await requireInvoicing("invoices.edit");
    const paths = await deleteDraft(id);
    await Promise.allSettled(paths.map((p) => removeFile(p)));
  });
  if (result.error) return result;
  refresh();
  redirect("/admin/invoices");
}

export async function recordInvoicePayment(id: string, input: unknown): Promise<ActionResult> {
  return run(async () => {
    const { dbUser } = await requireInvoicing("payments.record");
    await recordPayment(id, input, dbUser.id);
    refresh(id);
  });
}

export async function reverseInvoicePayment(paymentId: string, reason: string): Promise<ActionResult> {
  return run(async () => {
    const { dbUser } = await requireInvoicing("payments.record");
    const invoiceId = await reversePayment(paymentId, reason, dbUser.id);
    refresh(invoiceId);
  });
}

export async function voidInvoiceAction(id: string, reason: string, confirmNumber: string): Promise<ActionResult> {
  return run(async () => {
    const { dbUser } = await requireInvoicing("invoices.void");
    const inv = await prisma.invoice.findUnique({ where: { id }, select: { number: true } });
    if (!inv) throw new InvoiceError("Invoice not found.");
    if (confirmNumber.trim() !== inv.number) {
      throw new InvoiceError(`Type the invoice number (${inv.number}) to confirm.`);
    }
    await voidInvoice(id, reason, dbUser.id);
    refresh(id);
  });
}

export async function duplicateInvoiceAction(id: string): Promise<ActionResult> {
  let newId = "";
  const result = await run(async () => {
    const { dbUser } = await requireInvoicing("invoices.edit");
    newId = (await duplicateInvoice(id, dbUser.id)).id;
  });
  if (result.error) return result;
  refresh();
  redirect(`/admin/invoices/${newId}/edit`);
}

export async function reviseInvoiceAction(id: string): Promise<ActionResult> {
  let newId = "";
  const result = await run(async () => {
    const { dbUser } = await requireInvoicing("invoices.edit");
    newId = (await reviseInvoice(id, dbUser.id)).id;
  });
  if (result.error) return result;
  refresh(id);
  redirect(`/admin/invoices/${newId}/edit`);
}

export async function createShareLinkAction(id: string): Promise<ActionResult> {
  return run(async () => {
    const { dbUser } = await requireInvoicing("invoices.edit");
    const token = await createShareLink(id, dbUser.id);
    refresh(id);
    return { ok: true, url: `/i/${token}` };
  });
}

export async function revokeShareLinkAction(id: string): Promise<ActionResult> {
  return run(async () => {
    const { dbUser } = await requireInvoicing("invoices.edit");
    await revokeShareLink(id, dbUser.id);
    refresh(id);
  });
}

/** Records that the invoice was printed or shared from the device (for the history). */
export async function logInvoiceShared(
  id: string,
  how: "printed" | "shared_from_device" | "link_copied",
): Promise<ActionResult> {
  return run(async () => {
    const { dbUser } = await requireInvoicing("invoices.view");
    await recordEvent(id, dbUser.id, how);
  });
}

/** Emails the PDF. Only available when Resend is configured; never pretends to send. */
export async function emailInvoiceAction(id: string, input: { to: string; message: string }): Promise<ActionResult> {
  return run(async () => {
    const { dbUser } = await requireInvoicing("invoices.edit");
    if (!isEmailConfigured()) {
      throw new InvoiceError("Email is not configured, so this invoice cannot be emailed from the app.");
    }
    const to = input.to.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) throw new InvoiceError("Enter a valid email address.");
    const rendered = await renderInvoicePdf(id);
    if (!rendered) throw new InvoiceError("Invoice not found.");
    const { invoice, view, buffer } = rendered;
    if (invoice.status === "DRAFT" || invoice.status === "VOID") {
      throw new InvoiceError("Only a finalised invoice can be emailed.");
    }
    const companyName = view.branch?.companyName ?? "JLRR Construction";
    const balance = toCents(invoice.total.toString()) - toCents(invoice.amountPaid.toString());
    const intro = input.message.trim()
      ? `<p>${escapeHtml(input.message.trim()).replace(/\n/g, "<br>")}</p>`
      : `<p>Please find invoice ${escapeHtml(invoice.number)} attached.</p>`;
    const contact = [view.branch?.phone, view.branch?.email].filter(Boolean).map((v) => escapeHtml(v!)).join("<br>");
    const result = await sendEmail({
      to,
      subject: `Invoice ${invoice.number} from ${companyName}`,
      html: `${intro}<p>Invoice: <strong>${escapeHtml(invoice.number)}</strong><br>Balance due: <strong>${formatCents(balance)}</strong></p><p>${escapeHtml(companyName)}${contact ? `<br>${contact}` : ""}</p>`,
      replyTo: view.branch?.email ?? undefined,
      attachments: [{ filename: `${invoice.number}.pdf`, content: Buffer.from(buffer) }],
    });
    if (!("success" in result)) {
      throw new InvoiceError(`The email was not sent${"error" in result && result.error ? `: ${result.error}` : "."}`);
    }
    await recordEvent(id, dbUser.id, "emailed", `Emailed to ${to}`);
    refresh(id);
  });
}

/**
 * Links an invoice to a project, or removes the link. This is filing
 * information only: it never changes amounts, the issued copy or the PDF,
 * so it is allowed on finalised invoices too. Every change is in the history.
 */
export async function linkInvoiceProject(id: string, projectId: string | null): Promise<ActionResult> {
  const { dbUser } = await requireInvoicing("invoices.edit");
  if (projectId !== null && !/^[0-9a-f-]{36}$/i.test(projectId)) return { error: "Choose a project from the list." };
  const inv = await prisma.invoice.findUnique({ where: { id }, select: { id: true, projectId: true, project: { select: { name: true } } } });
  if (!inv) return { error: "Invoice not found." };
  if (inv.projectId === projectId) return { ok: true };
  const project = projectId ? await prisma.project.findUnique({ where: { id: projectId }, select: { id: true, name: true, galleryStatus: true } }) : null;
  if (projectId && !project) return { error: "That project no longer exists." };
  if (project?.galleryStatus === "ARCHIVED") return { error: "That project is archived. Restore it first." };
  await prisma.$transaction([
    prisma.invoice.update({ where: { id }, data: { projectId, updatedById: dbUser.id } }),
    prisma.invoiceEvent.create({
      data: {
        invoiceId: id,
        userId: dbUser.id,
        type: project ? "project_linked" : "project_unlinked",
        message: project ? project.name : inv.project?.name ?? null,
      },
    }),
  ]);
  revalidatePath(`/admin/invoices/${id}`);
  if (inv.projectId) revalidatePath(`/admin/projects/${inv.projectId}`);
  if (projectId) revalidatePath(`/admin/projects/${projectId}`);
  return { ok: true };
}
