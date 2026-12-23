"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { absoluteUrl, staffPath } from "@/lib/site";
import { ACCESS_DENIED_MESSAGE, checkStaffAccess, mustChangePassword } from "@/lib/staff-access";
import { passwordProblem } from "@/lib/password-policy";
import { flags } from "@/lib/flags";

/** Accounts are not self-created: an administrator provisions staff accounts. */
export async function signup() {
  redirect("/auth/login?message=" + encodeURIComponent("Staff accounts are created by JLRR Construction. Sign in with the account you were given."));
}

const BAD_LOGIN = "That email and password do not match an approved staff account.";

/**
 * Email + password sign-in. Only provisioned staff accounts on STAFF_ACCESS
 * keep a session (checked here and again on every staff request); anyone
 * else is signed straight back out. Error messages don't reveal which part
 * was wrong.
 */
export async function loginWithPassword(redirectTo: string | undefined, formData: FormData) {
  const next = staffPath(redirectTo);
  const back = (error: string): never =>
    redirect(`/auth/login?error=${encodeURIComponent(error)}&redirectTo=${encodeURIComponent(next)}`);

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password || email.length > 254 || password.length > 256) back(BAD_LOGIN);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    back(error?.status === 429 ? "Too many attempts. Wait a few minutes and try again." : BAD_LOGIN);
    return;
  }
  if (!checkStaffAccess(data.user).ok) {
    // This browser only: a customer who tried the wrong page stays signed in elsewhere.
    await supabase.auth.signOut({ scope: "local" });
    back(ACCESS_DENIED_MESSAGE);
  }
  if (mustChangePassword(data.user)) redirect("/auth/update-password?first=1");
  redirect(next);
}

/**
 * Sets the signed-in person's own password (first sign-in, or after a reset
 * link). Validated here on the server. The first-login flag is cleared only
 * after Supabase has accepted the new password, and only by the server.
 */
export async function updateOwnPassword(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/auth/login?error=" + encodeURIComponent("Your session has expired. Sign in again or request a new reset link."));
  }

  const first = mustChangePassword(user) ? "first=1&" : "";
  const problem = passwordProblem(String(formData.get("password") ?? ""), String(formData.get("confirm") ?? ""), user.email);
  if (problem) redirect(`/auth/update-password?${first}error=${encodeURIComponent(problem)}`);

  const { error } = await supabase.auth.updateUser({ password: String(formData.get("password")) });
  if (error) {
    const message = error.code === "same_password" ? "Choose a password different from the current one." : "The password could not be changed. Try again.";
    redirect(`/auth/update-password?${first}error=${encodeURIComponent(message)}`);
  }

  if (mustChangePassword(user)) {
    const cleared = supabaseAdmin
      ? await supabaseAdmin.auth.admin.updateUserById(user.id, {
          app_metadata: { ...user.app_metadata, must_change_password: false },
        })
      : { error: new Error("SUPABASE_SERVICE_ROLE_KEY is not configured") };
    if (cleared.error) {
      console.error("[auth] could not clear must_change_password", cleared.error.message);
      redirect(`/auth/update-password?${first}error=${encodeURIComponent("Your new password was saved, but access could not be unlocked. Contact the administrator.")}`);
    }
  }

  if (checkStaffAccess(user).ok) redirect("/admin");
  // Not staff: a customer whose reset link opened the staff page.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/auth/client/login?message=" + encodeURIComponent("Password updated. Please sign in."));
}

/**
 * Emails a one-time reset link. The answer is the same whether or not the
 * address has an account, so this page can't be used to find staff emails.
 */
export async function requestPasswordReset(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    redirect(`/auth/reset-password?error=${encodeURIComponent("Enter a valid email address.")}`);
  }
  const supabase = await createClient();

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    // The callback exchanges the recovery code for a session first;
    // without that, /auth/update-password has no session to update.
    redirectTo: absoluteUrl("/auth/callback?redirectTo=/auth/update-password"),
  });

  if (error) {
    // Logged for staff, never shown: a different answer (e.g. "too many
    // requests", which only happens for real accounts) would reveal who has one.
    console.error("[auth] password reset request failed", error.status, error.code);
  }

  redirect(
    "/auth/reset-password?message=" +
      encodeURIComponent("If that address belongs to a staff account, a reset link is on its way. It expires soon, so use it right away."),
  );
}

export async function loginWithGoogle(redirectTo?: string) {
  const next = staffPath(redirectTo);
  // Google sign-in is a later release; refuse even if someone posts to this action directly.
  if (!flags.googleSignIn) {
    redirect(`/auth/login?error=${encodeURIComponent("Sign in with your email and password.")}&redirectTo=${encodeURIComponent(next)}`);
  }
  const supabase = await createClient();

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
