import Link from "next/link";
import { Metadata } from "next";
import { ArrowLeft, ExternalLink, ImageIcon } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/admin-i18n/server";
import { requireInvoicingPage } from "@/lib/invoicing/session";
import { can } from "@/lib/invoicing/permissions";
import { BtnLink, fmtDate, Panel } from "@/components/invoicing/ui";
import { publishProblems, staffPhotoUrl } from "@/lib/projects/service";
import { GalleryBadge } from "../gallery-badge";
import { GalleryControls } from "../[id]/gallery-controls";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Project gallery") };
}

/** What is on the public website, and what is ready to go on it. */
export default async function GalleryManagementPage() {
  const { dbUser } = await requireInvoicingPage("projects.view");
  const { t, lang } = await getT();
  const canEdit = can(dbUser.role, "projects.edit");
  const canPublish = can(dbUser.role, "projects.publish");
  const projects = await prisma.project.findMany({
    where: { galleryStatus: { in: ["PUBLISHED", "COMPLETED", "DRAFT"] } },
    orderBy: [{ galleryStatus: "desc" }, { updatedAt: "desc" }],
    include: {
      photos: { select: { id: true, isCover: true, showOnSite: true, updatedAt: true } },
    },
  });
  const published = projects.filter((p) => p.galleryStatus === "PUBLISHED");
  const ready = projects.filter((p) => p.galleryStatus !== "PUBLISHED" && publishProblems(p).length === 0);
  const notReady = projects.filter((p) => p.galleryStatus !== "PUBLISHED" && publishProblems(p).length > 0);

  const Row = ({ p }: { p: (typeof projects)[number] }) => {
    const cover = p.photos.find((ph) => ph.isCover) ?? p.photos[0];
    const problems = publishProblems(p);
    return (
      <li className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
        <Link href={`/admin/projects/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
          <span className="size-16 shrink-0 overflow-hidden rounded-lg bg-muted">
            {cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`${staffPhotoUrl(cover.id)}?v=${cover.updatedAt.getTime()}`} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full items-center justify-center text-muted-foreground"><ImageIcon className="size-5" /></span>
            )}
          </span>
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{p.name}</span>
              <GalleryBadge status={p.galleryStatus} />
            </span>
            <span className="block text-sm text-muted-foreground">
              {t("{n} website photo(s)", { n: p.photos.filter((ph) => ph.showOnSite).length })}
              {p.publishedAt && p.galleryStatus === "PUBLISHED" ? ` · ${t("published {date}", { date: fmtDate(p.publishedAt, lang) })}` : ""}
              {problems.length > 0 && p.galleryStatus !== "PUBLISHED" ? ` · ${t("needs {items}", { items: t(problems.join(", ")) })}` : ""}
            </span>
          </span>
        </Link>
        <div className="flex flex-wrap gap-2">
          {p.galleryStatus === "PUBLISHED" && p.slug && (
            <BtnLink href={`/portfolio/${p.slug}`} target="_blank" className="min-h-9">
              <ExternalLink /> {t("Live")}
            </BtnLink>
          )}
          <GalleryControls projectId={p.id} status={p.galleryStatus} canEdit={canEdit} canPublish={canPublish} />
        </div>
      </li>
    );
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link href="/admin/projects" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {t("Projects")}
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{t("Project gallery")}</h1>
          <p className="text-muted-foreground">{t("Manage what appears on the public Portfolio page.")}</p>
        </div>
        <BtnLink href="/portfolio" target="_blank">
          <ExternalLink /> {t("Open public gallery")}
        </BtnLink>
      </div>

      <Panel title={t("On the website ({n})", { n: published.length })}>
        {published.length ? <ul className="divide-y rounded-lg border">{published.map((p) => <Row key={p.id} p={p} />)}</ul> : <p className="text-sm text-muted-foreground">{t("Nothing is published yet. The public page shows a “not published yet” message.")}</p>}
      </Panel>
      <Panel title={t("Ready to publish ({n})", { n: ready.length })} description={t("Has a title, a summary and at least one website photo.")}>
        {ready.length ? <ul className="divide-y rounded-lg border">{ready.map((p) => <Row key={p.id} p={p} />)}</ul> : <p className="text-sm text-muted-foreground">{t("No projects are ready.")}</p>}
      </Panel>
      <Panel title={t("Still being prepared ({n})", { n: notReady.length })}>
        {notReady.length ? <ul className="divide-y rounded-lg border">{notReady.map((p) => <Row key={p.id} p={p} />)}</ul> : <p className="text-sm text-muted-foreground">{t("Nothing in progress.")}</p>}
      </Panel>
    </div>
  );
}
