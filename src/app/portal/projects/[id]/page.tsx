import { notFound } from "next/navigation";
import { Metadata } from "next";
import { getPortalSession } from "@/lib/portal-auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const { client } = await getPortalSession();
  const project = await prisma.project.findFirst({ where: { id, clientId: client.id } });
  return { title: project?.name ?? "Project" };
}

const taskStatusColor: Record<string, string> = {
  TODO: "bg-muted text-muted-foreground",
  IN_PROGRESS: "bg-secondary/15 text-secondary",
  BLOCKED: "bg-destructive/10 text-destructive",
  DONE: "bg-accent text-accent-foreground",
};

export default async function PortalProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { client } = await getPortalSession();

  const project = await prisma.project.findFirst({
    where: { id, clientId: client.id },
    include: {
      tasks: { orderBy: { order: "asc" } },
      dailyLogs: { orderBy: { logDate: "desc" }, take: 10 },
      documents: { orderBy: { createdAt: "desc" } },
      changeOrders: { orderBy: { createdAt: "desc" } },
    },
  });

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
          <p className="text-muted-foreground">{project.address}</p>
        </div>
        <Badge variant="secondary" className="bg-secondary/15 text-secondary">
          {project.status.replace("_", " ")}
        </Badge>
      </div>

      {project.description && <p className="text-muted-foreground">{project.description}</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Budget</p>
            <p className="text-xl font-bold">${Number(project.budget).toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Spent</p>
            <p className="text-xl font-bold">${Number(project.spent).toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Timeline</p>
            <p className="text-sm font-medium">
              {project.startDate?.toLocaleDateString() ?? "TBD"} –{" "}
              {project.endDate?.toLocaleDateString() ?? "TBD"}
            </p>
          </CardContent>
        </Card>
      </div>

      <div>
        <div className="mb-1 flex justify-between text-sm text-muted-foreground">
          <span>Budget used</span>
          <span>{progress}%</span>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-secondary" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Tasks</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {project.tasks.length === 0 && (
              <p className="text-sm text-muted-foreground">No tasks yet.</p>
            )}
            {project.tasks.map((task) => (
              <div key={task.id} className="flex items-center justify-between rounded-lg border p-3">
                <span className="text-sm">{task.title}</span>
                <Badge className={taskStatusColor[task.status]}>{task.status.replace("_", " ")}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Daily Logs</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {project.dailyLogs.length === 0 && (
              <p className="text-sm text-muted-foreground">No logs yet.</p>
            )}
            {project.dailyLogs.map((log) => (
              <div key={log.id} className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">
                  {log.logDate.toLocaleDateString()} {log.weather ? `· ${log.weather}` : ""}
                </p>
                <p className="mt-1 text-sm">{log.notes}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Documents</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {project.documents.length === 0 && (
              <p className="text-sm text-muted-foreground">No documents uploaded.</p>
            )}
            {project.documents.map((doc) => (
              <a
                key={doc.id}
                href={doc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-lg border p-3 text-sm hover:bg-muted/50"
              >
                <span>{doc.name}</span>
                <span className="text-xs uppercase text-muted-foreground">{doc.category}</span>
              </a>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Change Orders</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {project.changeOrders.length === 0 && (
              <p className="text-sm text-muted-foreground">No change orders.</p>
            )}
            {project.changeOrders.map((co) => (
              <div key={co.id} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                <span>{co.description}</span>
                <div className="flex items-center gap-2">
                  <span>${Number(co.amount).toLocaleString()}</span>
                  <Badge variant={co.approved ? "secondary" : "outline"}>
                    {co.approved ? "Approved" : "Pending"}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
