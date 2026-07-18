import Link from "next/link";
import { Metadata } from "next";
import { Plus } from "lucide-react";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Estimates" };

const statusColor: Record<string, string> = {
  DRAFT: "bg-muted text-muted-foreground",
  SENT: "bg-secondary/15 text-secondary",
  APPROVED: "bg-accent text-accent-foreground",
  REJECTED: "bg-destructive/10 text-destructive",
  CONVERTED: "bg-accent text-accent-foreground",
};

export default async function AdminEstimatesPage() {
  await getAdminSession();

  const estimates = await prisma.estimate.findMany({
    orderBy: { createdAt: "desc" },
    include: { client: true },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Estimates</h1>
          <p className="text-muted-foreground">Create and track project estimates.</p>
        </div>
        <Button nativeButton={false} render={<Link href="/admin/estimates/new" />}>
          <Plus className="mr-1.5 h-4 w-4" />
          New Estimate
        </Button>
      </div>

      {estimates.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">No estimates yet.</CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {estimates.map((estimate) => (
            <Link
              key={estimate.id}
              href={`/admin/estimates/${estimate.id}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card p-4 hover:bg-muted/50"
            >
              <div>
                <p className="font-medium">{estimate.number}</p>
                <p className="text-xs text-muted-foreground">{estimate.client.contactName}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-semibold">${Number(estimate.total).toLocaleString()}</span>
                <Badge className={statusColor[estimate.status]}>{estimate.status}</Badge>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
