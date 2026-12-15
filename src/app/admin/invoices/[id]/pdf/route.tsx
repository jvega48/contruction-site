import { renderInvoicePdf } from "@/lib/invoicing/render";
import { recordEvent } from "@/lib/invoicing/service";
import { requireInvoicingPage } from "@/lib/invoicing/session";

export const maxDuration = 60;

/** Staff copy of the customer PDF. `?download=1` downloads instead of opening inline. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { dbUser } = await requireInvoicingPage("invoices.view");
  const rendered = await renderInvoicePdf(id);
  if (!rendered) return new Response("Not found", { status: 404 });

  const download = new URL(request.url).searchParams.get("download") === "1";
  if (download) await recordEvent(id, dbUser.id, "pdf_downloaded");

  return new Response(new Uint8Array(rendered.buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${rendered.invoice.number}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
      ...(rendered.missingPhotos ? { "X-Missing-Photos": String(rendered.missingPhotos) } : {}),
    },
  });
}
