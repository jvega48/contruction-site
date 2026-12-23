import { getAdminSession } from "@/lib/admin-auth";
import { AdminSidebar } from "@/components/admin/sidebar";
import { AdminMobileNav } from "@/components/admin/mobile-nav";
import { AdminLanguageProvider, AdminLanguageToggle } from "@/lib/admin-i18n/client";
import { getT } from "@/lib/admin-i18n/server";

// Every admin page depends on who is signed in: never prerender one at build time.
export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { dbUser } = await getAdminSession();
  const { t, lang } = await getT();

  return (
    <AdminLanguageProvider initial={lang}>
    <div className="flex min-h-screen">
      <div className="hidden lg:block">
        <AdminSidebar name={dbUser.fullName} role={dbUser.role} />
      </div>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center gap-4 border-b bg-card px-4 lg:hidden">
          <AdminMobileNav />
          <span className="min-w-0 truncate font-semibold">{t("Admin Console")}</span>
          <AdminLanguageToggle className="ml-auto shrink-0" />
        </header>

        <main className="min-w-0 flex-1 bg-muted/20 p-4 sm:p-6 lg:p-10">{children}</main>
      </div>
    </div>
    </AdminLanguageProvider>
  );
}
