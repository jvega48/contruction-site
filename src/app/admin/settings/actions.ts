"use server";

import { revalidatePath } from "next/cache";
import { getAdminSession, isManager } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function upsertSetting(formData: FormData) {
  const { dbUser } = await getAdminSession();
  if (!isManager(dbUser.role)) {
    return { error: "Only administrators and office managers can change settings." };
  }

  const key = (formData.get("key") as string)?.trim();
  const value = (formData.get("value") as string)?.trim();

  if (!key || !value) {
    return { error: "Key and value are required." };
  }

  let parsedValue: unknown = value;
  try {
    parsedValue = JSON.parse(value);
  } catch {
    // keep as plain string if not valid JSON
  }

  await prisma.setting.upsert({
    where: { key },
    update: { value: parsedValue as never },
    create: { key, value: parsedValue as never },
  });

  revalidatePath("/admin/settings");
  return { success: true };
}

export async function deleteSetting(key: string) {
  const { dbUser } = await getAdminSession();
  if (!isManager(dbUser.role)) {
    return { error: "Only administrators and office managers can change settings." };
  }

  await prisma.setting.delete({ where: { key } });
  revalidatePath("/admin/settings");
  return { success: true };
}
