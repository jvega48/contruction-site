import { cache } from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const getEmployeeSession = cache(async () => {
  const { authUser, dbUser } = await getAdminSession();

  const employee = await prisma.employee.findUnique({ where: { userId: dbUser.id } });

  if (!employee) {
    redirect("/admin");
  }

  return { authUser, dbUser, employee };
});
