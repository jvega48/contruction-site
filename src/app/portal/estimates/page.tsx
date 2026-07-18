import Link from "next/link";
import { Metadata } from "next";
import { getPortalSession } from "@/lib/portal-auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Estimates" };

const statusColor: Record<string, string> = {
  DRAFT: "bg-muted text-muted-foreground",
  SENT: "bg-secondary/15 text-secondary",
  APPROVED: "bg-accent text-accent-foreground",
  REJECTED: "bg-destructive/10 text-destructive",
  CONVERTED: "bg-accent text-accent-foreground",
};

export default async function PortalEstimatesPage() {
  const { client } = await getPortalSession();

  const estimates = await prisma.estimate.findMany({
    where: { clientId: client.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Estimates</h1>
        <p className="text-muted-foreground">Review and approve project estimates.</p>
      </div>

      {estimates.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            No estimates yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {estimates.map((estimate) => (
            <Link
              key={estimate.id}
              href={`/portal/estimates/${estimate.id}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card p-4 hover:bg-muted/50"
            >
              <div>
                <p className="font-medium">Estimate {estimate.number}</p>
                <p className="text-xs text-muted-foreground">
                  {estimate.createdAt.toLocaleDateString()}
                </p>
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
