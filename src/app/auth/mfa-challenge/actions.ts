"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { portalOf, safeRedirectPath } from "@/lib/site";

export async function verifyMfaChallenge(formData: FormData) {
  const factorId = formData.get("factorId") as string;
  const code = (formData.get("code") as string)?.trim();
  const redirectTo = safeRedirectPath(formData.get("redirectTo") as string | null);

  if (!factorId || !code) {
    return { error: "Enter the 6-digit code from your authenticator app." };
  }

  const supabase = await createClient(portalOf(redirectTo));

  const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({ factorId });
  if (challengeError) {
    return { error: challengeError.message };
  }

  const { error: verifyError } = await supabase.auth.mfa.verify({
    factorId,
    challengeId: challenge.id,
    code,
  });

  if (verifyError) {
    return { error: verifyError.message };
  }

  redirect(redirectTo);
}
