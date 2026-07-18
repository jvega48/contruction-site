import { getPortalSession } from "@/lib/portal-auth";
import { PortalSidebar } from "@/components/portal/sidebar";
import { PortalMobileNav } from "@/components/portal/mobile-nav";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { dbUser } = await getPortalSession();

  return (
    <div className="flex min-h-screen">
      <div className="hidden lg:block">
        <PortalSidebar name={dbUser.fullName} email={dbUser.email} />
      </div>

      <div className="flex min-h-screen flex-1 flex-col">
        <header className="flex h-16 items-center gap-4 border-b bg-card px-4 lg:hidden">
          <PortalMobileNav />
          <span className="font-semibold">Client Portal</span>
        </header>

        <main className="flex-1 bg-muted/20 p-6 lg:p-10">{children}</main>
      </div>
    </div>
  );
}
