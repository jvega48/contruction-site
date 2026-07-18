import { notFound } from "next/navigation";
import Link from "next/link";
import { Metadata } from "next";
import { Download } from "lucide-react";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EstimateStatusControls } from "./status-controls";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const estimate = await prisma.estimate.findUnique({ where: { id } });
  return { title: estimate ? `Estimate ${estimate.number}` : "Estimate" };
}

type LineItem = { description: string; quantity: number; unitPrice: number };

export default async function AdminEstimateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await getAdminSession();

  const estimate = await prisma.estimate.findUnique({
    where: { id },
    include: { client: true, project: true },
  });

  if (!estimate) {
    notFound();
  }

  const lineItems = Array.isArray(estimate.lineItems) ? (estimate.lineItems as unknown as LineItem[]) : [];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Estimate {estimate.number}</h1>
          <p className="text-muted-foreground">
            {estimate.client.contactName} {estimate.project ? `· ${estimate.project.name}` : ""}
          </p>
        </div>
        <EstimateStatusControls estimateId={estimate.id} status={estimate.status} />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Line Items</CardTitle>
          <Link
            href={`/admin/estimates/${estimate.id}/pdf`}
            target="_blank"
            className="flex items-center gap-1.5 text-sm text-secondary hover:underline"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </Link>
        </CardHeader>
        <CardContent>
          <div className="divide-y">
            {lineItems.map((item, i) => (
              <div key={i} className="flex justify-between py-2 text-sm">
                <span>
                  {item.description} × {item.quantity}
                </span>
                <span>${(item.quantity * item.unitPrice).toLocaleString()}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-1 border-t pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Labor</span>
              <span>${Number(estimate.laborCost).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Materials</span>
              <span>${Number(estimate.materialCost).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Equipment</span>
              <span>${Number(estimate.equipmentCost).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Margin</span>
              <span>{Number(estimate.marginPct)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tax rate</span>
              <span>{Number(estimate.taxRate)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Discount</span>
              <span>-${Number(estimate.discount).toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-base font-bold">
              <span>Total</span>
              <span>${Number(estimate.total).toLocaleString()}</span>
            </div>
          </div>
          {estimate.notes && (
            <p className="mt-4 border-t pt-4 text-sm text-muted-foreground">{estimate.notes}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
