import Link from "next/link";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireInvoicingPage } from "@/lib/invoicing/session";
import { publicProjectSelect, staffPhotoUrl } from "@/lib/projects/service";
import { ProjectShowcase } from "@/components/projects/project-showcase";
import { GALLERY_STATUS_LABEL } from "@/lib/projects/service";
import { cookies } from "next/headers";
import { LanguageProvider } from "@/components/projects/language";
import { LANG_COOKIE, parseLang } from "@/lib/projects/i18n";

export const metadata: Metadata = { title: "Preview project", robots: { index: false, follow: false } };

/** Exactly what visitors will see, built from the same public-only fields. */
export default async function PreviewProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireInvoicingPage("projects.view");
  const project = await prisma.project.findUnique({ where: { id }, select: { ...publicProjectSelect, galleryStatus: true } });
  if (!project) notFound();
  return (
    <div className="-m-4 sm:-m-6 lg:-m-10">
      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900">
        <span>
          <strong>Preview.</strong>{" "}
          {project.galleryStatus === "PUBLISHED"
            ? "This project is live on the website."
            : `Status: ${GALLERY_STATUS_LABEL[project.galleryStatus]}. Visitors can’t see this yet.`}
        </span>
        <Link href={`/admin/projects/${project.id}`} className="font-semibold underline">
          Back to project
        </Link>
      </div>
      <div className="bg-background">
        <LanguageProvider initial={parseLang((await cookies()).get(LANG_COOKIE)?.value)}>
          <ProjectShowcase project={project} photoUrl={staffPhotoUrl} backHref={`/admin/projects/${project.id}`} />
        </LanguageProvider>
      </div>
    </div>
  );
}
