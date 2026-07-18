"use server";

import { revalidatePath } from "next/cache";
import { getPortalSession } from "@/lib/portal-auth";
import { prisma } from "@/lib/prisma";

export async function respondToEstimate(estimateId: string, approve: boolean) {
  const { client } = await getPortalSession();

  const estimate = await prisma.estimate.findFirst({
    where: { id: estimateId, clientId: client.id },
  });

  if (!estimate || estimate.status !== "SENT") {
    return { error: "This estimate can no longer be responded to." };
  }

  await prisma.estimate.update({
    where: { id: estimateId },
    data: { status: approve ? "APPROVED" : "REJECTED" },
  });

  revalidatePath(`/portal/estimates/${estimateId}`);
  revalidatePath("/portal/estimates");
  return { success: true };
}
