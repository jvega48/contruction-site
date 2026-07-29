import { renderToBuffer } from "@react-pdf/renderer";
import { notFound } from "next/navigation";
import { getPortalSession } from "@/lib/portal-auth";
import { prisma } from "@/lib/prisma";
import { InvoiceDocument, type InvoicePdfData } from "@/lib/pdf/invoice-document";

export const maxDuration = 30;

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { client } = await getPortalSession();

  const invoice = await prisma.invoice.findFirst({
    where: { id, clientId: client.id },
    include: { client: true, project: true },
  });

  if (!invoice) {
    notFound();
  }

  const data: InvoicePdfData = {
    number: invoice.number,
    status: invoice.status,
    type: invoice.type,
    clientName: invoice.client.contactName,
    clientCompany: invoice.client.companyName,
    projectName: invoice.project?.name ?? null,
    lineItems: Array.isArray(invoice.lineItems) ? (invoice.lineItems as never) : [],
    subtotal: Number(invoice.subtotal),
    taxAmount: Number(invoice.taxAmount),
    discount: Number(invoice.discount),
    total: Number(invoice.total),
    amountPaid: Number(invoice.amountPaid),
    dueDate: invoice.dueDate?.toLocaleDateString() ?? null,
    notes: invoice.notes,
  };

  const buffer = await renderToBuffer(<InvoiceDocument invoice={data} />);

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${invoice.number}.pdf"`,
    },
  });
}
