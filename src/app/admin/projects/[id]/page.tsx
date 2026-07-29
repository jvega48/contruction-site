import { notFound } from "next/navigation";
import { Metadata } from "next";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { ProjectStatusSelect } from "./project-status-select";
import { TaskBoard } from "./task-board";
import { DailyLogForm } from "./daily-log-form";
import { ChangeOrders } from "./change-orders";
import { AiSummary } from "./ai-summary";
import { flags } from "@/lib/flags";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const project = await prisma.project.findUnique({ where: { id } });
  return { title: project?.name ?? "Project" };
}

export default async function AdminProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await getAdminSession();

  const [project, employees] = await Promise.all([
    prisma.project.findUnique({
      where: { id },
      include: {
        client: true,
        manager: true,
        tasks: { orderBy: { order: "asc" }, include: { assignee: true } },
        dailyLogs: { orderBy: { logDate: "desc" }, take: 10 },
        changeOrders: { orderBy: { createdAt: "desc" } },
      },
    }),
    prisma.user.findMany({
      where: { role: { in: ["FOREMAN", "EMPLOYEE", "PROJECT_MANAGER"] } },
      select: { id: true, fullName: true },
      orderBy: { fullName: "asc" },
    }),
  ]);

  if (!project) {
    notFound();
  }

  const progress =
    Number(project.budget) > 0
      ? Math.min(100, Math.round((Number(project.spent) / Number(project.budget)) * 100))
      : 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{project.name}</h1>
          <p className="text-muted-foreground">
            {project.client.contactName} · {project.address}
          </p>
        </div>
        <ProjectStatusSelect projectId={project.id} status={project.status} />
      </div>

      {flags.aiFeatures && <AiSummary projectId={project.id} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Budget</p>
            <p className="text-xl font-bold">${Number(project.budget).toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Spent ({progress}%)</p>
            <p className="text-xl font-bold">${Number(project.spent).toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Manager</p>
            <p className="text-xl font-bold">{project.manager?.fullName ?? "Unassigned"}</p>
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Tasks</h2>
        <TaskBoard projectId={project.id} tasks={project.tasks} assignees={employees} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-3 text-lg font-semibold">Daily Logs</h2>
          <DailyLogForm projectId={project.id} />
          <div className="mt-3 space-y-2">
            {project.dailyLogs.map((log) => (
              <div key={log.id} className="rounded-lg border bg-card p-3 text-sm">
                <p className="text-xs text-muted-foreground">
                  {log.logDate.toLocaleDateString()} {log.weather ? `· ${log.weather}` : ""}
                </p>
                <p className="mt-1">{log.notes}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="mb-3 text-lg font-semibold">Change Orders</h2>
          <ChangeOrders projectId={project.id} changeOrders={project.changeOrders} />
        </div>
      </div>
    </div>
  );
}
