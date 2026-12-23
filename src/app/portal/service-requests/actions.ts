"use server";

import { revalidatePath } from "next/cache";
import { getPortalSession } from "@/lib/portal-auth";
import { prisma } from "@/lib/prisma";
import { adminNotificationRecipient, escapeHtml, sendEmail } from "@/lib/email";

export async function submitServiceRequest(formData: FormData) {
  const { client } = await getPortalSession();

  const type = formData.get("type") as string;
  const projectId = formData.get("projectId") as string;
  const subject = (formData.get("subject") as string)?.trim();
  const description = (formData.get("description") as string)?.trim();

  if (!subject || !description) {
    return { error: "Please fill in a subject and description." };
  }

  // The project must be the customer's own.
  if (projectId && !(await prisma.project.findFirst({ where: { id: projectId, clientId: client.id }, select: { id: true } }))) {
    return { error: "Choose one of your own projects." };
  }

  const requestType = type === "WARRANTY" ? "WARRANTY" : "SERVICE";

  await prisma.serviceRequest.create({
    data: {
      clientId: client.id,
      projectId: projectId || null,
      type: requestType,
      subject,
      description,
    },
  });

  revalidatePath("/portal/service-requests");

  const admin = adminNotificationRecipient();
  if (admin) {
    await sendEmail({
      to: admin,
      subject: `New ${requestType === "WARRANTY" ? "warranty" : "service"} request: ${subject}`,
      replyTo: client.email ?? undefined,
      html: `
        <p><strong>Client:</strong> ${escapeHtml(client.contactName)}</p>
        <p><strong>Subject:</strong> ${escapeHtml(subject)}</p>
        <p><strong>Description:</strong></p>
        <p>${escapeHtml(description).replace(/\n/g, "<br />")}</p>
      `,
    });
  }

  return { success: true };
}
