import { notFound } from "next/navigation";
import { Metadata } from "next";
import { ProjectShowcase } from "@/components/projects/project-showcase";
import { getPublishedProject, publicPhotoUrl } from "@/lib/projects/service";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublishedProject(slug).catch(() => null);
  if (!project) return { title: "Project not found", robots: { index: false } };
  const cover = project.photos[0];
  return {
    title: project.name,
    description: project.summary ?? undefined,
    alternates: { canonical: `/portfolio/${project.slug}` },
    openGraph: cover ? { images: [{ url: publicPhotoUrl(cover.id) }] } : undefined,
  };
}

export default async function PublicProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,90}$/.test(slug)) notFound();
  const project = await getPublishedProject(slug).catch((e) => {
    console.error("portfolio detail: could not load project", e);
    return null;
  });
  if (!project) notFound();
  return <ProjectShowcase project={project} photoUrl={publicPhotoUrl} />;
}
