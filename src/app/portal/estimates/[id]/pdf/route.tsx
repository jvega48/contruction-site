import { renderToBuffer } from "@react-pdf/renderer";
import { notFound } from "next/navigation";
import { getPortalSession } from "@/lib/portal-auth";
import { prisma } from "@/lib/prisma";
import { EstimateDocument, type EstimatePdfData } from "@/lib/pdf/estimate-document";

export const maxDuration = 30;

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { client } = await getPortalSession();

  const estimate = await prisma.estimate.findFirst({
    where: { id, clientId: client.id },
    include: { client: true, project: true },
  });

  if (!estimate) {
    notFound();
  }

  const data: EstimatePdfData = {
    number: estimate.number,
    status: estimate.status,
    clientName: estimate.client.contactName,
    clientCompany: estimate.client.companyName,
    projectName: estimate.project?.name ?? null,
    lineItems: Array.isArray(estimate.lineItems) ? (estimate.lineItems as never) : [],
    laborCost: Number(estimate.laborCost),
    materialCost: Number(estimate.materialCost),
    equipmentCost: Number(estimate.equipmentCost),
    marginPct: Number(estimate.marginPct),
    taxRate: Number(estimate.taxRate),
    discount: Number(estimate.discount),
    total: Number(estimate.total),
    notes: estimate.notes,
  };

  const buffer = await renderToBuffer(<EstimateDocument estimate={data} />);

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${estimate.number}.pdf"`,
    },
  });
}
