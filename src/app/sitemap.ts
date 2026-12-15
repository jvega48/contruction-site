import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";
import { prisma } from "@/lib/prisma";

// Built per request so newly published projects appear. If the database is
// unreachable (e.g. a CI build with a placeholder DATABASE_URL), the static
// pages are still listed.
export const dynamic = "force-dynamic";

const pages: { path: string; changeFrequency: "weekly" | "monthly"; priority: number }[] = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/portfolio", changeFrequency: "weekly", priority: 0.9 },
  { path: "/about", changeFrequency: "monthly", priority: 0.7 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.8 },
  { path: "/careers", changeFrequency: "monthly", priority: 0.5 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = pages.map(({ path, changeFrequency, priority }) => ({
    url: absoluteUrl(path),
    changeFrequency,
    priority,
  }));
  try {
    const projects = await prisma.project.findMany({
      where: { galleryStatus: "PUBLISHED", slug: { not: null } },
      select: { slug: true, updatedAt: true },
    });
    for (const p of projects) {
      entries.push({ url: absoluteUrl(`/portfolio/${p.slug}`), lastModified: p.updatedAt, changeFrequency: "monthly", priority: 0.7 });
    }
  } catch {
    // database unavailable: static pages only
  }
  return entries;
}
