import { Metadata } from "next";
import { getAdminSession } from "@/lib/admin-auth";
import { getT } from "@/lib/admin-i18n/server";
import { prisma } from "@/lib/prisma";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createEstimate } from "../actions";
import { EstimateBody } from "./estimate-body";
import { ServerForm } from "@/components/admin/server-form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("New Estimate") };
}

export default async function NewEstimatePage() {
  await getAdminSession();
  const { t } = await getT();

  const [clients, projects] = await Promise.all([
    prisma.client.findMany({ orderBy: { contactName: "asc" } }),
    prisma.project.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t("New Estimate")}</h1>
        <p className="text-muted-foreground">{t("Build a labor, material, and equipment estimate.")}</p>
      </div>

      <ServerForm action={createEstimate} className="space-y-4 rounded-lg border bg-card p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="clientId">{t("Client")}</Label>
            <Select name="clientId" required items={clients.map((c) => ({ value: c.id, label: c.contactName }))}>
              <SelectTrigger id="clientId">
                <SelectValue placeholder={t("Select a client")} />
              </SelectTrigger>
              <SelectContent>
                {clients.map((client) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.contactName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="projectId">{t("Project (optional)")}</Label>
            <Select name="projectId" items={projects.map((p) => ({ value: p.id, label: p.name }))}>
              <SelectTrigger id="projectId">
                <SelectValue placeholder={t("No project")} />
              </SelectTrigger>
              <SelectContent>
                {projects.map((project) => (
                  <SelectItem key={project.id} value={project.id}>
                    {project.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <EstimateBody aiReady={Boolean(process.env.ANTHROPIC_API_KEY)} />

        <Button type="submit" className="w-full">
          {t("Create Estimate")}
        </Button>
      </ServerForm>
    </div>
  );
}
