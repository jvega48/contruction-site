"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { Portal } from "@/lib/site";

export async function enrollMfa(portal: Portal) {
  const supabase = await createClient(portal);

  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp" });
  if (error) {
    return { error: error.message };
  }

  return {
    success: true,
    factorId: data.id,
    qrCode: data.totp.qr_code,
    secret: data.totp.secret,
  };
}

export async function verifyMfaEnrollment(portal: Portal, formData: FormData) {
  const factorId = formData.get("factorId") as string;
  const code = (formData.get("code") as string)?.trim();

  if (!factorId || !code) {
    return { error: "Enter the 6-digit code from your authenticator app." };
  }

  const supabase = await createClient(portal);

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

  revalidatePath("/portal/account");
  revalidatePath("/admin/account");
  return { success: true };
}

export async function unenrollMfa(portal: Portal, factorId: string) {
  const supabase = await createClient(portal);
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) {
    return { error: error.message };
  }
  revalidatePath("/portal/account");
  revalidatePath("/admin/account");
  return { success: true };
}
