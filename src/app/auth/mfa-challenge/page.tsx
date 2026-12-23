import { redirect } from "next/navigation";
import { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { portalOf, safeRedirectPath } from "@/lib/site";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChallengeForm } from "./challenge-form";

export const metadata: Metadata = {
  title: "Two-Factor Authentication",
};

export default async function MfaChallengePage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const redirectTo = safeRedirectPath((await searchParams).redirectTo);
  const supabase = await createClient(portalOf(redirectTo));

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(portalOf(redirectTo) === "customer" ? "/auth/client/login" : "/auth/login");
  }

  const { data: factorsData } = await supabase.auth.mfa.listFactors();
  const factor = factorsData?.totp?.find((f) => f.status === "verified");

  if (!factor) {
    redirect(redirectTo);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Two-Factor Authentication</CardTitle>
          <CardDescription>Enter the code from your authenticator app</CardDescription>
        </CardHeader>
        <CardContent>
          <ChallengeForm factorId={factor.id} redirectTo={redirectTo} />
        </CardContent>
      </Card>
    </div>
  );
}
