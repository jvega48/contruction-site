import { prisma } from "@/lib/prisma";
import { getFile, sniffImage } from "@/lib/invoicing/storage";
import { requireInvoicingPage } from "@/lib/invoicing/session";

export async function GET(_request: Request, { params }: { params: Promise<{ branchId: string }> }) {
  const { branchId } = await params;
  await requireInvoicingPage("invoices.view");
  const branch = await prisma.companyBranch.findUnique({ where: { id: branchId } });
  if (!branch?.logoPath) return new Response("Not found", { status: 404 });
  try {
    const bytes = await getFile(branch.logoPath);
    const kind = sniffImage(bytes);
    return new Response(new Uint8Array(bytes), {
      headers: { "Content-Type": kind?.type ?? "application/octet-stream", "Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
