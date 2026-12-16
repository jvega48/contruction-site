import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import { devAdminEmail, isAuthConfigured } from "@/lib/auth-config";
import { prisma } from "@/lib/prisma";
import { requireAal2 } from "@/lib/mfa";
import { checkStaffAccess, mustChangePassword } from "@/lib/staff-access";

const STAFF_ROLES = [
  "ADMINISTRATOR",
  "OFFICE_MANAGER",
  "PROJECT_MANAGER",
  "ESTIMATOR",
  "FOREMAN",
  "EMPLOYEE",
];

/**
 * Staff access is decided on the server by STAFF_ACCESS (see staff-access.ts):
 * an approved, verified account (Google, or a provisioned email + password) gets a User row with the listed role,
 * linked to its Supabase auth id. Everyone else is signed out. User.id (the
 * Prisma key used by every relation) never changes.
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

  // Server-side allowlist: only approved, verified Google accounts (STAFF_ACCESS).
  const access = checkStaffAccess(authUser);
  if (!access.ok) {
    redirect("/auth/denied");
  }

  // An administrator-issued temporary password must be replaced before any
  // staff page, action or file route can be used. The flag lives in
  // app_metadata (server-only) and is cleared only by updateOwnPassword.
  if (mustChangePassword(authUser)) {
    redirect("/auth/update-password?first=1");
  }

  const fullName = (authUser.user_metadata?.full_name as string | undefined) ?? access.email;
  const existing =
    (await prisma.user.findUnique({ where: { authId: authUser.id } })) ??
    (await prisma.user.findFirst({ where: { email: { equals: access.email, mode: "insensitive" } } }));

  // The approved list is the source of truth for the role.
  const dbUser = existing
    ? existing.authId === authUser.id && existing.role === access.role && existing.isActive
      ? existing
      : await prisma.user.update({
          where: { id: existing.id },
          data: { authId: authUser.id, role: access.role, isActive: true },
        })
    : await prisma.user.create({
        data: { authId: authUser.id, email: access.email, fullName, role: access.role },
      });

  return { authUser, dbUser };
});

export function isManager(role: string) {
  return role === "ADMINISTRATOR" || role === "OFFICE_MANAGER";
}
