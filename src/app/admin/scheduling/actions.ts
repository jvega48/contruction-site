"use server";

import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function createScheduleEntry(formData: FormData) {
  await getAdminSession();

  const projectId = formData.get("projectId") as string;
  const employeeId = (formData.get("employeeId") as string) || null;
  const equipmentId = (formData.get("equipmentId") as string) || null;
  const startsAt = new Date(formData.get("startsAt") as string);
  const endsAt = new Date(formData.get("endsAt") as string);

  if (!projectId || Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
    return { error: "Project, start, and end time are required." };
  }
  if (endsAt <= startsAt) {
    return { error: "End time must be after start time." };
  }

  const overlapWhere = {
    startsAt: { lt: endsAt },
    endsAt: { gt: startsAt },
  };

  if (employeeId) {
    const conflict = await prisma.schedule.findFirst({ where: { employeeId, ...overlapWhere } });
    if (conflict) {
      return { error: "This employee is already scheduled during that time." };
    }
  }
  if (equipmentId) {
    const conflict = await prisma.schedule.findFirst({ where: { equipmentId, ...overlapWhere } });
    if (conflict) {
      return { error: "This equipment is already booked during that time." };
    }
  }

  await prisma.schedule.create({
    data: {
      projectId,
      employeeId,
      equipmentId,
      startsAt,
      endsAt,
      notes: (formData.get("notes") as string) || null,
    },
  });

  revalidatePath("/admin/scheduling");
  return { success: true };
}
