"use server";

import { revalidatePath } from "next/cache";
import { getPortalSession } from "@/lib/portal-auth";
import { prisma } from "@/lib/prisma";

export async function sendMessage(formData: FormData) {
  const { client, dbUser } = await getPortalSession();
  const body = (formData.get("body") as string)?.trim();

  if (!body) {
    return { error: "Message cannot be empty" };
  }

  await prisma.message.create({
    data: {
      senderId: dbUser.id,
      clientId: client.id,
      body,
    },
  });

  revalidatePath("/portal/messages");
  return { success: true };
}
