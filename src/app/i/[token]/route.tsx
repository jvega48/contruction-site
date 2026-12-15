import { prisma } from "@/lib/prisma";
import { renderInvoicePdf } from "@/lib/invoicing/render";
import { recordEvent } from "@/lib/invoicing/service";

export const maxDuration = 60;

/**
 * Private share link for one invoice's customer copy. The token is 192 bits
 * of randomness, is not listed or indexed anywhere, and stops working when
 * revoked or when the invoice is voided. Drafts are never shared.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const notFound = () => new Response("This invoice link is not valid.", { status: 404, headers: { "X-Robots-Tag": "noindex" } });
  if (!/^[A-Za-z0-9_-]{32}$/.test(token)) return notFound();
  const inv = await prisma.invoice.findUnique({ where: { shareToken: token }, select: { id: true, status: true } });
  if (!inv || inv.status === "DRAFT" || inv.status === "VOID") return notFound();

  const rendered = await renderInvoicePdf(inv.id);
  if (!rendered) return notFound();
  await recordEvent(inv.id, null, "share_link_opened");

  return new Response(new Uint8Array(rendered.buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${rendered.invoice.number}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "Referrer-Policy": "no-referrer",
    },
  });
}
