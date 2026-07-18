import Link from "next/link";
import { Metadata } from "next";
import { ArrowRight, Bell, Calendar, FolderKanban, Receipt } from "lucide-react";
import { getPortalSession } from "@/lib/portal-auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Portal Overview" };

export default async function PortalOverviewPage() {
  const { client } = await getPortalSession();

  const [projects, invoices, upcomingSchedule, notifications] = await Promise.all([
    prisma.project.findMany({
      where: { clientId: client.id },
      orderBy: { updatedAt: "desc" },
      take: 5,
    }),
    prisma.invoice.findMany({
      where: { clientId: client.id, status: { in: ["SENT", "PARTIAL", "OVERDUE"] } },
      orderBy: { dueDate: "asc" },
      take: 5,
    }),
    prisma.schedule.findMany({
      where: { project: { clientId: client.id }, startsAt: { gte: new Date() } },
      orderBy: { startsAt: "asc" },
      take: 5,
      include: { project: true },
    }),
    prisma.notification.findMany({
      where: { userId: client.userId ?? "" },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  const activeProjects = projects.filter((p) =>
    ["PLANNING", "ACTIVE", "DELAYED", "ON_HOLD"].includes(p.status)
  );
  const outstandingTotal = invoices.reduce(
    (sum, inv) => sum + Number(inv.total) - Number(inv.amountPaid),
    0
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Welcome back, {client.contactName.split(" ")[0]}</h1>
        <p className="text-muted-foreground">Here&apos;s what&apos;s happening with your projects.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between pt-6">
            <div>
              <p className="text-sm text-muted-foreground">Active Projects</p>
              <p className="text-2xl font-bold">{activeProjects.length}</p>
            </div>
            <FolderKanban className="h-8 w-8 text-secondary" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between pt-6">
            <div>
              <p className="text-sm text-muted-foreground">Outstanding Balance</p>
              <p className="text-2xl font-bold">
                ${outstandingTotal.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </p>
            </div>
            <Receipt className="h-8 w-8 text-secondary" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between pt-6">
            <div>
              <p className="text-sm text-muted-foreground">Upcoming Appointments</p>
              <p className="text-2xl font-bold">{upcomingSchedule.length}</p>
            </div>
            <Calendar className="h-8 w-8 text-secondary" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between pt-6">
            <div>
              <p className="text-sm text-muted-foreground">Notifications</p>
              <p className="text-2xl font-bold">{notifications.filter((n) => !n.read).length}</p>
            </div>
            <Bell className="h-8 w-8 text-secondary" />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Your Projects</CardTitle>
            <Link href="/portal/projects" className="flex items-center gap-1 text-sm text-secondary hover:underline">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {projects.length === 0 && (
              <p className="text-sm text-muted-foreground">No projects yet.</p>
            )}
            {projects.map((project) => (
              <Link
                key={project.id}
                href={`/portal/projects/${project.id}`}
                className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/50"
              >
                <div>
                  <p className="font-medium">{project.name}</p>
                  <p className="text-xs text-muted-foreground">{project.address}</p>
                </div>
                <Badge variant="secondary" className="bg-secondary/15 text-secondary">
                  {project.status.replace("_", " ")}
                </Badge>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Upcoming Schedule</CardTitle>
            <Link href="/portal/schedule" className="flex items-center gap-1 text-sm text-secondary hover:underline">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingSchedule.length === 0 && (
              <p className="text-sm text-muted-foreground">Nothing scheduled.</p>
            )}
            {upcomingSchedule.map((entry) => (
              <div key={entry.id} className="rounded-lg border p-3">
                <p className="font-medium">{entry.project.name}</p>
                <p className="text-xs text-muted-foreground">
                  {entry.startsAt.toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
