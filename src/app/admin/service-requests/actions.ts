"use server";

import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import type { ServiceRequestStatus } from "@/generated/prisma/enums";

export async function updateServiceRequestStatus(requestId: string, status: ServiceRequestStatus) {
  await getAdminSession();
  await prisma.serviceRequest.update({ where: { id: requestId }, data: { status } });
  revalidatePath("/admin/service-requests");
  return { success: true };
}
