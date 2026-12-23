"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { absoluteUrl, customerPath } from "@/lib/site";
import { CUSTOMER_DENIED_MESSAGE, findCustomerUser } from "@/lib/portal-auth";
import { passwordProblem } from "@/lib/password-policy";

/** Customer sign-in. Anyone who is not a customer, staff included, gets the same answer as a wrong password. */
export async function customerLogin(redirectTo: string | undefined, formData: FormData) {
  const next = customerPath(redirectTo);
  const back = (error: string): never =>
    redirect(`/auth/client/login?error=${encodeURIComponent(error)}&redirectTo=${encodeURIComponent(next)}`);

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password || email.length > 254 || password.length > 256) back(CUSTOMER_DENIED_MESSAGE);

  const supabase = await createClient("customer");
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    back(error?.status === 429 ? "Too many attempts. Wait a few minutes and try again." : CUSTOMER_DENIED_MESSAGE);
    return;
  }
  if (!(await findCustomerUser(data.user))) {
    // "local": a staff member who tried this page must not be signed out of the console.
    await supabase.auth.signOut({ scope: "local" });
    back(CUSTOMER_DENIED_MESSAGE);
  }
  redirect(next);
}

/** The answer is the same whether or not the address has an account. */
export async function requestCustomerPasswordReset(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    redirect(`/auth/client/reset-password?error=${encodeURIComponent("Enter a valid email address.")}`);
  }
  const supabase = await createClient("customer");
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: absoluteUrl("/auth/callback?redirectTo=/auth/client/update-password"),
  });
  if (error) console.error("[auth] customer password reset request failed", error.status, error.code);

  redirect(
    "/auth/client/reset-password?message=" +
      encodeURIComponent("If that address belongs to a customer account, a reset link is on its way. It expires soon, so use it right away."),
  );
}

export async function updateCustomerPassword(formData: FormData) {
  const supabase = await createClient("customer");
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/auth/client/login?error=" + encodeURIComponent("Your session has expired. Sign in again or request a new reset link."));
  }
  const back = (error: string): never => redirect(`/auth/client/update-password?error=${encodeURIComponent(error)}`);
  if (!(await findCustomerUser(user))) redirect("/auth/client/denied");

  const problem = passwordProblem(String(formData.get("password") ?? ""), String(formData.get("confirm") ?? ""), user.email);
  if (problem) back(problem);

  const { error } = await supabase.auth.updateUser({ password: String(formData.get("password")) });
  if (error) {
    back(error.code === "same_password" ? "Choose a password different from the current one." : "The password could not be changed. Try again.");
  }
  redirect("/portal");
}

export async function customerLogout() {
  const supabase = await createClient("customer");
  await supabase.auth.signOut({ scope: "local" });
  redirect("/auth/client/login?message=" + encodeURIComponent("You are signed out."));
}
