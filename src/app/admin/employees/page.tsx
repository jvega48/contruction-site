import { Metadata } from "next";
import { getAdminSession } from "@/lib/admin-auth";
import { getT } from "@/lib/admin-i18n/server";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { InviteStaffDialog } from "./invite-dialog";
import { RoleSelect } from "./role-select";
import { NewEmployeeForm } from "./new-employee-form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Employees") };
}

export default async function AdminEmployeesPage() {
  const { dbUser } = await getAdminSession();
  const { t } = await getT();

  const [staff, employees, unassignedStaff] = await Promise.all([
    prisma.user.findMany({
      where: { role: { not: "CLIENT" } },
      orderBy: { fullName: "asc" },
    }),
    prisma.employee.findMany({
      include: { user: true, timeEntries: { orderBy: { clockIn: "desc" }, take: 3 } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.findMany({
      where: { role: { not: "CLIENT" }, employee: null },
      select: { id: true, fullName: true },
      orderBy: { fullName: "asc" },
    }),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t("Employees")}</h1>
          <p className="text-muted-foreground">{t("Staff directory, roles, and time tracking.")}</p>
        </div>
        <InviteStaffDialog />
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold">{t("Staff Directory")}</h2>
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="p-3">{t("Name")}</th>
                <th className="p-3">{t("Email")}</th>
                <th className="p-3">{t("Role")}</th>
                <th className="p-3">{t("Status")}</th>
              </tr>
            </thead>
            <tbody>
              {staff.map((user) => (
                <tr key={user.id} className="border-b last:border-0">
                  <td className="p-3 font-medium">{user.fullName}</td>
                  <td className="p-3 text-muted-foreground">{user.email}</td>
                  <td className="p-3">
                    {user.id === dbUser.id ? (
                      <Badge variant="secondary">{t(user.role.replace("_", " "))}</Badge>
                    ) : (
                      <RoleSelect userId={user.id} role={user.role} />
                    )}
                  </td>
                  <td className="p-3">
                    <Badge variant={user.authId ? "secondary" : "outline"}>
                      {user.authId ? t("Active##staff") : t("Invite pending")}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold">{t("Employee Records")}</h2>
        <NewEmployeeForm staff={unassignedStaff} />
        <div className="mt-3 space-y-2">
          {employees.length === 0 && <p className="text-sm text-muted-foreground">{t("No employee records yet.")}</p>}
          {employees.map((employee) => (
            <div key={employee.id} className="rounded-lg border bg-card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{employee.user.fullName}</p>
                  <p className="text-xs text-muted-foreground">
                    {employee.title ?? t("No title##job")}
                    {employee.hourlyRate ? ` · ${t("{amount}/hr", { amount: `$${Number(employee.hourlyRate)}` })}` : ""}
                  </p>
                </div>
                <span className="text-xs text-muted-foreground">
                  {employee.timeEntries.length === 1
                    ? t("{n} recent time entry", { n: employee.timeEntries.length })
                    : t("{n} recent time entries", { n: employee.timeEntries.length })}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
