import { Metadata } from "next";
import { getEmployeeSession } from "@/lib/employee-auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ClockWidget } from "./clock-widget";

export const metadata: Metadata = { title: "Employee Dashboard" };

export default async function EmployeeDashboardPage() {
  const { employee, dbUser } = await getEmployeeSession();

  const [openEntry, todaySchedule, notifications] = await Promise.all([
    prisma.timeEntry.findFirst({ where: { employeeId: employee.id, clockOut: null } }),
    prisma.schedule.findMany({
      where: {
        employeeId: employee.id,
        startsAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
        endsAt: { lte: new Date(new Date().setHours(23, 59, 59, 999)) },
      },
      include: { project: true },
      orderBy: { startsAt: "asc" },
    }),
    prisma.notification.findMany({
      where: { userId: dbUser.id, read: false },
      orderBy: { createdAt: "desc" },
      take: 3,
    }),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Welcome, {dbUser.fullName.split(" ")[0]}</h1>
        <p className="text-muted-foreground">Clock in, check your schedule, and stay up to date.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ClockWidget isClockedIn={!!openEntry} />

        <Card>
          <CardHeader>
            <CardTitle>Today&apos;s Schedule</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {todaySchedule.length === 0 && (
              <p className="text-sm text-muted-foreground">Nothing scheduled today.</p>
            )}
            {todaySchedule.map((entry) => (
              <div key={entry.id} className="rounded-lg border p-3 text-sm">
                <p className="font-medium">{entry.project.name}</p>
                <p className="text-xs text-muted-foreground">
                  {entry.startsAt.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })} –{" "}
                  {entry.endsAt.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {notifications.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Announcements</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {notifications.map((n) => (
              <div key={n.id} className="rounded-lg border p-3 text-sm">
                <p className="font-medium">{n.title}</p>
                {n.body && <p className="text-xs text-muted-foreground">{n.body}</p>}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
