import { getEmployeeSession } from "@/lib/employee-auth";
import { EmployeeSidebar } from "@/components/employee/sidebar";
import { EmployeeMobileNav } from "@/components/employee/mobile-nav";

export default async function EmployeeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { dbUser } = await getEmployeeSession();

  return (
    <div className="flex min-h-screen">
      <div className="hidden lg:block">
        <EmployeeSidebar name={dbUser.fullName} />
      </div>

      <div className="flex min-h-screen flex-1 flex-col">
        <header className="flex h-16 items-center gap-4 border-b bg-card px-4 lg:hidden">
          <EmployeeMobileNav />
          <span className="font-semibold">Employee Portal</span>
        </header>

        <main className="flex-1 bg-muted/20 p-6 lg:p-10">{children}</main>
      </div>
    </div>
  );
}
