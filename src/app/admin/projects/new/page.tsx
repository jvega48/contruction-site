import Link from "next/link";
import { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { requireInvoicingPage } from "@/lib/invoicing/session";
import { can } from "@/lib/invoicing/permissions";
import { projectCategories } from "@/lib/projects/service";
import { EMPTY_PROJECT, ProjectForm } from "../project-form";

export const metadata: Metadata = { title: "New project" };

export default async function NewProjectPage() {
  const { dbUser } = await requireInvoicingPage("projects.edit");
  const categories = await projectCategories();
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/admin/projects" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Projects
      </Link>
      <div>
        <h1 className="text-2xl font-bold">New project</h1>
        <p className="text-muted-foreground">Saved as a private draft. Add photos next, then preview and publish.</p>
      </div>
      <ProjectForm projectId={null} initial={EMPTY_PROJECT} categories={categories} canAddCustomer={can(dbUser.role, "customers.edit")} />
    </div>
  );
}
