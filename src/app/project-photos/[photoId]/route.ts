import { prisma } from "@/lib/prisma";
import { getFile } from "@/lib/invoicing/storage";

/**
 * Public photo of a PUBLISHED project. Anything else (draft, archived,
 * unpublished, or a photo hidden from the website) is a 404, so private
 * photos can't be reached by guessing an id.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ photoId: string }> }) {
  const { photoId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(photoId)) return new Response("Not found", { status: 404 });
  const photo = await prisma.projectPhoto
    .findFirst({
      where: { id: photoId, showOnSite: true, project: { galleryStatus: "PUBLISHED" } },
      select: { storagePath: true, contentType: true },
    })
    .catch((e) => {
      console.error("[project-photo] lookup failed", e);
      return null;
    });
  if (!photo) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  try {
    const bytes = await getFile(photo.storagePath);
    return new Response(Buffer.from(bytes), {
      headers: {
        "Content-Type": photo.contentType,
        // Browser cache only (no shared CDN cache) and short, so unpublishing takes effect within a minute.
        "Cache-Control": "public, max-age=60",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    console.error("[project-photo] read failed", e);
    return new Response("Photo unavailable", { status: 502 });
  }
}
