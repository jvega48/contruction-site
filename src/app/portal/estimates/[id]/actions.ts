"use server";

import { revalidatePath } from "next/cache";
import { getPortalSession } from "@/lib/portal-auth";
import { prisma } from "@/lib/prisma";

export async function respondToEstimate(estimateId: string, approve: boolean, signatureDataUrl?: string) {
  const { client } = await getPortalSession();

  const estimate = await prisma.estimate.findFirst({
    where: { id: estimateId, clientId: client.id },
  });

  if (!estimate || estimate.status !== "SENT") {
    return { error: "This estimate can no longer be responded to." };
  }

  if (approve && !signatureDataUrl) {
    return { error: "A signature is required to approve this estimate." };
  }

  await prisma.$transaction([
    prisma.estimate.update({
      where: { id: estimateId },
      data: { status: approve ? "APPROVED" : "REJECTED" },
    }),
    ...(approve && signatureDataUrl
      ? [
          prisma.document.create({
            data: {
              name: `Signed Estimate ${estimate.number}`,
              category: "contract",
              url: signatureDataUrl,
              clientId: client.id,
              projectId: estimate.projectId,
            },
          }),
        ]
      : []),
  ]);

  revalidatePath(`/portal/estimates/${estimateId}`);
  revalidatePath("/portal/estimates");
  return { success: true };
}
