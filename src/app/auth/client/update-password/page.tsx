import { Metadata } from "next";
import { redirect } from "next/navigation";
import { customerLogout, updateCustomerPassword } from "@/app/auth/client/actions";
import { CustomerAuthShell } from "@/app/auth/client/shell";
import { createClient } from "@/lib/supabase/server";
import { isAuthConfigured } from "@/lib/auth-config";
import { MIN_PASSWORD_LENGTH } from "@/lib/password-policy";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const metadata: Metadata = {
  title: "Set your password",
  robots: { index: false, follow: false },
};

export default async function CustomerUpdatePasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (!isAuthConfigured()) redirect("/auth/not-configured");
  const supabase = await createClient("customer");
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/auth/client/login?error=" + encodeURIComponent("Your session has expired. Sign in again or request a new reset link."));
  }
  const { error } = await searchParams;

  return (
    <CustomerAuthShell title="Set a new password" description={`Choose a new password for ${user.email}.`} error={error}>
      <form action={updateCustomerPassword} className="space-y-4">
        <input type="hidden" name="username" autoComplete="username" value={user.email ?? ""} readOnly />
        <div className="space-y-2">
          <Label htmlFor="password">New password</Label>
          <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={MIN_PASSWORD_LENGTH} maxLength={72} />
          <p className="text-xs text-muted-foreground">At least {MIN_PASSWORD_LENGTH} characters.</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm">Repeat the new password</Label>
          <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required minLength={MIN_PASSWORD_LENGTH} maxLength={72} />
        </div>
        <Button type="submit" className="h-11 w-full">
          Save password
        </Button>
      </form>
      <form action={customerLogout}>
        <Button type="submit" variant="ghost" className="w-full">
          Sign out
        </Button>
      </form>
    </CustomerAuthShell>
  );
}
