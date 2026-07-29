"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { generateText } from "@/lib/anthropic";
import { flags } from "@/lib/flags";
import type { ProjectStatus, TaskStatus } from "@/generated/prisma/enums";

export async function createProject(formData: FormData) {
  await getAdminSession();

  const name = (formData.get("name") as string)?.trim();
  const clientId = formData.get("clientId") as string;
  const budget = Number(formData.get("budget"));

  if (!name || !clientId || Number.isNaN(budget)) {
    return { error: "Name, client, and budget are required." };
  }

  const managerId = (formData.get("managerId") as string) || null;
  const startDate = formData.get("startDate") as string;
  const endDate = formData.get("endDate") as string;

  const project = await prisma.project.create({
    data: {
      name,
      clientId,
      managerId,
      budget,
      description: (formData.get("description") as string) || null,
      address: (formData.get("address") as string) || null,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
    },
  });

  revalidatePath("/admin/projects");
  redirect(`/admin/projects/${project.id}`);
}

export async function updateProjectStatus(projectId: string, status: ProjectStatus) {
  await getAdminSession();
  await prisma.project.update({ where: { id: projectId }, data: { status } });
  revalidatePath("/admin/projects");
  revalidatePath(`/admin/projects/${projectId}`);
  return { success: true };
}

export async function createTask(formData: FormData) {
  await getAdminSession();

  const projectId = formData.get("projectId") as string;
  const title = (formData.get("title") as string)?.trim();

  if (!title) {
    return { error: "Task title is required." };
  }

  await prisma.task.create({
    data: {
      projectId,
      title,
      assigneeId: (formData.get("assigneeId") as string) || null,
      dueDate: formData.get("dueDate") ? new Date(formData.get("dueDate") as string) : null,
    },
  });

  revalidatePath(`/admin/projects/${projectId}`);
  return { success: true };
}

export async function updateTaskStatus(taskId: string, projectId: string, status: TaskStatus) {
  await getAdminSession();
  await prisma.task.update({ where: { id: taskId }, data: { status } });
  revalidatePath(`/admin/projects/${projectId}`);
  return { success: true };
}

export async function createDailyLog(formData: FormData) {
  const { dbUser } = await getAdminSession();

  const projectId = formData.get("projectId") as string;
  const notes = (formData.get("notes") as string)?.trim();

  if (!notes) {
    return { error: "Log notes are required." };
  }

  await prisma.dailyLog.create({
    data: {
      projectId,
      authorId: dbUser.id,
      weather: (formData.get("weather") as string) || null,
      notes,
    },
  });

  revalidatePath(`/admin/projects/${projectId}`);
  return { success: true };
}

export async function createChangeOrder(formData: FormData) {
  await getAdminSession();

  const projectId = formData.get("projectId") as string;
  const description = (formData.get("description") as string)?.trim();
  const amount = Number(formData.get("amount"));

  if (!description || Number.isNaN(amount)) {
    return { error: "Description and amount are required." };
  }

  await prisma.changeOrder.create({ data: { projectId, description, amount } });
  revalidatePath(`/admin/projects/${projectId}`);
  return { success: true };
}

export async function toggleChangeOrderApproval(changeOrderId: string, projectId: string, approved: boolean) {
  await getAdminSession();
  await prisma.changeOrder.update({ where: { id: changeOrderId }, data: { approved } });
  revalidatePath(`/admin/projects/${projectId}`);
  return { success: true };
}

export async function generateProjectSummary(projectId: string) {
  await getAdminSession();

  if (!flags.aiFeatures) {
    return { error: "AI features are currently disabled." };
  }

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      client: true,
      tasks: true,
      dailyLogs: { orderBy: { logDate: "desc" }, take: 10 },
      changeOrders: true,
    },
  });

  if (!project) {
    return { error: "Project not found." };
  }

  const prompt = `Write a concise, client-friendly project status summary (3-5 sentences) for a construction project management dashboard.

Project: ${project.name}
Client: ${project.client.contactName}
Status: ${project.status}
Budget: $${Number(project.budget).toLocaleString()} | Spent: $${Number(project.spent).toLocaleString()}
Tasks: ${project.tasks.map((t) => `${t.title} (${t.status})`).join("; ") || "none logged"}
Recent daily logs: ${project.dailyLogs.map((l) => l.notes).join(" | ") || "none logged"}
Change orders: ${project.changeOrders.map((c) => `${c.description} ($${Number(c.amount)}, ${c.approved ? "approved" : "pending"})`).join("; ") || "none"}

Write the summary in plain prose, no headers or bullet points.`;

  try {
    const summary = await generateText(
      prompt,
      "You are a construction project manager writing brief, professional status updates for clients."
    );
    return { success: true, summary };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Failed to generate summary." };
  }
}
