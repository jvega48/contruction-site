import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { portalOf, safeRedirectPath } from "@/lib/site";

/**
 * Verifies a Supabase email link that carries a token hash, e.g.
 *   https://jlrrconstruction.com/auth/confirm?token_hash=...&type=invite&next=/auth/update-password
 *
 * Used by the Supabase email templates (Invite user, Reset password, Confirm
 * signup) once they are switched to the {{ .TokenHash }} form — see
 * docs/CUSTOM-DOMAIN.md. Unlike the code-exchange callback, this works when
 * the link is opened on a different device or browser, and it is the only
 * flow that works for admin-sent staff invites.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeRedirectPath(searchParams.get("next"));

  const portal = portalOf(next);

  if (tokenHash && type) {
    const supabase = await createClient(portal);
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(
    `${origin}${portal === "customer" ? "/auth/client/login" : "/auth/login"}?error=${encodeURIComponent("This link is invalid or has expired")}`
  );
}
