import Link from "next/link";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/admin-i18n/server";
import { requireInvoicingPage } from "@/lib/invoicing/session";
import { can } from "@/lib/invoicing/permissions";
import { ProjectForm } from "../../project-form";
import { PROJECT_CATEGORIES, projectCategories } from "@/lib/projects/service";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Edit project") };
}

function ymd(d: Date | null) {
  return d ? d.toISOString().slice(0, 10) : "";
}

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { dbUser } = await requireInvoicingPage("projects.edit");
  const p = await prisma.project.findUnique({ where: { id }, include: { client: true } });
  if (!p) notFound();
  const { t } = await getT();
  const categories = await projectCategories();
  const customer = p.client
    ? {
        id: p.client.id,
        label: p.client.customerType === "BUSINESS" && p.client.companyName ? p.client.companyName : p.client.contactName,
        serviceAddress: p.client.serviceAddress,
      }
    : null;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href={`/admin/projects/${p.id}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {p.name}
      </Link>
      <h1 className="text-2xl font-bold">{t("Edit project")}</h1>
      <ProjectForm
        projectId={p.id}
        categories={categories}
        standardCategories={PROJECT_CATEGORIES}
        canAddCustomer={can(dbUser.role, "customers.edit")}
        initial={{
          name: p.name,
          category: p.category ?? "",
          summary: p.summary ?? "",
          description: p.description ?? "",
          location: p.location ?? "",
          completionDate: ymd(p.completionDate),
          scopeOfWork: p.scopeOfWork ?? "",
          materialsUsed: p.materialsUsed ?? "",
          internalNotes: p.internalNotes ?? "",
          reference: p.reference ?? "",
          address: p.address ?? "",
          budget: Number(p.budget) ? p.budget.toFixed(2) : "",
          customer,
        }}
      />
    </div>
  );
}
