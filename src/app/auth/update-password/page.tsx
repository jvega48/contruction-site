import { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAuthConfigured } from "@/lib/auth-config";
import { updateOwnPassword, logout } from "@/app/auth/actions";
import { mustChangePassword } from "@/lib/staff-access";
import { MIN_PASSWORD_LENGTH } from "@/lib/password-policy";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Set your password",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function UpdatePasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (!isAuthConfigured()) redirect("/auth/not-configured");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/auth/login?error=" + encodeURIComponent("Your session has expired. Sign in again or request a new reset link."));
  }
  const first = mustChangePassword(user);
  const { error } = await searchParams;

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">{first ? "Choose your own password" : "Set a new password"}</CardTitle>
          <CardDescription>
            {first
              ? "Your account was set up with a temporary password. Choose your own password to continue to the staff console."
              : `Choose a new password for ${user.email}.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          <form action={updateOwnPassword} className="space-y-4">
            <input type="hidden" name="username" autoComplete="username" value={user.email ?? ""} readOnly />
            <div className="space-y-2">
              <Label htmlFor="password">New password</Label>
              <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={MIN_PASSWORD_LENGTH} maxLength={72} />
              <p className="text-xs text-muted-foreground">At least {MIN_PASSWORD_LENGTH} characters. A password manager can create one for you.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm">Repeat the new password</Label>
              <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required minLength={MIN_PASSWORD_LENGTH} maxLength={72} />
            </div>
            <Button type="submit" className="h-11 w-full">
              Save password
            </Button>
          </form>
          <form action={logout}>
            <Button type="submit" variant="ghost" className="w-full">
              Sign out
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
