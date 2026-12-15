import { notFound } from "next/navigation";
import { getPortalSession } from "@/lib/portal-auth";
import { prisma } from "@/lib/prisma";
import { renderInvoicePdf } from "@/lib/invoicing/render";

export const maxDuration = 60;

/** The customer's own copy: customer-facing content only (no internal notes or internal photos). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { client } = await getPortalSession();

  const invoice = await prisma.invoice.findFirst({
    where: { id, clientId: client.id, status: { not: "DRAFT" } },
    select: { id: true },
  });
  if (!invoice) notFound();

  const rendered = await renderInvoicePdf(invoice.id);
  if (!rendered) notFound();

  return new Response(new Uint8Array(rendered.buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${rendered.invoice.number}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
