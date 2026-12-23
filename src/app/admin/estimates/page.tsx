import Link from "next/link";
import { Metadata } from "next";
import { Plus } from "lucide-react";
import { getAdminSession } from "@/lib/admin-auth";
import { getT } from "@/lib/admin-i18n/server";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { EstimateStatus } from "@/generated/prisma/enums";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Estimates") };
}

const statusColor: Record<string, string> = {
  DRAFT: "bg-muted text-muted-foreground",
  SENT: "bg-secondary/15 text-secondary",
  APPROVED: "bg-accent text-accent-foreground",
  REJECTED: "bg-destructive/10 text-destructive",
  CONVERTED: "bg-accent text-accent-foreground",
};

// "##estimate" picks the Spanish wording for estimates; it is never shown.
const statusLabel: Record<EstimateStatus, string> = {
  DRAFT: "DRAFT##estimate",
  SENT: "SENT##estimate",
  APPROVED: "APPROVED##estimate",
  REJECTED: "REJECTED##estimate",
  CONVERTED: "CONVERTED##estimate",
};

export default async function AdminEstimatesPage() {
  await getAdminSession();
  const { t } = await getT();

  const estimates = await prisma.estimate.findMany({
    orderBy: { createdAt: "desc" },
    include: { client: true },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t("Estimates")}</h1>
          <p className="text-muted-foreground">{t("Create and track project estimates.")}</p>
        </div>
        <Button nativeButton={false} render={<Link href="/admin/estimates/new" />}>
          <Plus className="mr-1.5 h-4 w-4" />
          {t("New Estimate")}
        </Button>
      </div>

      {estimates.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">{t("No estimates yet.")}</CardContent>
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
                <Badge className={statusColor[estimate.status]}>{t(statusLabel[estimate.status])}</Badge>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
