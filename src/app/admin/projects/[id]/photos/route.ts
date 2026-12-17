import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import { can } from "@/lib/invoicing/permissions";
import { MAX_UPLOAD_BYTES, putFile, removeFile, sniffImage, storageDriver, STORAGE_NOT_CONFIGURED } from "@/lib/invoicing/storage";
import { MAX_PROJECT_PHOTOS, photoCategorySchema } from "@/lib/projects/service";

export const maxDuration = 30;

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * Upload one project photo (multipart "file", optional "caption"), or replace
 * an existing one with "replace=<photoId>". The browser has already resized it;
 * the server checks the real bytes again.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { dbUser } = await getAdminSession();
  if (!can(dbUser.role, "projects.edit")) return json({ error: "Not allowed." }, 403);
  if (!storageDriver()) return json({ error: STORAGE_NOT_CONFIGURED }, 503);

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_UPLOAD_BYTES + 64 * 1024) return json({ error: "That photo is too large (4 MB max)." }, 413);

  const project = await prisma.project.findUnique({
    where: { id },
    select: { id: true, slug: true, _count: { select: { photos: true } } },
  });
  if (!project) return json({ error: "Project not found." }, 404);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "The upload could not be read. Try again." }, 400);
  }
  const replaceId = String(form.get("replace") ?? "") || null;
  const existing = replaceId
    ? await prisma.projectPhoto.findFirst({ where: { id: replaceId, projectId: project.id } })
    : null;
  if (replaceId && !existing) return json({ error: "That photo is no longer on this project. Reload the page." }, 404);
  if (!existing && project._count.photos >= MAX_PROJECT_PHOTOS) {
    return json({ error: `A project can have at most ${MAX_PROJECT_PHOTOS} photos.` }, 409);
  }
  // Before / After / During / Other. Optional on upload (defaults to Other); a replaced photo keeps its own.
  const rawCategory = String(form.get("category") ?? "").trim();
  const category = rawCategory ? photoCategorySchema.safeParse(rawCategory) : null;
  if (category && !category.success) return json({ error: "Choose Before, After, During construction or Other." }, 400);

  const file = form.get("file");
  if (!(file instanceof File)) return json({ error: "Choose a photo to upload." }, 400);
  if (file.size === 0) return json({ error: "That file is empty." }, 400);
  if (file.size > MAX_UPLOAD_BYTES) return json({ error: "That photo is too large (4 MB max)." }, 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) return json({ error: "Only JPEG, PNG or WebP photos can be uploaded." }, 415);

  const storagePath = `projects/${project.id}/${randomUUID()}.${kind.ext}`;
  try {
    await putFile(storagePath, bytes, kind.type);
  } catch (e) {
    console.error("[project-photo] upload failed", e);
    return json({ error: "The photo could not be stored. Try again." }, 502);
  }

  const fileName = (file.name || `photo.${kind.ext}`).slice(0, 200);
  const data = {
    storagePath,
    fileName,
    contentType: kind.type,
    sizeBytes: bytes.length,
    width: kind.width ?? null,
    height: kind.height ?? null,
    uploadedById: dbUser.id,
  };

  let photo;
  try {
    if (existing) {
      photo = await prisma.projectPhoto.update({
        where: { id: existing.id },
        data: { ...data, ...(category?.success ? { category: category.data } : {}) },
      });
    } else {
      const caption = String(form.get("caption") ?? "").trim().slice(0, 300) || null;
      photo = await prisma.$transaction(async (tx) => {
        const hasCover = await tx.projectPhoto.count({ where: { projectId: project.id, isCover: true } });
        return tx.projectPhoto.create({
          data: {
            ...data,
            projectId: project.id,
            caption,
            category: category?.success ? category.data : "OTHER",
            position: project._count.photos,
            isCover: hasCover === 0,
          },
        });
      });
    }
    await prisma.project.update({ where: { id: project.id }, data: { updatedById: dbUser.id } });
  } catch (e) {
    await removeFile(storagePath).catch(() => {});
    console.error("[project-photo] save failed", e);
    return json({ error: "The photo could not be saved. Try again." }, 500);
  }
  if (existing) await removeFile(existing.storagePath).catch((e) => console.error("[project-photo] old file delete failed", e));

  revalidatePath(`/admin/projects/${project.id}`);
  if (project.slug) revalidatePath(`/portfolio/${project.slug}`);
  revalidatePath("/portfolio");

  return json({
    photo: {
      id: photo.id,
      fileName: photo.fileName,
      caption: photo.caption,
      description: photo.description,
      category: photo.category,
      isCover: photo.isCover,
      showOnSite: photo.showOnSite,
      sizeBytes: photo.sizeBytes,
      width: photo.width,
      height: photo.height,
      version: photo.updatedAt.getTime(),
    },
  });
}
