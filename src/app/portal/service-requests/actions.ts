"use server";

import { revalidatePath } from "next/cache";
import { getPortalSession } from "@/lib/portal-auth";
import { prisma } from "@/lib/prisma";

export async function submitServiceRequest(formData: FormData) {
  const { client } = await getPortalSession();

  const type = formData.get("type") as string;
  const projectId = formData.get("projectId") as string;
  const subject = (formData.get("subject") as string)?.trim();
  const description = (formData.get("description") as string)?.trim();

  if (!subject || !description) {
    return { error: "Please fill in a subject and description." };
  }

  await prisma.serviceRequest.create({
    data: {
      clientId: client.id,
      projectId: projectId || null,
      type: type === "WARRANTY" ? "WARRANTY" : "SERVICE",
      subject,
      description,
    },
  });

  revalidatePath("/portal/service-requests");
  return { success: true };
}
