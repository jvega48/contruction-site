import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAuthConfigured } from "@/lib/auth-config";
import { CUSTOMER_DENIED_MESSAGE } from "@/lib/portal-auth";

/** Ends a customer-portal session that does not belong to a customer. A staff session is not touched. */
export async function GET(request: Request) {
  const { origin } = new URL(request.url);
  if (isAuthConfigured()) {
    const supabase = await createClient("customer");
    await supabase.auth.signOut({ scope: "local" });
  }
  return NextResponse.redirect(`${origin}/auth/client/login?error=${encodeURIComponent(CUSTOMER_DENIED_MESSAGE)}`);
}
