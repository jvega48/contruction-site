"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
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
  await getAdminSession();

  const estimate = await prisma.estimate.findUnique({ where: { id: estimateId } });
  if (!estimate) {
    return { error: "Estimate not found." };
  }
  if (estimate.status !== "APPROVED") {
    return { error: "Only approved estimates can be converted to an invoice." };
  }

  const count = await prisma.invoice.count();
  const subtotal = Number(estimate.laborCost) + Number(estimate.materialCost) + Number(estimate.equipmentCost);
  const taxAmount = Number(estimate.total) - subtotal + Number(estimate.discount);

  const invoice = await prisma.invoice.create({
    data: {
      number: `INV-${2001 + count}`,
      clientId: estimate.clientId,
      projectId: estimate.projectId,
      estimateId: estimate.id,
      type: "FINAL",
      status: "DRAFT",
      lineItems: estimate.lineItems as never,
      subtotal,
      taxAmount: Math.max(0, taxAmount),
      discount: estimate.discount,
      total: estimate.total,
      notes: estimate.notes,
    },
  });

  await prisma.estimate.update({ where: { id: estimateId }, data: { status: "CONVERTED" } });

  revalidatePath("/admin/estimates");
  revalidatePath("/admin/invoices");
  redirect(`/admin/invoices/${invoice.id}`);
}
