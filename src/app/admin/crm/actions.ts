"use server";

import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { generateText } from "@/lib/anthropic";
import { flags } from "@/lib/flags";
import type { LeadStage } from "@/generated/prisma/enums";

export async function createClient(formData: FormData) {
  await getAdminSession();

  const contactName = (formData.get("contactName") as string)?.trim();
  const email = (formData.get("email") as string)?.trim();

  if (!contactName || !email) {
    return { error: "Contact name and email are required." };
  }

  await prisma.client.create({
    data: {
      contactName,
      email,
      companyName: (formData.get("companyName") as string) || null,
      phone: (formData.get("phone") as string) || null,
      address: (formData.get("address") as string) || null,
      source: (formData.get("source") as string) || null,
    },
  });

  revalidatePath("/admin/crm");
  return { success: true };
}

export async function updateClientStage(clientId: string, stage: LeadStage) {
  await getAdminSession();

  await prisma.client.update({
    where: { id: clientId },
    data: { stage },
  });

  revalidatePath("/admin/crm");
  revalidatePath(`/admin/crm/${clientId}`);
  return { success: true };
}

export async function addCrmActivity(formData: FormData) {
  const { dbUser } = await getAdminSession();

  const clientId = formData.get("clientId") as string;
  const type = formData.get("type") as string;
  const notes = (formData.get("notes") as string)?.trim();

  if (!clientId || !notes) {
    return { error: "Notes are required." };
  }

  await prisma.crmActivity.create({
    data: { clientId, userId: dbUser.id, type, notes },
  });

  revalidatePath(`/admin/crm/${clientId}`);
  return { success: true };
}

export async function draftFollowUpEmail(clientId: string) {
  await getAdminSession();

  if (!flags.aiFeatures) {
    return { error: "AI features are currently disabled." };
  }

  const client = await prisma.client.findUnique({
    where: { id: clientId },
    include: {
      crmActivities: { orderBy: { occurredAt: "desc" }, take: 5 },
      projects: true,
      estimates: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  if (!client) {
    return { error: "Client not found." };
  }

  const prompt = `Draft a brief, professional follow-up email to a construction client. Return only the email body text, no subject line.

Client: ${client.contactName}${client.companyName ? ` (${client.companyName})` : ""}
Pipeline stage: ${client.stage}
Recent activity: ${client.crmActivities.map((a) => `${a.type}: ${a.notes}`).join(" | ") || "none logged"}
Active projects: ${client.projects.map((p) => p.name).join(", ") || "none"}
Latest estimate: ${client.estimates[0] ? `${client.estimates[0].number} ($${Number(client.estimates[0].total).toLocaleString()}, ${client.estimates[0].status})` : "none"}

Keep it warm, concise (under 120 words), and end with a clear next step.`;

  try {
    const email = await generateText(
      prompt,
      "You are a construction company account manager writing follow-up emails to clients and leads."
    );
    return { success: true, email };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Failed to draft email." };
  }
}
