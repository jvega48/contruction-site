import { Metadata } from "next";
import { getAdminSession } from "@/lib/admin-auth";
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
import { createPortfolioProject } from "../../actions";
import { PORTFOLIO_CATEGORY } from "../categories";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("New Portfolio Project") };
}

export default async function NewPortfolioProjectPage() {
  await getAdminSession();
  const { t, lang } = await getT();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t("New Portfolio Project")}</h1>
      </div>

      <ServerForm action={createPortfolioProject} className="space-y-4 rounded-lg border bg-card p-6">
        <div className="space-y-1.5">
          <Label htmlFor="title">{t("Title")}</Label>
          <Input id="title" name="title" required />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="category">{t("Category")}</Label>
            <Select
              name="category"
              defaultValue="residential"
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
            <Input id="heroImage" name="heroImage" type="url" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="budget">{t("Budget ($)")}</Label>
            <Input id="budget" name="budget" type="number" step="0.01" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="timeline">{t("Timeline")}</Label>
            <Input id="timeline" name="timeline" placeholder={t("8 months")} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="description">{t("Description")}</Label>
          <Textarea id="description" name="description" rows={4} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="clientQuote">{t("Client quote (optional)")}</Label>
          <Textarea id="clientQuote" name="clientQuote" rows={2} />
        </div>
        <Button type="submit" className="w-full">
          {t("Save Project")}
        </Button>
      </ServerForm>
    </div>
  );
}
