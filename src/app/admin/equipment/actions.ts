"use server";

import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import type { EquipmentType } from "@/generated/prisma/enums";

export async function createEquipment(formData: FormData) {
  await getAdminSession();

  const name = (formData.get("name") as string)?.trim();
  const type = formData.get("type") as EquipmentType;

  if (!name || !type) {
    return { error: "Name and type are required." };
  }

  await prisma.equipment.create({
    data: {
      name,
      type,
      serialNumber: (formData.get("serialNumber") as string) || null,
      nextServiceAt: formData.get("nextServiceAt")
        ? new Date(formData.get("nextServiceAt") as string)
        : null,
    },
  });

  revalidatePath("/admin/equipment");
  return { success: true };
}

export async function updateEquipmentStatus(equipmentId: string, status: string) {
  await getAdminSession();
  await prisma.equipment.update({ where: { id: equipmentId }, data: { status } });
  revalidatePath("/admin/equipment");
  return { success: true };
}

export async function logService(formData: FormData) {
  await getAdminSession();

  const equipmentId = formData.get("equipmentId") as string;
  const nextServiceAt = formData.get("nextServiceAt") as string;

  await prisma.equipment.update({
    where: { id: equipmentId },
    data: {
      lastServiceAt: new Date(),
      nextServiceAt: nextServiceAt ? new Date(nextServiceAt) : null,
    },
  });

  revalidatePath("/admin/equipment");
  return { success: true };
}
