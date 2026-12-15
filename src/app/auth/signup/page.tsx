import { redirect } from "next/navigation";

/** Self-registration is closed: staff sign in with an approved Google account. */
export default function SignupPage() {
  redirect("/auth/login?message=" + encodeURIComponent("Staff sign in with their approved Google account."));
}
