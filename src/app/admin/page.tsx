import Link from "next/link";
import { Metadata } from "next";
import { ArrowRight, Banknote, FolderKanban, Receipt, UserPlus } from "lucide-react";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { daysAgo } from "@/lib/date-utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Admin Overview" };

export default async function AdminOverviewPage() {
  await getAdminSession();

  const thirtyDaysAgo = daysAgo(30);

  const [projects, invoices, newLeads, recentProjects, payments] = await Promise.all([
    prisma.project.findMany(),
    prisma.invoice.findMany(),
    prisma.client.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
    prisma.project.findMany({ orderBy: { updatedAt: "desc" }, take: 5, include: { client: true } }),
    prisma.payment.findMany({ where: { paidAt: { gte: thirtyDaysAgo } } }),
  ]);

  const activeProjects = projects.filter((p) => ["PLANNING", "ACTIVE", "DELAYED"].includes(p.status));
  const outstanding = invoices.reduce((sum, inv) => sum + Number(inv.total) - Number(inv.amountPaid), 0);
  const revenue30d = payments.reduce((sum, p) => sum + Number(p.amount), 0);

  const statusColor: Record<string, string> = {
    PLANNING: "bg-muted text-muted-foreground",
    ACTIVE: "bg-secondary/15 text-secondary",
    DELAYED: "bg-destructive/10 text-destructive",
    ON_HOLD: "bg-muted text-muted-foreground",
    COMPLETED: "bg-accent text-accent-foreground",
    CANCELLED: "bg-destructive/10 text-destructive",
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Company Overview</h1>
        <p className="text-muted-foreground">A snapshot of everything happening across the business.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between pt-6">
            <div>
              <p className="text-sm text-muted-foreground">Revenue (30d)</p>
              <p className="text-2xl font-bold">${revenue30d.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
            </div>
            <Banknote className="h-8 w-8 text-secondary" />
          </CardContent>
        </Card>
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
              <p className="text-sm text-muted-foreground">Outstanding Invoices</p>
              <p className="text-2xl font-bold">${outstanding.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
            </div>
            <Receipt className="h-8 w-8 text-secondary" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between pt-6">
            <div>
              <p className="text-sm text-muted-foreground">New Leads (30d)</p>
              <p className="text-2xl font-bold">{newLeads}</p>
            </div>
            <UserPlus className="h-8 w-8 text-secondary" />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Recent Projects</CardTitle>
          <Link href="/admin/projects" className="flex items-center gap-1 text-sm text-secondary hover:underline">
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
        <CardContent className="space-y-2">
          {recentProjects.length === 0 && <p className="text-sm text-muted-foreground">No projects yet.</p>}
          {recentProjects.map((project) => (
            <Link
              key={project.id}
              href={`/admin/projects/${project.id}`}
              className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/50"
            >
              <div>
                <p className="font-medium">{project.name}</p>
                <p className="text-xs text-muted-foreground">{project.client?.contactName ?? "No customer"}</p>
              </div>
              <Badge className={statusColor[project.status]}>{project.status.replace("_", " ")}</Badge>
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
