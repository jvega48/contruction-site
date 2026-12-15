import { prisma } from "@/lib/prisma";
import { getFile } from "@/lib/invoicing/storage";
import { requireInvoicingPage } from "@/lib/invoicing/session";

/** Streams a private invoice photo to signed-in staff only. */
export async function GET(_request: Request, { params }: { params: Promise<{ attachmentId: string }> }) {
  const { attachmentId } = await params;
  await requireInvoicingPage("invoices.view");
  const a = await prisma.invoiceAttachment.findUnique({ where: { id: attachmentId } });
  if (!a) return new Response("Not found", { status: 404 });
  try {
    const bytes = await getFile(a.storagePath);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": a.contentType,
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": `inline; filename="${a.fileName.replace(/[^\w.-]/g, "_")}"`,
      },
    });
  } catch {
    return new Response("File missing from storage", { status: 404 });
  }
}
