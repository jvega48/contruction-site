import { createClient } from "@/lib/supabase/server";
import { isAuthConfigured } from "@/lib/auth-config";
import { prisma } from "@/lib/prisma";
import { checkStaffAccess, mustChangePassword } from "@/lib/staff-access";

const STAFF_ROLES = [
  "ADMINISTRATOR",
  "OFFICE_MANAGER",
  "PROJECT_MANAGER",
  "ESTIMATOR",
  "FOREMAN",
  "EMPLOYEE",
];

export async function requireApiSession() {
  if (!isAuthConfigured()) return null;

  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) return null;

  if (!checkStaffAccess(authUser).ok) return null;
  // Temporary password not yet replaced: no API access either.
  if (mustChangePassword(authUser)) return null;

  const dbUser = await prisma.user.findUnique({ where: { authId: authUser.id } });
  if (!dbUser || !dbUser.isActive || !STAFF_ROLES.includes(dbUser.role)) return null;

  return dbUser;
}
