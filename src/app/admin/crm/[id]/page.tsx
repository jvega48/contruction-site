import { notFound } from "next/navigation";
import Link from "next/link";
import { Metadata } from "next";
import { getAdminSession } from "@/lib/admin-auth";
import { getT } from "@/lib/admin-i18n/server";
import { dateLocale } from "@/lib/admin-i18n/core";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StageSelect } from "../stage-select";
import { ActivityForm } from "./activity-form";
import { EmailDrafter } from "./email-drafter";
import { flags } from "@/lib/flags";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const client = await prisma.client.findUnique({ where: { id } });
  const { t } = await getT();
  return { title: client?.contactName ?? t("Client") };
}

export default async function AdminClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await getAdminSession();
  const { t, lang } = await getT();

  const client = await prisma.client.findUnique({
    where: { id },
    include: {
      projects: true,
      invoices: true,
      estimates: true,
      crmActivities: { orderBy: { occurredAt: "desc" }, include: { user: true } },
    },
  });

  if (!client) {
    notFound();
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{client.contactName}</h1>
          <p className="text-muted-foreground">
            {client.companyName ?? t("Individual##client")} · {client.email} {client.phone ? `· ${client.phone}` : ""}
          </p>
        </div>
        <div className="w-48">
          <StageSelect clientId={client.id} stage={client.stage} />
        </div>
      </div>

      {flags.aiFeatures && <EmailDrafter clientId={client.id} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("Projects")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {client.projects.length === 0 && <p className="text-sm text-muted-foreground">{t("None yet.")}</p>}
            {client.projects.map((project) => (
              <Link
                key={project.id}
                href={`/admin/projects/${project.id}`}
                className="flex items-center justify-between rounded-lg border p-2 text-sm hover:bg-muted/50"
              >
                <span>{project.name}</span>
                <Badge variant="secondary" className="bg-secondary/15 text-secondary">
                  {t(project.status.replace("_", " "))}
                </Badge>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("Estimates")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {client.estimates.length === 0 && <p className="text-sm text-muted-foreground">{t("None yet.")}</p>}
            {client.estimates.map((estimate) => (
              <Link
                key={estimate.id}
                href={`/admin/estimates/${estimate.id}`}
                className="flex items-center justify-between rounded-lg border p-2 text-sm hover:bg-muted/50"
              >
                <span>{estimate.number}</span>
                <span>${Number(estimate.total).toLocaleString()}</span>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("Invoices")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {client.invoices.length === 0 && <p className="text-sm text-muted-foreground">{t("None yet.##invoices")}</p>}
            {client.invoices.map((invoice) => (
              <Link
                key={invoice.id}
                href={`/admin/invoices/${invoice.id}`}
                className="flex items-center justify-between rounded-lg border p-2 text-sm hover:bg-muted/50"
              >
                <span>{invoice.number}</span>
                <span>${Number(invoice.total).toLocaleString()}</span>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold">{t("Activity Timeline")}</h2>
        <ActivityForm clientId={client.id} />
        <div className="mt-4 space-y-3">
          {client.crmActivities.length === 0 && (
            <p className="text-sm text-muted-foreground">{t("No activity logged yet.")}</p>
          )}
          {client.crmActivities.map((activity) => (
            <div key={activity.id} className="rounded-lg border bg-card p-3 text-sm">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="uppercase">{t(activity.type.replace("_", " "))}</span>
                <span>{activity.occurredAt.toLocaleString(dateLocale(lang), { dateStyle: "medium", timeStyle: "short", timeZone: "America/Los_Angeles" })}</span>
              </div>
              <p className="mt-1">{activity.notes}</p>
              {activity.user && <p className="mt-1 text-xs text-muted-foreground">— {activity.user.fullName}</p>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
