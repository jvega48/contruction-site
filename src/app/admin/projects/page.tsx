import Link from "next/link";
import { Metadata } from "next";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Projects" };

const statusColor: Record<string, string> = {
  PLANNING: "bg-muted text-muted-foreground",
  ACTIVE: "bg-secondary/15 text-secondary",
  DELAYED: "bg-destructive/10 text-destructive",
  ON_HOLD: "bg-muted text-muted-foreground",
  COMPLETED: "bg-accent text-accent-foreground",
  CANCELLED: "bg-destructive/10 text-destructive",
};

export default async function AdminProjectsPage() {
  await getAdminSession();

  const projects = await prisma.project.findMany({
    orderBy: { updatedAt: "desc" },
    include: { client: true, manager: true },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Projects</h1>
          <p className="text-muted-foreground">All active and completed projects.</p>
        </div>
        <Button nativeButton={false} render={<Link href="/admin/projects/new" />}>
          <Plus className="mr-1.5 h-4 w-4" />
          New Project
        </Button>
      </div>

      {projects.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">No projects yet.</CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="p-3">Project</th>
                <th className="p-3">Client</th>
                <th className="p-3">Manager</th>
                <th className="p-3">Budget</th>
                <th className="p-3">Spent</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((project) => (
                <tr key={project.id} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="p-3">
                    <Link href={`/admin/projects/${project.id}`} className="font-medium hover:text-secondary">
                      {project.name}
                    </Link>
                  </td>
                  <td className="p-3">{project.client.contactName}</td>
                  <td className="p-3">{project.manager?.fullName ?? "—"}</td>
                  <td className="p-3">${Number(project.budget).toLocaleString()}</td>
                  <td className="p-3">${Number(project.spent).toLocaleString()}</td>
                  <td className="p-3">
                    <Badge className={statusColor[project.status]}>{project.status.replace("_", " ")}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
