"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireInvoicing } from "@/lib/invoicing/session";
import { can } from "@/lib/invoicing/permissions";
import { removeFile } from "@/lib/invoicing/storage";
import { photoCategorySchema, projectSchema, publishProblems, uniqueSlug } from "@/lib/projects/service";

export type ProjectActionResult = { ok: true; id?: string } | { error: string; fieldErrors?: Record<string, string> };

function refresh(id?: string, slug?: string | null) {
  revalidatePath("/admin/projects");
  revalidatePath("/admin/projects/gallery");
  if (id) revalidatePath(`/admin/projects/${id}`);
  revalidatePath("/portfolio");
  if (slug) revalidatePath(`/portfolio/${slug}`);
  revalidatePath("/sitemap.xml");
}

/** Create (no id) or update a project's details. Never changes its gallery status. */
export async function saveProject(id: string | null, raw: unknown): Promise<ProjectActionResult> {
  const { dbUser } = await requireInvoicing("projects.edit");
  const parsed = projectSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { error: "Check the highlighted fields.", fieldErrors };
  }
  const input = parsed.data;
  if (input.clientId) {
    const client = await prisma.client.findUnique({ where: { id: input.clientId }, select: { id: true } });
    if (!client) return { error: "That customer no longer exists.", fieldErrors: { clientId: "Choose a customer from the list." } };
  }
  const data = {
    name: input.name,
    category: input.category,
    summary: input.summary,
    description: input.description,
    location: input.location,
    completionDate: input.completionDate,
    scopeOfWork: input.scopeOfWork,
    materialsUsed: input.materialsUsed,
    internalNotes: input.internalNotes,
    reference: input.reference,
    clientId: input.clientId,
    address: input.address,
    budget: input.budget,
    updatedById: dbUser.id,
  };

  if (!id) {
    const project = await prisma.project.create({
      data: { ...data, galleryStatus: "DRAFT", slug: await uniqueSlug(input.name), createdById: dbUser.id },
    });
    refresh(project.id);
    return { ok: true, id: project.id };
  }

  const existing = await prisma.project.findUnique({ where: { id }, select: { id: true, slug: true, galleryStatus: true } });
  if (!existing) return { error: "Project not found." };
  // A published project keeps its address (links people may have shared); others follow the title.
  const slug = existing.galleryStatus === "PUBLISHED" && existing.slug ? existing.slug : await uniqueSlug(input.name, id);
  if (existing.galleryStatus === "PUBLISHED" && !input.summary) {
    return { error: "A published project needs a short summary. Unpublish it first to remove it.", fieldErrors: { summary: "Required while published." } };
  }
  await prisma.project.update({ where: { id }, data: { ...data, slug } });
  refresh(id, existing.slug);
  if (slug !== existing.slug) refresh(id, slug);
  return { ok: true, id };
}

const statusChange = z.enum(["DRAFT", "COMPLETED", "PUBLISHED", "ARCHIVED"]);

/** Move a project between Draft, Completed, Published and Archived. Nothing is deleted. */
export async function setGalleryStatus(id: string, rawStatus: unknown): Promise<ProjectActionResult> {
  const status = statusChange.safeParse(rawStatus);
  if (!status.success) return { error: "Unknown status." };
  const { dbUser } = await requireInvoicing("projects.edit");
  const project = await prisma.project.findUnique({
    where: { id },
    select: { id: true, name: true, summary: true, slug: true, galleryStatus: true, photos: { select: { showOnSite: true } } },
  });
  if (!project) return { error: "Project not found." };
  // Anything that enters or leaves Published or Archived changes what the
  // public sees (or restores a hidden project), so it needs publish rights.
  const sensitive = (s: string) => s === "PUBLISHED" || s === "ARCHIVED";
  if ((sensitive(status.data) || sensitive(project.galleryStatus)) && !can(dbUser.role, "projects.publish")) {
    return { error: "Only an administrator or office manager can publish, unpublish, archive or restore projects." };
  }
  if (status.data === "PUBLISHED") {
    const problems = publishProblems(project);
    if (problems.length) return { error: `Before publishing, add ${problems.join(", ")}.` };
  }
  const slug = project.slug ?? (await uniqueSlug(project.name, project.id));
  await prisma.project.update({
    where: { id },
    data: {
      galleryStatus: status.data,
      slug,
      updatedById: dbUser.id,
      ...(status.data === "PUBLISHED" ? { publishedAt: new Date(), archivedAt: null } : {}),
      ...(status.data === "ARCHIVED" ? { archivedAt: new Date() } : {}),
      ...(status.data === "DRAFT" || status.data === "COMPLETED" ? { archivedAt: null } : {}),
    },
  });
  refresh(id, slug);
  return { ok: true, id };
}

const photoSchema = z.object({
  caption: z.string().trim().max(300).transform((v) => v || null),
  description: z.string().trim().max(1000).transform((v) => v || null),
  showOnSite: z.boolean(),
  category: photoCategorySchema.optional(),
});

export async function updateProjectPhoto(photoId: string, raw: unknown): Promise<ProjectActionResult> {
  const { dbUser } = await requireInvoicing("projects.edit");
  const parsed = photoSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      error: parsed.error.issues.some((i) => i.path[0] === "category")
        ? "Choose Before, After, During construction or Other."
        : "Captions are limited to 300 characters and descriptions to 1,000.",
    };
  }
  const photo = await prisma.projectPhoto.findUnique({
    where: { id: photoId },
    include: { project: { select: { id: true, slug: true, galleryStatus: true, photos: { select: { id: true, showOnSite: true } } } } },
  });
  if (!photo) return { error: "Photo not found." };
  if (photo.project.galleryStatus === "PUBLISHED" && !parsed.data.showOnSite) {
    const stillShown = photo.project.photos.some((p) => p.id !== photoId && p.showOnSite);
    if (!stillShown) return { error: "A published project needs at least one photo on the website." };
  }
  await prisma.$transaction([
    prisma.projectPhoto.update({ where: { id: photoId }, data: parsed.data }),
    prisma.project.update({ where: { id: photo.projectId }, data: { updatedById: dbUser.id } }),
  ]);
  refresh(photo.projectId, photo.project.slug);
  return { ok: true };
}

export async function setCoverPhoto(photoId: string): Promise<ProjectActionResult> {
  await requireInvoicing("projects.edit");
  const photo = await prisma.projectPhoto.findUnique({ where: { id: photoId }, include: { project: { select: { slug: true } } } });
  if (!photo) return { error: "Photo not found." };
  await prisma.$transaction([
    prisma.projectPhoto.updateMany({ where: { projectId: photo.projectId, isCover: true }, data: { isCover: false } }),
    prisma.projectPhoto.update({ where: { id: photoId }, data: { isCover: true, showOnSite: true } }),
  ]);
  refresh(photo.projectId, photo.project.slug);
  return { ok: true };
}

export async function reorderProjectPhotos(projectId: string, ids: string[]): Promise<ProjectActionResult> {
  await requireInvoicing("projects.edit");
  const own = await prisma.projectPhoto.findMany({ where: { projectId }, select: { id: true } });
  const set = new Set(own.map((p) => p.id));
  if (!Array.isArray(ids) || ids.length !== set.size || ids.some((i) => !set.has(i))) return { error: "Reload the page and try again." };
  await prisma.$transaction(ids.map((id, position) => prisma.projectPhoto.update({ where: { id }, data: { position } })));
  const project = await prisma.project.findUnique({ where: { id: projectId }, select: { slug: true } });
  refresh(projectId, project?.slug);
  return { ok: true };
}

export async function deleteProjectPhoto(photoId: string): Promise<ProjectActionResult> {
  await requireInvoicing("projects.edit");
  const photo = await prisma.projectPhoto.findUnique({
    where: { id: photoId },
    include: { project: { select: { slug: true, galleryStatus: true, photos: { select: { id: true, showOnSite: true } } } } },
  });
  if (!photo) return { error: "Photo not found." };
  if (photo.project.galleryStatus === "PUBLISHED" && !photo.project.photos.some((p) => p.id !== photoId && p.showOnSite)) {
    return { error: "This is the last photo on the website. Add another or unpublish the project first." };
  }
  await prisma.$transaction(async (tx) => {
    await tx.projectPhoto.delete({ where: { id: photoId } });
    if (photo.isCover) {
      const next = await tx.projectPhoto.findFirst({ where: { projectId: photo.projectId }, orderBy: [{ showOnSite: "desc" }, { position: "asc" }] });
      if (next) await tx.projectPhoto.update({ where: { id: next.id }, data: { isCover: true } });
    }
  });
  await removeFile(photo.storagePath).catch((e) => console.error("[project-photo] storage delete failed", e));
  refresh(photo.projectId, photo.project.slug);
  return { ok: true };
}
