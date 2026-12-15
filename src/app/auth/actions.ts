"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { absoluteUrl, safeRedirectPath } from "@/lib/site";

/** Accounts are not self-created: staff sign in with an approved Google account. */
export async function signup() {
  redirect("/auth/login?message=" + encodeURIComponent("Staff sign in with their approved Google account."));
}

export async function requestPasswordReset(formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase.auth.resetPasswordForEmail(
    formData.get("email") as string,
    {
      // The callback exchanges the recovery code for a session first;
      // without that, /auth/update-password has no session to update.
      redirectTo: absoluteUrl("/auth/callback?redirectTo=/auth/update-password"),
    }
  );

  if (error) {
    redirect(`/auth/reset-password?error=${encodeURIComponent(error.message)}`);
  }

  redirect("/auth/reset-password?message=Check your email for a reset link");
}

export async function loginWithGoogle(redirectTo?: string) {
  const supabase = await createClient();
  const next = safeRedirectPath(redirectTo, "/admin");

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: absoluteUrl(`/auth/callback?redirectTo=${encodeURIComponent(next)}`),
      // Minimum scopes: identity only.
      scopes: "openid email profile",
      queryParams: { prompt: "select_account" },
    },
  });

  if (error || !data.url) {
    redirect(`/auth/login?error=${encodeURIComponent(error?.message ?? "OAuth error")}`);
  }

  redirect(data.url);
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
