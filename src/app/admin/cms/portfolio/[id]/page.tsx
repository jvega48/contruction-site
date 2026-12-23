import { notFound } from "next/navigation";
import { Metadata } from "next";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ServerForm } from "@/components/admin/server-form";
import { getT } from "@/lib/admin-i18n/server";
import { updatePortfolioProject } from "../../actions";
import { PORTFOLIO_CATEGORY } from "../categories";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Edit Portfolio Project") };
}

export default async function EditPortfolioProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await getAdminSession();
  const { t, lang } = await getT();

  const project = await prisma.portfolioProject.findUnique({ where: { id } });
  if (!project) {
    notFound();
  }

  const updateAction = updatePortfolioProject.bind(null, project.id);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t("Edit Portfolio Project")}</h1>
      </div>

      <ServerForm action={updateAction} className="space-y-4 rounded-lg border bg-card p-6">
        <div className="space-y-1.5">
          <Label htmlFor="title">{t("Title")}</Label>
          <Input id="title" name="title" defaultValue={project.title} required />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="category">{t("Category")}</Label>
            <Select
              name="category"
              defaultValue={project.category}
              items={lang === "es" ? Object.entries(PORTFOLIO_CATEGORY).map(([value, label]) => ({ value, label: t(label) })) : undefined}
            >
              <SelectTrigger id="category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="residential">{t("Residential")}</SelectItem>
                <SelectItem value="commercial">{t("Commercial")}</SelectItem>
                <SelectItem value="industrial">{t("Industrial")}</SelectItem>
                <SelectItem value="remodeling">{t("Remodeling")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="heroImage">{t("Hero image URL")}</Label>
            <Input id="heroImage" name="heroImage" type="url" defaultValue={project.heroImage} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="budget">{t("Budget ($)")}</Label>
            <Input
              id="budget"
              name="budget"
              type="number"
              step="0.01"
              defaultValue={project.budget ? Number(project.budget) : undefined}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="timeline">{t("Timeline")}</Label>
            <Input id="timeline" name="timeline" defaultValue={project.timeline ?? ""} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="description">{t("Description")}</Label>
          <Textarea id="description" name="description" rows={4} defaultValue={project.description} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="clientQuote">{t("Client quote (optional)")}</Label>
          <Textarea id="clientQuote" name="clientQuote" rows={2} defaultValue={project.clientQuote ?? ""} />
        </div>
        <Button type="submit" className="w-full">
          {t("Save Changes")}
        </Button>
      </ServerForm>
    </div>
  );
}
