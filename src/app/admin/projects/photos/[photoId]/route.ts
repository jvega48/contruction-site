import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import { can } from "@/lib/invoicing/permissions";
import { getFile } from "@/lib/invoicing/storage";

/** Any project photo, for signed-in staff who can view projects. */
export async function GET(_request: Request, { params }: { params: Promise<{ photoId: string }> }) {
  const { photoId } = await params;
  const { dbUser } = await getAdminSession();
  if (!can(dbUser.role, "projects.view")) return new Response("Not found", { status: 404 });
  if (!/^[0-9a-f-]{36}$/.test(photoId)) return new Response("Not found", { status: 404 });
  const photo = await prisma.projectPhoto.findUnique({ where: { id: photoId } });
  if (!photo) return new Response("Not found", { status: 404 });
  try {
    const bytes = await getFile(photo.storagePath);
    return new Response(Buffer.from(bytes), {
      headers: {
        "Content-Type": photo.contentType,
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    console.error("[project-photo] read failed", e);
    return new Response("Photo unavailable", { status: 502 });
  }
}
