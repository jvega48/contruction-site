import Link from "next/link";
import { Metadata } from "next";
import { getPortalSession } from "@/lib/portal-auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Projects" };

const statusColor: Record<string, string> = {
  PLANNING: "bg-muted text-muted-foreground",
  ACTIVE: "bg-secondary/15 text-secondary",
  DELAYED: "bg-destructive/10 text-destructive",
  ON_HOLD: "bg-muted text-muted-foreground",
  COMPLETED: "bg-accent text-accent-foreground",
  CANCELLED: "bg-destructive/10 text-destructive",
};

export default async function PortalProjectsPage() {
  const { client } = await getPortalSession();

  const projects = await prisma.project.findMany({
    where: { clientId: client.id },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Your Projects</h1>
        <p className="text-muted-foreground">Track progress across all your active and past projects.</p>
      </div>

      {projects.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            You don&apos;t have any projects yet.
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((project) => {
          const progress =
            Number(project.budget) > 0
              ? Math.min(100, Math.round((Number(project.spent) / Number(project.budget)) * 100))
              : 0;
          return (
            <Link key={project.id} href={`/portal/projects/${project.id}`}>
              <Card className="h-full transition-shadow hover:shadow-lg">
                <CardContent className="space-y-3 pt-6">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-semibold">{project.name}</h2>
                    <Badge className={statusColor[project.status]}>{project.status.replace("_", " ")}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{project.address}</p>
                  <div>
                    <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                      <span>Budget used</span>
                      <span>{progress}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div className="h-full bg-secondary" style={{ width: `${progress}%` }} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
