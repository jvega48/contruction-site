import { z } from "zod";

// Client-safe (no database imports): used by the admin photo manager and the public pages.

/** What a photo shows. Order is the order used on screens. */
export const PHOTO_CATEGORIES = ["BEFORE", "AFTER", "DURING", "OTHER"] as const;
export type PhotoCategoryValue = (typeof PHOTO_CATEGORIES)[number];

export const PHOTO_CATEGORY_LABEL: Record<PhotoCategoryValue, string> = {
  BEFORE: "Before",
  AFTER: "After",
  DURING: "During construction",
  OTHER: "Other",
};

export const photoCategorySchema = z.enum(PHOTO_CATEGORIES);

/** File types staff may pick. The browser converts every one to JPEG before upload. */
export const ACCEPTED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const ACCEPTED_PHOTO_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

/** Largest original the browser will try to shrink (must match compress-image.ts). */
export const MAX_ORIGINAL_BYTES = 30 * 1024 * 1024;

/** Why a picked file cannot be uploaded, or null if it can. */
export function photoFileProblem(file: { name: string; type: string; size: number }): string | null {
  if (file.size === 0) return `${file.name} is empty.`;
  const typeOk = (ACCEPTED_PHOTO_TYPES as readonly string[]).includes(file.type.toLowerCase());
  const extOk = ACCEPTED_PHOTO_EXTENSIONS.test(file.name);
  if (!typeOk && !(file.type === "" && extOk)) return `${file.name} is not a JPEG, PNG or WebP image.`;
  if (file.size > MAX_ORIGINAL_BYTES) return `${file.name} is larger than 30 MB.`;
  return null;
}
