import { Metadata } from "next";
import Link from "next/link";
import { customerLogin } from "@/app/auth/client/actions";
import { CustomerAuthShell } from "@/app/auth/client/shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const metadata: Metadata = {
  title: "Client Portal sign in",
  robots: { index: false, follow: false },
};

export default async function CustomerLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string; redirectTo?: string }>;
}) {
  const { error, message, redirectTo } = await searchParams;

  return (
    <CustomerAuthShell
      title="Client Portal"
      description="Sign in to see your projects, estimates, invoices and documents."
      error={error}
      message={message}
    >
      <form action={customerLogin.bind(null, redirectTo)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="username" required maxLength={254} />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link href="/auth/client/reset-password" className="text-xs text-muted-foreground underline underline-offset-4">
              Forgot password?
            </Link>
          </div>
          <Input id="password" name="password" type="password" autoComplete="current-password" required maxLength={256} />
        </div>
        <Button type="submit" className="h-11 w-full text-base">
          Sign in
        </Button>
      </form>
    </CustomerAuthShell>
  );
}
