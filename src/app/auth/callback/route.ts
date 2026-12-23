import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { portalOf, safeRedirectPath } from "@/lib/site";
import { ACCESS_DENIED_MESSAGE, checkStaffAccess } from "@/lib/staff-access";
import { CUSTOMER_DENIED_MESSAGE, findCustomerUser } from "@/lib/portal-auth";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const redirectTo = safeRedirectPath(searchParams.get("redirectTo"), "/admin");
  const portal = portalOf(redirectTo);
  const login = `${origin}${portal === "customer" ? "/auth/client/login" : "/auth/login"}`;

  if (code) {
    const supabase = await createClient(portal);
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      // Only customers keep a customer session, and only approved staff a staff session.
      const allowed = user && (portal === "customer" ? Boolean(await findCustomerUser(user)) : checkStaffAccess(user).ok);
      if (!allowed) {
        await supabase.auth.signOut({ scope: "local" });
        const message = portal === "customer" ? CUSTOMER_DENIED_MESSAGE : ACCESS_DENIED_MESSAGE;
        return NextResponse.redirect(`${login}?error=${encodeURIComponent(message)}`);
      }
      return NextResponse.redirect(`${origin}${redirectTo}`);
    }
  }

  return NextResponse.redirect(`${login}?error=Could not authenticate`);
}
