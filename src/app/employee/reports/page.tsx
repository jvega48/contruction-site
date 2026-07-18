import { Metadata } from "next";
import { getEmployeeSession } from "@/lib/employee-auth";
import { prisma } from "@/lib/prisma";
import { ReportForm } from "./report-form";

export const metadata: Metadata = { title: "Daily Reports" };

export default async function EmployeeReportsPage() {
  const { employee, dbUser } = await getEmployeeSession();

  const [assignedProjects, myLogs] = await Promise.all([
    prisma.schedule.findMany({
      where: { employeeId: employee.id },
      distinct: ["projectId"],
      include: { project: true },
    }),
    prisma.dailyLog.findMany({
      where: { authorId: dbUser.id },
      orderBy: { logDate: "desc" },
      take: 20,
      include: { project: true },
    }),
  ]);

  const projects = assignedProjects.map((s) => ({ id: s.project.id, name: s.project.name }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Daily Reports</h1>
        <p className="text-muted-foreground">Submit progress notes and photos for your assigned projects.</p>
      </div>

      <ReportForm projects={projects} />

      <div className="space-y-2">
        {myLogs.length === 0 && <p className="text-sm text-muted-foreground">No reports submitted yet.</p>}
        {myLogs.map((log) => (
          <div key={log.id} className="rounded-lg border bg-card p-3 text-sm">
            <p className="text-xs text-muted-foreground">
              {log.project.name} · {log.logDate.toLocaleDateString()} {log.weather ? `· ${log.weather}` : ""}
            </p>
            <p className="mt-1">{log.notes}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
