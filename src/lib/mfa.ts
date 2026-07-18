import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function requireAal2(
  supabase: SupabaseClient,
  redirectTo: string
) {
  const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

  if (!error && data.nextLevel === "aal2" && data.currentLevel !== "aal2") {
    redirect(`/auth/mfa-challenge?redirectTo=${encodeURIComponent(redirectTo)}`);
  }
}
