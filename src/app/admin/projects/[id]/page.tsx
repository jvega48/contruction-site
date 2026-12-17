import Link from "next/link";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { ArrowLeft, ExternalLink, Eye, Lock, Pencil } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireInvoicingPage } from "@/lib/invoicing/session";
import { can } from "@/lib/invoicing/permissions";
import { effectiveStatus } from "@/lib/invoicing/service";
import { formatCents, toCents } from "@/lib/invoicing/money";
import { BtnLink, fmtDate, fmtDateTime, Notice, Panel, StatusBadge } from "@/components/invoicing/ui";
import { MAX_PROJECT_PHOTOS, publishProblems } from "@/lib/projects/service";
import { flags } from "@/lib/flags";
import { GalleryBadge } from "../gallery-badge";
import { GalleryControls } from "./gallery-controls";
import { ProjectPhotos } from "./project-photos";
import { ProjectStatusSelect } from "./project-status-select";
import { TaskBoard } from "./task-board";
import { DailyLogForm } from "./daily-log-form";
import { ChangeOrders } from "./change-orders";
import { AiSummary } from "./ai-summary";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const project = await prisma.project.findUnique({ where: { id }, select: { name: true } });
  return { title: project?.name ?? "Project" };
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
        <ArrowLeft className="size-4" /> Projects
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold">{project.name}</h1>
            <GalleryBadge status={project.galleryStatus} />
          </div>
          <p className="text-sm text-muted-foreground">
            {[project.category, project.location].filter(Boolean).join(" · ") || "No category or location yet"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit && (
            <BtnLink href={`/admin/projects/${project.id}/edit`}>
              <Pencil /> Edit
            </BtnLink>
          )}
          <BtnLink href={`/admin/projects/${project.id}/preview`}>
            <Eye /> Preview
          </BtnLink>
          {project.galleryStatus === "PUBLISHED" && project.slug && (
            <BtnLink href={`/portfolio/${project.slug}`} target="_blank">
              <ExternalLink /> View live
            </BtnLink>
          )}
        </div>
      </div>

      {saved && <Notice tone="ok">Project saved.</Notice>}

      <Panel
        title="Website"
        description={
          project.galleryStatus === "PUBLISHED"
            ? `Public at /portfolio/${project.slug}${project.publishedAt ? ` since ${fmtDate(project.publishedAt)}` : ""}.`
            : project.galleryStatus === "ARCHIVED"
              ? "Archived: hidden from the website and from the default project list. Nothing was deleted."
              : "Private: not on the website."
        }
        actions={<GalleryControls projectId={project.id} status={project.galleryStatus} canEdit={canEdit} canPublish={canPublish} />}
      >
        {project.galleryStatus !== "PUBLISHED" && problems.length > 0 && (
          <p className="text-sm text-muted-foreground">Before it can be published, add {problems.join(", ")}.</p>
        )}
        {!canPublish && <p className="text-sm text-muted-foreground">Publishing is done by an administrator or office manager.</p>}
        <p className="mt-2 text-xs text-muted-foreground">
          Created {fmtDateTime(project.createdAt)}
          {project.createdBy ? ` by ${project.createdBy.fullName}` : ""} · Last updated {fmtDateTime(project.updatedAt)}
          {project.updatedBy ? ` by ${project.updatedBy.fullName}` : ""}
        </p>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Public details">
          <dl className="space-y-3">
            <Detail label="Summary">{project.summary}</Detail>
            <Detail label="Completion date">{project.completionDate ? fmtDate(project.completionDate) : null}</Detail>
            <Detail label="Description">{project.description}</Detail>
            <Detail label="Scope of work">{project.scopeOfWork}</Detail>
            <Detail label="Materials or services">{project.materialsUsed}</Detail>
          </dl>
        </Panel>
        <Panel
          title={
            <span className="inline-flex items-center gap-2">
              <Lock className="size-4" /> Private details
            </span>
          }
          description="Staff only. Never on the website."
          className="border-amber-300/70 bg-amber-50/40 dark:bg-amber-950/20"
        >
          <dl className="space-y-3">
            <Detail label="Customer">
              {project.client ? (
                <Link href={`/admin/customers/${project.client.id}`} className="font-medium underline-offset-4 hover:underline">
                  {customer}
                </Link>
              ) : null}
            </Detail>
            <Detail label="Reference">{project.reference}</Detail>
            <Detail label="Job-site address">{project.address}</Detail>
            <Detail label="Internal notes">{project.internalNotes}</Detail>
          </dl>
        </Panel>
      </div>

      <Panel
        title={`Photos (${project.photos.length})`}
        description="Label every photo Before, After, During construction or Other. Before and After photos are shown side by side on the website. The cover photo leads the gallery card. Photos marked Private stay staff-only."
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
          title={`Invoices (${invoices.length})`}
          description={
            invoices.length
              ? `Invoiced ${formatCents(totalInvoiced)} · paid ${formatCents(totalPaid)} · balance ${formatCents(totalInvoiced - totalPaid)} (finalised invoices only). Staff only.`
              : "Link an invoice to this project from the invoice’s page."
          }
          actions={
            <BtnLink href={`/admin/invoices/history?project=${project.id}`} className="min-h-9">
              Search in history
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
                        {fmtDate(inv.invoiceDate)} · {formatCents(toCents(inv.total.toString()))}
                        {inv.status !== "DRAFT" && inv.status !== "VOID" ? ` · balance ${formatCents(balance)}` : ""}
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
            <h2 className="text-lg font-semibold">Job tracking</h2>
            <p className="text-sm text-muted-foreground">
              Manager: {project.manager?.fullName ?? "Unassigned"}
              {Number(project.budget) > 0 ? ` · Budget ${formatCents(toCents(project.budget.toString()))}` : ""}
              {Number(project.spent) > 0 ? ` · Spent ${formatCents(toCents(project.spent.toString()))}` : ""}
            </p>
          </div>
          {canEdit && <ProjectStatusSelect projectId={project.id} status={project.status} />}
        </div>

        {flags.aiFeatures && canEdit && <AiSummary projectId={project.id} />}

        <div>
          <h3 className="mb-3 font-semibold">Tasks</h3>
          <TaskBoard projectId={project.id} tasks={project.tasks} assignees={employees} />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div>
            <h3 className="mb-3 font-semibold">Daily logs</h3>
            {canEdit && <DailyLogForm projectId={project.id} />}
            <div className="mt-3 space-y-2">
              {project.dailyLogs.length === 0 && <p className="text-sm text-muted-foreground">No daily logs.</p>}
              {project.dailyLogs.map((log) => (
                <div key={log.id} className="rounded-lg border bg-card p-3 text-sm">
                  <p className="text-xs text-muted-foreground">
                    {fmtDate(log.logDate)} {log.weather ? `· ${log.weather}` : ""}
                  </p>
                  <p className="mt-1">{log.notes}</p>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h3 className="mb-3 font-semibold">Change orders</h3>
            <ChangeOrders projectId={project.id} changeOrders={project.changeOrders} />
          </div>
        </div>
      </section>
    </div>
  );
}
