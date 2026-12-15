import { Metadata } from "next";
import { getAdminSession } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
import { isAuthConfigured } from "@/lib/auth-config";
import { MfaSettings } from "@/components/shared/mfa-settings";

export const metadata: Metadata = { title: "Account Settings" };

export default async function AdminAccountPage() {
  const { dbUser } = await getAdminSession();
  // Local development without Supabase (DEV_ADMIN_EMAIL): there is no account to manage.
  const factorsData = isAuthConfigured()
    ? (await (await createClient()).auth.mfa.listFactors()).data
    : null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Account Settings</h1>
        <p className="text-muted-foreground">{dbUser.email}</p>
      </div>

      <MfaSettings factors={factorsData?.totp ?? []} />
    </div>
  );
}
