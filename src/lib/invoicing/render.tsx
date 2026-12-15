import { renderToBuffer } from "@react-pdf/renderer";
import { InvoicePdf, type InvoicePdfProps } from "@/lib/pdf/invoice-pdf";
import { getFile, sniffImage } from "./storage";
import { customerView, effectiveStatus, loadFullInvoice } from "./service";

async function loadImage(storagePath: string | null) {
  if (!storagePath) return null;
  try {
    const bytes = await getFile(storagePath);
    const kind = sniffImage(bytes);
    if (!kind) return null;
    return { data: Buffer.from(bytes), format: kind.ext };
  } catch (e) {
    console.error(`[invoice-pdf] could not load ${storagePath}:`, e instanceof Error ? e.message : e);
    return null;
  }
}

/**
 * Renders the customer copy of an invoice. Uses the issued snapshot for
 * finalised invoices, so the PDF never changes after issue except for the
 * payment status and balance.
 */
export async function renderInvoicePdf(invoiceId: string) {
  const inv = await loadFullInvoice(invoiceId);
  if (!inv) return null;
  const view = customerView(inv);
  const [logo, ...photos] = await Promise.all([
    loadImage(view.branch?.logoPath ?? null),
    ...view.photos.map((p) => loadImage(p.storagePath)),
  ]);
  const props: InvoicePdfProps = {
    invoice: view,
    status: effectiveStatus(inv),
    amountPaid: inv.amountPaid.toString(),
    logo,
    photos: view.photos.flatMap((p, i) =>
      photos[i] ? [{ ...photos[i]!, caption: p.caption, width: p.width, height: p.height }] : [],
    ),
  };
  const buffer = await renderToBuffer(<InvoicePdf {...props} />);
  return { buffer, invoice: inv, view, missingPhotos: view.photos.length - props.photos.length };
}
