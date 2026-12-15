import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeRedirectPath } from "@/lib/site";
import { ACCESS_DENIED_MESSAGE, checkStaffAccess } from "@/lib/staff-access";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const redirectTo = safeRedirectPath(searchParams.get("redirectTo"), "/admin");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      // Only approved, verified Google accounts keep a session.
      if (!user || !checkStaffAccess(user).ok) {
        await supabase.auth.signOut();
        return NextResponse.redirect(`${origin}/auth/login?error=${encodeURIComponent(ACCESS_DENIED_MESSAGE)}`);
      }
      return NextResponse.redirect(`${origin}${redirectTo}`);
    }
  }

  return NextResponse.redirect(`${origin}/auth/login?error=Could not authenticate`);
}
