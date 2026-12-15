import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { can } from "@/lib/invoicing/permissions";
import { getAdminSession } from "@/lib/admin-auth";
import { MAX_UPLOAD_BYTES, putFile, sniffImage, storageDriver, STORAGE_NOT_CONFIGURED } from "@/lib/invoicing/storage";

export const maxDuration = 30;
const MAX_PHOTOS = 40;

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Upload one photo (multipart field "file", optional "caption"). The browser has already resized it. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { dbUser } = await getAdminSession();
  if (!can(dbUser.role, "invoices.edit")) return json({ error: "Not allowed." }, 403);
  if (!storageDriver()) return json({ error: STORAGE_NOT_CONFIGURED }, 503);

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_UPLOAD_BYTES + 64 * 1024) return json({ error: "That photo is too large (4 MB max)." }, 413);

  const invoice = await prisma.invoice.findUnique({
    where: { id },
    select: { id: true, status: true, _count: { select: { attachments: true } } },
  });
  if (!invoice) return json({ error: "Invoice not found." }, 404);
  if (invoice.status === "VOID") return json({ error: "This invoice is void." }, 409);
  if (invoice._count.attachments >= MAX_PHOTOS) return json({ error: `An invoice can have at most ${MAX_PHOTOS} photos.` }, 409);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "The upload could not be read. Try again." }, 400);
  }
  const file = form.get("file");
  if (!(file instanceof File)) return json({ error: "Choose a photo to upload." }, 400);
  if (file.size === 0) return json({ error: "That file is empty." }, 400);
  if (file.size > MAX_UPLOAD_BYTES) return json({ error: "That photo is too large (4 MB max)." }, 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) return json({ error: "Only JPEG and PNG photos can be attached." }, 415);

  const caption = String(form.get("caption") ?? "").trim().slice(0, 300) || null;
  const storagePath = `invoices/${invoice.id}/${randomUUID()}.${kind.ext}`;
  await putFile(storagePath, bytes, kind.type);

  const attachment = await prisma.$transaction(async (tx) => {
    const a = await tx.invoiceAttachment.create({
      data: {
        invoiceId: invoice.id,
        storagePath,
        fileName: (file.name || `photo.${kind.ext}`).slice(0, 200),
        contentType: kind.type,
        sizeBytes: bytes.length,
        width: kind.width ?? null,
        height: kind.height ?? null,
        caption,
        position: invoice._count.attachments,
        showOnInvoice: false,
        uploadedById: dbUser.id,
      },
    });
    await tx.invoiceEvent.create({
      data: { invoiceId: invoice.id, userId: dbUser.id, type: "photo_added", message: a.fileName },
    });
    return a;
  });

  return json({
    attachment: {
      id: attachment.id,
      fileName: attachment.fileName,
      caption: attachment.caption,
      showOnInvoice: attachment.showOnInvoice,
      lineItemId: attachment.lineItemId,
      sizeBytes: attachment.sizeBytes,
      width: attachment.width,
      height: attachment.height,
    },
  });
}
