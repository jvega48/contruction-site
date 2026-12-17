import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import type { GalleryStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";

export const GALLERY_STATUSES = ["DRAFT", "COMPLETED", "PUBLISHED", "ARCHIVED"] as const;

export const GALLERY_STATUS_LABEL: Record<GalleryStatus, string> = {
  DRAFT: "Draft",
  COMPLETED: "Completed",
  PUBLISHED: "Published",
  ARCHIVED: "Archived",
};

/** Suggested project types (stored in Project.category); staff may type another. */
export const PROJECT_CATEGORIES = [
  "Residential",
  "Commercial",
  "Roofing",
  "Remodeling",
  "Renovation",
  "New Construction",
  "Concrete",
  "Industrial",
  "Repairs",
  "Other",
] as const;

export * from "./photo-categories";

export const MAX_PROJECT_PHOTOS = 60;

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters.`)
    .transform((v) => (v === "" ? null : v));

const dateOrNull = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Use a valid date.")
  .transform((v) => (v ? new Date(`${v}T12:00:00Z`) : null));

const moneyOrZero = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{1,12}(\.\d{1,2})?$/.test(v.replace(/,/g, "")), "Enter an amount like 12500 or 12500.00.")
  .transform((v) => (v ? v.replace(/,/g, "") : "0"));

export const projectSchema = z.object({
  name: z.string().trim().min(2, "Give the project a title.").max(160),
  category: text(60),
  summary: text(300),
  description: text(8000),
  location: text(120),
  completionDate: dateOrNull,
  scopeOfWork: text(4000),
  materialsUsed: text(2000),
  internalNotes: text(4000),
  reference: text(120),
  clientId: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v))
    .refine((v) => v === null || z.string().uuid().safeParse(v).success, "Choose a customer from the list."),
  address: text(500),
  budget: moneyOrZero,
});
export type ProjectInput = z.infer<typeof projectSchema>;

/** URL-safe, readable slug: "Kitchen Remodel — Anaheim" → "kitchen-remodel-anaheim". */
export function slugify(value: string): string {
  const s = value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
  return s || "project";
}

/** A slug no other project uses (keeps the project's own slug if it has one). */
export async function uniqueSlug(base: string, projectId?: string): Promise<string> {
  const root = slugify(base);
  for (let n = 1; n < 500; n++) {
    const candidate = n === 1 ? root : `${root}-${n}`;
    const taken = await prisma.project.findFirst({
      where: { slug: candidate, ...(projectId ? { NOT: { id: projectId } } : {}) },
      select: { id: true },
    });
    if (!taken) return candidate;
  }
  return `${root}-${Date.now()}`;
}

/** What a project needs before it can go on the public website. */
export function publishProblems(p: {
  name: string;
  summary: string | null;
  photos: { showOnSite: boolean }[];
}): string[] {
  const problems: string[] = [];
  if (!p.name.trim()) problems.push("a title");
  if (!p.summary?.trim()) problems.push("a short summary");
  if (!p.photos.some((ph) => ph.showOnSite)) problems.push("at least one photo shown on the website");
  return problems;
}

/**
 * The ONLY project fields that may leave the server for public pages. No
 * customer, address, reference, internal notes, budget or invoice data.
 */
export const publicProjectSelect = {
  id: true,
  slug: true,
  name: true,
  category: true,
  summary: true,
  description: true,
  location: true,
  completionDate: true,
  scopeOfWork: true,
  materialsUsed: true,
  publishedAt: true,
  photos: {
    where: { showOnSite: true },
    orderBy: [{ isCover: "desc" }, { position: "asc" }],
    select: { id: true, caption: true, description: true, category: true, width: true, height: true, isCover: true },
  },
} satisfies Prisma.ProjectSelect;

export type PublicProject = Prisma.ProjectGetPayload<{ select: typeof publicProjectSelect }>;

export function publicPhotoUrl(photoId: string) {
  return `/project-photos/${photoId}`;
}

export function staffPhotoUrl(photoId: string) {
  return `/admin/projects/photos/${photoId}`;
}

export async function getPublishedProjects(category?: string) {
  return prisma.project.findMany({
    where: {
      galleryStatus: "PUBLISHED",
      slug: { not: null },
      ...(category ? { category: { equals: category, mode: "insensitive" } } : {}),
    },
    orderBy: [{ completionDate: { sort: "desc", nulls: "last" } }, { publishedAt: "desc" }],
    select: publicProjectSelect,
  });
}

export async function getPublishedProject(slug: string) {
  return prisma.project.findFirst({
    where: { slug, galleryStatus: "PUBLISHED" },
    select: publicProjectSelect,
  });
}

export async function getPublishedCategories(): Promise<string[]> {
  const rows = await prisma.project.findMany({
    where: { galleryStatus: "PUBLISHED", category: { not: null } },
    select: { category: true },
    distinct: ["category"],
    orderBy: { category: "asc" },
  });
  return rows.map((r) => r.category!).filter(Boolean);
}

export function formatCompletion(d: Date | null): string | null {
  if (!d) return null;
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(d);
}

/** Suggested categories plus any already in use. */
export async function projectCategories(): Promise<string[]> {
  const used = await prisma.project.findMany({ where: { category: { not: null } }, distinct: ["category"], select: { category: true } });
  return [...new Set([...PROJECT_CATEGORIES, ...used.map((u) => u.category!)])];
}
