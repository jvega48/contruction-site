import { getAdminSession } from "@/lib/admin-auth";
import { AdminSidebar } from "@/components/admin/sidebar";
import { AdminMobileNav } from "@/components/admin/mobile-nav";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { dbUser } = await getAdminSession();

  return (
    <div className="flex min-h-screen">
      <div className="hidden lg:block">
        <AdminSidebar name={dbUser.fullName} role={dbUser.role} />
      </div>

      <div className="flex min-h-screen flex-1 flex-col">
        <header className="flex h-16 items-center gap-4 border-b bg-card px-4 lg:hidden">
          <AdminMobileNav />
          <span className="font-semibold">Admin Console</span>
        </header>

        <main className="flex-1 bg-muted/20 p-6 lg:p-10">{children}</main>
      </div>
    </div>
  );
}
