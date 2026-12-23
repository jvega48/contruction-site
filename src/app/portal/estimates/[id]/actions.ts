"use server";

import { revalidatePath } from "next/cache";
import { getPortalSession } from "@/lib/portal-auth";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { adminNotificationRecipient, escapeHtml, sendEmail } from "@/lib/email";
import { flags } from "@/lib/flags";

async function uploadSignature(clientId: string, estimateNumber: string, signatureDataUrl: string) {
  const match = signatureDataUrl.match(/^data:(image\/\w+);base64,(.+)$/);
  if (!match) {
    throw new Error("Invalid signature data.");
  }
  const [, mimeType, base64] = match;
  const buffer = Buffer.from(base64, "base64");
  const ext = mimeType.split("/")[1] || "png";
  const path = `clients/${clientId}/signatures/${Date.now()}-estimate-${estimateNumber}.${ext}`;

  const supabase = await createClient("customer");
  const { error: uploadError } = await supabase.storage
    .from("documents")
    .upload(path, buffer, { contentType: mimeType });

  if (uploadError) {
    throw new Error(uploadError.message);
  }

  const { data: publicUrl } = supabase.storage.from("documents").getPublicUrl(path);
  return publicUrl.publicUrl;
}

export async function respondToEstimate(estimateId: string, approve: boolean, signatureDataUrl?: string) {
  const { client } = await getPortalSession();

  const estimate = await prisma.estimate.findFirst({
    where: { id: estimateId, clientId: client.id },
  });

  if (!estimate || estimate.status !== "SENT") {
    return { error: "This estimate can no longer be responded to." };
  }

  if (approve && !flags.eSignature) {
    return { error: "Estimate approval is temporarily unavailable. Please contact your project manager." };
  }

  if (approve && !signatureDataUrl) {
    return { error: "A signature is required to approve this estimate." };
  }

  let signatureUrl: string | null = null;
  if (approve && signatureDataUrl) {
    try {
      signatureUrl = await uploadSignature(client.id, estimate.number, signatureDataUrl);
    } catch (error) {
      return { error: error instanceof Error ? error.message : "Failed to save signature." };
    }
  }

  await prisma.$transaction([
    prisma.estimate.update({
      where: { id: estimateId },
      data: { status: approve ? "APPROVED" : "REJECTED" },
    }),
    ...(signatureUrl
      ? [
          prisma.document.create({
            data: {
              name: `Signed Estimate ${estimate.number}`,
              category: "contract",
              url: signatureUrl,
              clientId: client.id,
              projectId: estimate.projectId,
            },
          }),
        ]
      : []),
  ]);

  revalidatePath(`/portal/estimates/${estimateId}`);
  revalidatePath("/portal/estimates");

  const admin = adminNotificationRecipient();
  if (admin) {
    await sendEmail({
      to: admin,
      subject: `Estimate ${estimate.number} ${approve ? "approved" : "rejected"} by ${client.contactName}`,
      replyTo: client.email ?? undefined,
      html: `
        <p><strong>${escapeHtml(client.contactName)}</strong> has ${approve ? "approved" : "rejected"} estimate ${estimate.number}.</p>
        ${signatureUrl ? `<p><a href="${signatureUrl}">View signature</a></p>` : ""}
      `,
    });
  }

  return { success: true };
}
