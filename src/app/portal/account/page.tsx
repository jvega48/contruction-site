import { Metadata } from "next";
import { getPortalSession } from "@/lib/portal-auth";
import { createClient } from "@/lib/supabase/server";
import { MfaSettings } from "@/components/shared/mfa-settings";

export const metadata: Metadata = { title: "Account Settings" };

export default async function PortalAccountPage() {
  const { dbUser } = await getPortalSession();
  const supabase = await createClient("customer");
  const { data: factorsData } = await supabase.auth.mfa.listFactors();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Account Settings</h1>
        <p className="text-muted-foreground">{dbUser.email}</p>
      </div>

      <MfaSettings factors={factorsData?.totp ?? []} portal="customer" />
    </div>
  );
}
