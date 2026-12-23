import { Metadata } from "next";
import Link from "next/link";
import { requestCustomerPasswordReset } from "@/app/auth/client/actions";
import { CustomerAuthShell } from "@/app/auth/client/shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const metadata: Metadata = {
  title: "Reset your password",
  robots: { index: false, follow: false },
};

export default async function CustomerResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const { error, message } = await searchParams;

  return (
    <CustomerAuthShell title="Reset your password" description="We'll email you a link to choose a new one." error={error} message={message}>
      <form action={requestCustomerPasswordReset} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="username" required maxLength={254} />
        </div>
        <Button type="submit" className="h-11 w-full text-base">
          Send reset link
        </Button>
      </form>
      <p className="text-center text-sm">
        <Link href="/auth/client/login" className="underline underline-offset-4">
          Back to Client Portal sign in
        </Link>
      </p>
    </CustomerAuthShell>
  );
}
