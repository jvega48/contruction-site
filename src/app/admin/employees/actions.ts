"use server";

import { revalidatePath } from "next/cache";
import { getAdminSession, isManager } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Role } from "@/generated/prisma/enums";

const INVITABLE_ROLES: Role[] = [
  "OFFICE_MANAGER",
  "PROJECT_MANAGER",
  "ESTIMATOR",
  "FOREMAN",
  "EMPLOYEE",
];

export async function inviteStaffMember(formData: FormData) {
  const { dbUser } = await getAdminSession();
  if (!isManager(dbUser.role)) {
    return { error: "Only administrators and office managers can invite staff." };
  }

  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const fullName = (formData.get("fullName") as string)?.trim();
  const role = formData.get("role") as Role;

  if (!email || !fullName || !INVITABLE_ROLES.includes(role)) {
    return { error: "Name, email, and a valid role are required." };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "A user with this email already exists." };
  }

  await prisma.user.create({ data: { email, fullName, role } });

  if (supabaseAdmin) {
    const { error } = await supabaseAdmin.auth.admin.inviteUserByEmail(email);
    if (error) {
      return { error: `User created, but the invite email failed to send: ${error.message}` };
    }
  }

  revalidatePath("/admin/employees");
  return {
    success: true,
    message: supabaseAdmin
      ? "Invite sent. They'll be linked to this staff record on first login."
      : "Staff record created. Configure SUPABASE_SERVICE_ROLE_KEY to send invite emails automatically — for now, invite them manually from the Supabase dashboard using this email.",
  };
}

export async function createEmployeeRecord(formData: FormData) {
  const { dbUser } = await getAdminSession();
  if (!isManager(dbUser.role)) {
    return { error: "Only administrators and office managers can manage employee records." };
  }

  const userId = formData.get("userId") as string;
  const hourlyRate = Number(formData.get("hourlyRate") || 0);

  if (!userId) {
    return { error: "Select a staff member." };
  }

  await prisma.employee.create({
    data: {
      userId,
      title: (formData.get("title") as string) || null,
      hourlyRate: hourlyRate || null,
      hireDate: formData.get("hireDate") ? new Date(formData.get("hireDate") as string) : null,
    },
  });

  revalidatePath("/admin/employees");
  return { success: true };
}

export async function updateUserRole(userId: string, role: Role) {
  const { dbUser } = await getAdminSession();
  if (!isManager(dbUser.role)) {
    return { error: "Only administrators and office managers can change roles." };
  }

  await prisma.user.update({ where: { id: userId }, data: { role } });
  revalidatePath("/admin/employees");
  return { success: true };
}
