import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAuthConfigured } from "@/lib/auth-config";
import { ACCESS_DENIED_MESSAGE } from "@/lib/staff-access";

/** Ends the session of an account that is not allowed in, then explains why. */
export async function GET(request: Request) {
  const { origin } = new URL(request.url);
  if (isAuthConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  return NextResponse.redirect(`${origin}/auth/login?error=${encodeURIComponent(ACCESS_DENIED_MESSAGE)}`);
}
