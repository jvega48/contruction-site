import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import { devAdminEmail, isAuthConfigured } from "@/lib/auth-config";
import { prisma } from "@/lib/prisma";
import { requireAal2 } from "@/lib/mfa";

const STAFF_ROLES = [
  "ADMINISTRATOR",
  "OFFICE_MANAGER",
  "PROJECT_MANAGER",
  "ESTIMATOR",
  "FOREMAN",
  "EMPLOYEE",
];

/**
 * Staff are provisioned ahead of time by an admin (see /admin/users) with a
 * User row that has no authId yet. On first login we link that row to the
 * real Supabase auth id by email — self-signup never grants staff access,
 * and User.id (the Prisma PK used by every relation) never changes.
 */
export const getAdminSession = cache(async () => {
  const devEmail = devAdminEmail();
  if (devEmail) {
    const dbUser = await prisma.user.findUnique({ where: { email: devEmail } });
    if (!dbUser || !STAFF_ROLES.includes(dbUser.role)) {
      throw new Error(`DEV_ADMIN_EMAIL ${devEmail} is not a staff user in the database.`);
    }
    return { authUser: { id: `dev:${dbUser.id}`, email: dbUser.email }, dbUser };
  }

  if (!isAuthConfigured()) {
    redirect("/auth/not-configured");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser?.email) {
    redirect("/auth/login?redirectTo=/admin");
  }

  await requireAal2(supabase, "/admin");

  let dbUser = await prisma.user.findUnique({ where: { authId: authUser.id } });

  if (!dbUser) {
    const pending = await prisma.user.findUnique({ where: { email: authUser.email } });
    if (pending && STAFF_ROLES.includes(pending.role) && !pending.authId) {
      dbUser = await prisma.user.update({
        where: { email: authUser.email },
        data: { authId: authUser.id },
      });
    }
  }

  if (!dbUser || !STAFF_ROLES.includes(dbUser.role)) {
    redirect("/portal");
  }

  return { authUser, dbUser };
});

export function isManager(role: string) {
  return role === "ADMINISTRATOR" || role === "OFFICE_MANAGER";
}
