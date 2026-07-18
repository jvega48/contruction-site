"use server";

import { revalidatePath } from "next/cache";
import { getEmployeeSession } from "@/lib/employee-auth";
import { prisma } from "@/lib/prisma";

export async function clockIn(formData: FormData) {
  const { employee, dbUser } = await getEmployeeSession();

  const open = await prisma.timeEntry.findFirst({
    where: { employeeId: employee.id, clockOut: null },
  });
  if (open) {
    return { error: "You're already clocked in." };
  }

  const lat = formData.get("lat");
  const lng = formData.get("lng");

  await prisma.timeEntry.create({
    data: {
      employeeId: employee.id,
      userId: dbUser.id,
      clockIn: new Date(),
      gpsInLat: lat ? Number(lat) : null,
      gpsInLng: lng ? Number(lng) : null,
    },
  });

  revalidatePath("/employee");
  return { success: true };
}

export async function clockOut(formData: FormData) {
  const { employee } = await getEmployeeSession();

  const open = await prisma.timeEntry.findFirst({
    where: { employeeId: employee.id, clockOut: null },
    orderBy: { clockIn: "desc" },
  });
  if (!open) {
    return { error: "You're not clocked in." };
  }

  const lat = formData.get("lat");
  const lng = formData.get("lng");

  await prisma.timeEntry.update({
    where: { id: open.id },
    data: {
      clockOut: new Date(),
      gpsOutLat: lat ? Number(lat) : null,
      gpsOutLng: lng ? Number(lng) : null,
    },
  });

  revalidatePath("/employee");
  return { success: true };
}

export async function submitDailyReport(formData: FormData) {
  const { dbUser } = await getEmployeeSession();

  const projectId = formData.get("projectId") as string;
  const notes = (formData.get("notes") as string)?.trim();

  if (!projectId || !notes) {
    return { error: "Select a project and enter notes." };
  }

  await prisma.dailyLog.create({
    data: {
      projectId,
      authorId: dbUser.id,
      weather: (formData.get("weather") as string) || null,
      notes,
    },
  });

  revalidatePath("/employee/reports");
  return { success: true };
}

export async function submitSafetyChecklist(formData: FormData) {
  const { employee } = await getEmployeeSession();

  const projectId = formData.get("projectId") as string;
  if (!projectId) {
    return { error: "Select a project." };
  }

  const items = [
    "hardHatWorn",
    "eyeProtectionWorn",
    "siteHazardsClear",
    "toolsInspected",
    "firstAidAccessible",
  ].map((key) => ({ label: key, checked: formData.get(key) === "on" }));

  await prisma.safetyChecklist.create({
    data: {
      projectId,
      employeeId: employee.id,
      items,
      notes: (formData.get("notes") as string) || null,
    },
  });

  revalidatePath("/employee/safety");
  return { success: true };
}

export async function requestTimeOff(formData: FormData) {
  const { employee } = await getEmployeeSession();

  const startDate = formData.get("startDate") as string;
  const endDate = formData.get("endDate") as string;

  if (!startDate || !endDate) {
    return { error: "Start and end dates are required." };
  }

  await prisma.timeOffRequest.create({
    data: {
      employeeId: employee.id,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      reason: (formData.get("reason") as string) || null,
    },
  });

  revalidatePath("/employee/time-off");
  return { success: true };
}

export async function markNotificationRead(notificationId: string) {
  await getEmployeeSession();
  await prisma.notification.update({ where: { id: notificationId }, data: { read: true } });
  revalidatePath("/employee/announcements");
  return { success: true };
}
