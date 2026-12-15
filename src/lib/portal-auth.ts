import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import { isAuthConfigured } from "@/lib/auth-config";
import { prisma } from "@/lib/prisma";
import { requireAal2 } from "@/lib/mfa";
import { checkStaffAccess } from "@/lib/staff-access";

export const getPortalSession = cache(async () => {
  if (!isAuthConfigured()) {
    redirect("/auth/not-configured");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser?.email) {
    redirect("/auth/login?redirectTo=/portal");
  }

  await requireAal2(supabase, "/portal");

  const fullName =
    (authUser.user_metadata?.full_name as string | undefined) ?? authUser.email;

  let dbUser = await prisma.user.findUnique({ where: { authId: authUser.id } });

  // No self-registration: only client accounts created by the company can use the portal.
  if (!dbUser) {
    const existing = await prisma.user.findUnique({ where: { email: authUser.email } });
    if (!existing || existing.role !== "CLIENT" || existing.authId) {
      if (checkStaffAccess(authUser).ok) redirect("/admin");
      redirect("/auth/denied");
    }
    dbUser = await prisma.user.update({ where: { id: existing.id }, data: { authId: authUser.id } });
  }

  if (dbUser.role !== "CLIENT") {
    redirect("/admin");
  }

  const client = await prisma.client.upsert({
    where: { userId: dbUser.id },
    update: {},
    create: {
      userId: dbUser.id,
      contactName: fullName,
      email: dbUser.email,
    },
  });

  return { authUser, dbUser, client };
});
