import Link from "next/link";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { ArrowLeft, ExternalLink, Eye, Lock, Pencil } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/admin-i18n/server";
import { requireInvoicingPage } from "@/lib/invoicing/session";
import { can } from "@/lib/invoicing/permissions";
import { effectiveStatus } from "@/lib/invoicing/service";
import { formatCents, toCents } from "@/lib/invoicing/money";
import { BtnLink, fmtDate, fmtDateTime, Notice, Panel, StatusBadge } from "@/components/invoicing/ui";
import { MAX_PROJECT_PHOTOS, publishProblems } from "@/lib/projects/service";
import { flags } from "@/lib/flags";
import { GalleryBadge } from "../gallery-badge";
import { categoryLabel } from "../category-label";
import { GalleryControls } from "./gallery-controls";
import { ProjectPhotos } from "./project-photos";
import { ProjectStatusSelect } from "./project-status-select";
import { TaskBoard } from "./task-board";
import { DailyLogForm } from "./daily-log-form";
import { ChangeOrders } from "./change-orders";
import { AiSummary } from "./ai-summary";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const { t } = await getT();
  const project = await prisma.project.findUnique({ where: { id }, select: { name: true } });
  return { title: project?.name ?? t("Project") };
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-line text-sm">{children || <span className="text-muted-foreground">—</span>}</dd>
    </div>
  );
}

export default async function AdminProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { id } = await params;
  const { saved } = await searchParams;
  const { dbUser } = await requireInvoicingPage("projects.view");
  const { t, lang } = await getT();
  const canEdit = can(dbUser.role, "projects.edit");
  const canPublish = can(dbUser.role, "projects.publish");
  const canSeeInvoices = can(dbUser.role, "invoices.view");

  const [project, employees] = await Promise.all([
    prisma.project.findUnique({
      where: { id },
      include: {
        client: true,
        manager: true,
        createdBy: { select: { fullName: true } },
        updatedBy: { select: { fullName: true } },
        photos: { orderBy: [{ position: "asc" }, { createdAt: "asc" }] },
        invoices: canSeeInvoices
          ? { orderBy: { invoiceDate: "desc" }, select: { id: true, number: true, status: true, dueDate: true, invoiceDate: true, total: true, amountPaid: true } }
          : false,
        tasks: { orderBy: { order: "asc" }, include: { assignee: true } },
        dailyLogs: { orderBy: { logDate: "desc" }, take: 10 },
        changeOrders: { orderBy: { createdAt: "desc" } },
      },
    }),
    prisma.user.findMany({
      where: { role: { in: ["FOREMAN", "EMPLOYEE", "PROJECT_MANAGER"] } },
      select: { id: true, fullName: true },
      orderBy: { fullName: "asc" },
    }),
  ]);
  if (!project) notFound();

  const problems = publishProblems(project);
  const customer = project.client
    ? project.client.customerType === "BUSINESS" && project.client.companyName
      ? project.client.companyName
      : project.client.contactName
    : null;
  const invoices = project.invoices ?? [];
  const invoiced = invoices.filter((i) => i.status !== "DRAFT" && i.status !== "VOID");
  const totalInvoiced = invoiced.reduce((a, i) => a + toCents(i.total.toString()), BigInt(0));
  const totalPaid = invoiced.reduce((a, i) => a + toCents(i.amountPaid.toString()), BigInt(0));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link href="/admin/projects" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {t("Projects")}
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold">{project.name}</h1>
            <GalleryBadge status={project.galleryStatus} />
          </div>
          <p className="text-sm text-muted-foreground">
            {[categoryLabel(t, project.category), project.location].filter(Boolean).join(" · ") || t("No category or location yet")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit && (
            <BtnLink href={`/admin/projects/${project.id}/edit`}>
              <Pencil /> {t("Edit")}
            </BtnLink>
          )}
          <BtnLink href={`/admin/projects/${project.id}/preview`}>
            <Eye /> {t("Preview")}
          </BtnLink>
          {project.galleryStatus === "PUBLISHED" && project.slug && (
            <BtnLink href={`/portfolio/${project.slug}`} target="_blank">
              <ExternalLink /> {t("View live")}
            </BtnLink>
          )}
        </div>
      </div>

      {saved && <Notice tone="ok">{t("Project saved.")}</Notice>}

      <Panel
        title={t("Website")}
        description={
          project.galleryStatus === "PUBLISHED"
            ? project.publishedAt
              ? t("Public at {path} since {date}.", { path: `/portfolio/${project.slug}`, date: fmtDate(project.publishedAt, lang) })
              : t("Public at {path}.", { path: `/portfolio/${project.slug}` })
            : project.galleryStatus === "ARCHIVED"
              ? t("Archived: hidden from the website and from the default project list. Nothing was deleted.")
              : t("Private: not on the website.")
        }
        actions={<GalleryControls projectId={project.id} status={project.galleryStatus} canEdit={canEdit} canPublish={canPublish} />}
      >
        {project.galleryStatus !== "PUBLISHED" && problems.length > 0 && (
          <p className="text-sm text-muted-foreground">{t("Before it can be published, add {items}.", { items: t(problems.join(", ")) })}</p>
        )}
        {!canPublish && <p className="text-sm text-muted-foreground">{t("Publishing is done by an administrator or office manager.")}</p>}
        <p className="mt-2 text-xs text-muted-foreground">
          {project.createdBy
            ? t("Created {date} by {name}", { date: fmtDateTime(project.createdAt, lang), name: project.createdBy.fullName })
            : t("Created {date}", { date: fmtDateTime(project.createdAt, lang) })}{" "}
          ·{" "}
          {project.updatedBy
            ? t("Last updated {date} by {name}", { date: fmtDateTime(project.updatedAt, lang), name: project.updatedBy.fullName })
            : t("Last updated {date}", { date: fmtDateTime(project.updatedAt, lang) })}
        </p>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={t("Public details")}>
          <dl className="space-y-3">
            <Detail label={t("Summary")}>{project.summary}</Detail>
            <Detail label={t("Completion date")}>{project.completionDate ? fmtDate(project.completionDate, lang) : null}</Detail>
            <Detail label={t("Description")}>{project.description}</Detail>
            <Detail label={t("Scope of work")}>{project.scopeOfWork}</Detail>
            <Detail label={t("Materials or services")}>{project.materialsUsed}</Detail>
          </dl>
        </Panel>
        <Panel
          title={
            <span className="inline-flex items-center gap-2">
              <Lock className="size-4" /> {t("Private details")}
            </span>
          }
          description={t("Staff only. Never on the website.")}
          className="border-amber-300/70 bg-amber-50/40 dark:bg-amber-950/20"
        >
          <dl className="space-y-3">
            <Detail label={t("Customer")}>
              {project.client ? (
                <Link href={`/admin/customers/${project.client.id}`} className="font-medium underline-offset-4 hover:underline">
                  {customer}
                </Link>
              ) : null}
            </Detail>
            <Detail label={t("Reference")}>{project.reference}</Detail>
            <Detail label={t("Job-site address")}>{project.address}</Detail>
            <Detail label={t("Internal notes")}>{project.internalNotes}</Detail>
          </dl>
        </Panel>
      </div>

      <Panel
        title={t("Photos ({n})", { n: project.photos.length })}
        description={t("Label every photo Before, After, During construction or Other. Before and After photos are shown side by side on the website. The cover photo leads the gallery card. Photos marked Private stay staff-only.")}
      >
        <ProjectPhotos
          projectId={project.id}
          canEdit={canEdit}
          maxPhotos={MAX_PROJECT_PHOTOS}
          initial={project.photos.map((p) => ({
            id: p.id,
            fileName: p.fileName,
            caption: p.caption,
            description: p.description,
            category: p.category,
            isCover: p.isCover,
            showOnSite: p.showOnSite,
            sizeBytes: p.sizeBytes,
            width: p.width,
            height: p.height,
            version: p.updatedAt.getTime(),
          }))}
        />
      </Panel>

      {canSeeInvoices && (
        <Panel
          title={t("Invoices ({n})", { n: invoices.length })}
          description={
            invoices.length
              ? t("Invoiced {total} · paid {paid} · balance {balance} (finalised invoices only). Staff only.", {
                  total: formatCents(totalInvoiced),
                  paid: formatCents(totalPaid),
                  balance: formatCents(totalInvoiced - totalPaid),
                })
              : t("Link an invoice to this project from the invoice’s page.")
          }
          actions={
            <BtnLink href={`/admin/invoices/history?project=${project.id}`} className="min-h-9">
              {t("Search in history")}
            </BtnLink>
          }
        >
          {invoices.length > 0 && (
            <ul className="divide-y rounded-lg border">
              {invoices.map((inv) => {
                const balance = toCents(inv.total.toString()) - toCents(inv.amountPaid.toString());
                return (
                  <li key={inv.id}>
                    <Link href={`/admin/invoices/${inv.id}`} className="flex flex-wrap items-center justify-between gap-2 p-3 hover:bg-muted/50">
                      <span className="flex items-center gap-2">
                        <span className="font-semibold text-secondary">{inv.number}</span>
                        <StatusBadge status={effectiveStatus(inv)} />
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {fmtDate(inv.invoiceDate, lang)} · {formatCents(toCents(inv.total.toString()))}
                        {inv.status !== "DRAFT" && inv.status !== "VOID" ? ` · ${t("balance {amount}", { amount: formatCents(balance) })}` : ""}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      )}

      <section className="space-y-6 border-t pt-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">{t("Job tracking")}</h2>
            <p className="text-sm text-muted-foreground">
              {t("Manager: {name}", { name: project.manager?.fullName ?? t("Unassigned") })}
              {Number(project.budget) > 0 ? ` · ${t("Budget {amount}", { amount: formatCents(toCents(project.budget.toString())) })}` : ""}
              {Number(project.spent) > 0 ? ` · ${t("Spent {amount}", { amount: formatCents(toCents(project.spent.toString())) })}` : ""}
            </p>
          </div>
          {canEdit && <ProjectStatusSelect projectId={project.id} status={project.status} />}
        </div>

        {flags.aiFeatures && canEdit && <AiSummary projectId={project.id} />}

        <div>
          <h3 className="mb-3 font-semibold">{t("Tasks")}</h3>
          <TaskBoard projectId={project.id} tasks={project.tasks} assignees={employees} />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div>
            <h3 className="mb-3 font-semibold">{t("Daily logs")}</h3>
            {canEdit && <DailyLogForm projectId={project.id} />}
            <div className="mt-3 space-y-2">
              {project.dailyLogs.length === 0 && <p className="text-sm text-muted-foreground">{t("No daily logs.")}</p>}
              {project.dailyLogs.map((log) => (
                <div key={log.id} className="rounded-lg border bg-card p-3 text-sm">
                  <p className="text-xs text-muted-foreground">
                    {fmtDate(log.logDate, lang)} {log.weather ? `· ${log.weather}` : ""}
                  </p>
                  <p className="mt-1">{log.notes}</p>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h3 className="mb-3 font-semibold">{t("Change orders")}</h3>
            <ChangeOrders projectId={project.id} changeOrders={project.changeOrders.map((c) => ({ id: c.id, description: c.description, amount: Number(c.amount), approved: c.approved }))} />
          </div>
        </div>
      </section>
    </div>
  );
}
