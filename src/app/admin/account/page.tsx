import { Metadata } from "next";
import { getAdminSession } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
import { isAuthConfigured } from "@/lib/auth-config";
import { MfaSettings } from "@/components/shared/mfa-settings";
import { getT } from "@/lib/admin-i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Account Settings") };
}

export default async function AdminAccountPage() {
  const { dbUser } = await getAdminSession();
  const { t } = await getT();
  // Local development without Supabase (DEV_ADMIN_EMAIL): there is no account to manage.
  const factorsData = isAuthConfigured()
    ? (await (await createClient()).auth.mfa.listFactors()).data
    : null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t("Account Settings")}</h1>
        <p className="text-muted-foreground">{dbUser.email}</p>
      </div>

      <MfaSettings factors={factorsData?.totp ?? []} portal="staff" />
    </div>
  );
}
