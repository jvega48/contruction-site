import { cache } from "react";
import type { User as AuthUser } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import { isAuthConfigured } from "@/lib/auth-config";
import { prisma } from "@/lib/prisma";
import { requireAal2 } from "@/lib/mfa";

export const CUSTOMER_DENIED_MESSAGE = "That email and password do not match a customer account.";

/**
 * The customer record behind a sign-in, or null. Customers do not register
 * themselves: the company creates a CLIENT user, which is linked to the
 * sign-in with the same confirmed email the first time it is used. Staff
 * accounts are never customers.
 */
export async function findCustomerUser(authUser: Pick<AuthUser, "id" | "email" | "email_confirmed_at">) {
  if (!authUser.email || !authUser.email_confirmed_at) return null;
  const linked = await prisma.user.findUnique({ where: { authId: authUser.id } });
  if (linked) return linked.role === "CLIENT" && linked.isActive ? linked : null;
  const existing = await prisma.user.findUnique({ where: { email: authUser.email } });
  if (!existing || existing.role !== "CLIENT" || !existing.isActive || existing.authId) return null;
  return prisma.user.update({ where: { id: existing.id }, data: { authId: authUser.id } });
}

export const getPortalSession = cache(async () => {
  if (!isAuthConfigured()) {
    redirect("/auth/not-configured");
  }

  const supabase = await createSupabaseServerClient("customer");
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser?.email) {
    redirect("/auth/client/login?redirectTo=/portal");
  }

  await requireAal2(supabase, "/portal");

  const fullName =
    (authUser.user_metadata?.full_name as string | undefined) ?? authUser.email;

  const dbUser = await findCustomerUser(authUser);
  if (!dbUser) redirect("/auth/client/denied");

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
