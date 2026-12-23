import { Metadata } from "next";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/admin-i18n/server";
import { SettingForm } from "./setting-form";
import { DeleteSettingButton } from "./delete-setting-button";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Settings") };
}

export default async function AdminSettingsPage() {
  await getAdminSession();
  const { t } = await getT();

  const settings = await prisma.setting.findMany({ orderBy: { key: "asc" } });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t("Settings")}</h1>
        <p className="text-muted-foreground">{t("Company-wide configuration values.")}</p>
      </div>

      <SettingForm />

      <div className="space-y-2">
        {settings.length === 0 && <p className="text-sm text-muted-foreground">{t("No settings configured yet.")}</p>}
        {settings.map((setting) => (
          <div key={setting.key} className="flex items-center justify-between rounded-lg border bg-card p-3 text-sm">
            <div>
              <p className="font-medium">{setting.key}</p>
              <p className="text-xs text-muted-foreground">{JSON.stringify(setting.value)}</p>
            </div>
            <DeleteSettingButton settingKey={setting.key} />
          </div>
        ))}
      </div>
    </div>
  );
}
