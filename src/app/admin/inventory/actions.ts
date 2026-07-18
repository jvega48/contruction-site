"use server";

import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function createMaterial(formData: FormData) {
  await getAdminSession();

  const name = (formData.get("name") as string)?.trim();
  const unit = (formData.get("unit") as string)?.trim();
  const unitCost = Number(formData.get("unitCost"));

  if (!name || !unit || Number.isNaN(unitCost)) {
    return { error: "Name, unit, and unit cost are required." };
  }

  await prisma.material.create({
    data: {
      name,
      unit,
      unitCost,
      quantity: Number(formData.get("quantity") || 0),
      reorderLevel: Number(formData.get("reorderLevel") || 0),
      supplier: (formData.get("supplier") as string) || null,
      sku: (formData.get("sku") as string) || null,
    },
  });

  revalidatePath("/admin/inventory");
  return { success: true };
}

export async function adjustStock(materialId: string, delta: number) {
  await getAdminSession();

  const material = await prisma.material.findUnique({ where: { id: materialId } });
  if (!material) {
    return { error: "Material not found." };
  }

  await prisma.material.update({
    where: { id: materialId },
    data: { quantity: Math.max(0, material.quantity + delta) },
  });

  revalidatePath("/admin/inventory");
  return { success: true };
}
