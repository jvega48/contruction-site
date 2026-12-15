"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { can } from "@/lib/invoicing/permissions";
import { createDraftFromEstimate, InvoiceError } from "@/lib/invoicing/service";
import { computeEstimateTotal } from "@/lib/estimate-math";
import type { EstimateStatus } from "@/generated/prisma/enums";

async function nextEstimateNumber() {
  const count = await prisma.estimate.count();
  return `EST-${1001 + count}`;
}

export async function createEstimate(formData: FormData) {
  await getAdminSession();

  const clientId = formData.get("clientId") as string;
  const laborCost = Number(formData.get("laborCost") || 0);
  const materialCost = Number(formData.get("materialCost") || 0);
  const equipmentCost = Number(formData.get("equipmentCost") || 0);
  const taxRate = Number(formData.get("taxRate") || 0);
  const discount = Number(formData.get("discount") || 0);
  const marginPct = Number(formData.get("marginPct") || 0);
  const lineItemsRaw = formData.get("lineItems") as string;

  if (!clientId) {
    return { error: "Client is required." };
  }

  let lineItems: unknown;
  try {
    lineItems = JSON.parse(lineItemsRaw || "[]");
  } catch {
    lineItems = [];
  }

  const total = computeEstimateTotal({ laborCost, materialCost, equipmentCost, taxRate, discount, marginPct });

  const estimate = await prisma.estimate.create({
    data: {
      number: await nextEstimateNumber(),
      clientId,
      projectId: (formData.get("projectId") as string) || null,
      lineItems: lineItems as never,
      laborCost,
      materialCost,
      equipmentCost,
      taxRate,
      discount,
      marginPct,
      total,
      notes: (formData.get("notes") as string) || null,
    },
  });

  revalidatePath("/admin/estimates");
  redirect(`/admin/estimates/${estimate.id}`);
}

export async function updateEstimateStatus(estimateId: string, status: EstimateStatus) {
  await getAdminSession();
  await prisma.estimate.update({ where: { id: estimateId }, data: { status } });
  revalidatePath("/admin/estimates");
  revalidatePath(`/admin/estimates/${estimateId}`);
  return { success: true };
}

export async function convertEstimateToInvoice(estimateId: string) {
  const { dbUser } = await getAdminSession();
  if (!can(dbUser.role, "invoices.edit")) {
    return { error: "Your role is not allowed to create invoices." };
  }
  let invoiceId: string;
  try {
    invoiceId = (await createDraftFromEstimate(estimateId, dbUser.id)).id;
  } catch (e) {
    if (e instanceof InvoiceError) return { error: e.message };
    throw e;
  }

  revalidatePath("/admin/estimates");
  revalidatePath("/admin/invoices");
  redirect(`/admin/invoices/${invoiceId}/edit`);
}
