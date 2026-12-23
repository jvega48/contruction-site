import Link from "next/link";
import { getT } from "@/lib/admin-i18n/server";

export default async function AdminNotFound() {
  const { t } = await getT();
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="text-2xl font-bold">{t("Page not found")}</h1>
      <p className="mt-2 text-muted-foreground">{t("It may have been removed, or your account may not have access to it.")}</p>
      <Link href="/admin" className="mt-6 inline-block font-medium text-secondary hover:underline">{t("Back to dashboard")}</Link>
    </div>
  );
}
