import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

export const getPortalSession = cache(async () => {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser || !authUser.email) {
    redirect("/auth/login?redirectTo=/portal");
  }

  const fullName =
    (authUser.user_metadata?.full_name as string | undefined) ?? authUser.email;

  const dbUser = await prisma.user.upsert({
    where: { id: authUser.id },
    update: {},
    create: {
      id: authUser.id,
      email: authUser.email,
      fullName,
      role: "CLIENT",
    },
  });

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
