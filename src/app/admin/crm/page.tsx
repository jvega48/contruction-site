import Link from "next/link";
import { Metadata } from "next";
import { getAdminSession } from "@/lib/admin-auth";
import { getT } from "@/lib/admin-i18n/server";
import { prisma } from "@/lib/prisma";
import { NewClientDialog } from "./new-client-dialog";
import { StageSelect } from "./stage-select";
import type { LeadStage } from "@/generated/prisma/enums";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("CRM") };
}

const columns: { stage: LeadStage; label: string }[] = [
  { stage: "NEW_LEAD", label: "New Lead" },
  { stage: "CONTACTED", label: "Contacted" },
  { stage: "ESTIMATE_SENT", label: "Estimate Sent" },
  { stage: "NEGOTIATION", label: "Negotiation" },
  { stage: "WON", label: "Won" },
  { stage: "LOST", label: "Lost" },
];

export default async function AdminCrmPage() {
  await getAdminSession();
  const { t } = await getT();

  const clients = await prisma.client.findMany({ orderBy: { updatedAt: "desc" } });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t("CRM Pipeline")}</h1>
          <p className="text-muted-foreground">{t("Leads, prospects, and customers.")}</p>
        </div>
        <NewClientDialog />
      </div>

      <div className="grid grid-cols-1 gap-4 overflow-x-auto sm:grid-cols-2 lg:grid-cols-[repeat(6,minmax(220px,1fr))]">
        {columns.map((column) => {
          const columnClients = clients.filter((c) => c.stage === column.stage);
          return (
            <div key={column.stage} className="min-w-[220px] space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">{t(column.label)}</h2>
                <span className="text-xs text-muted-foreground">{columnClients.length}</span>
              </div>
              <div className="space-y-2">
                {columnClients.map((client) => (
                  <div key={client.id} className="space-y-2 rounded-lg border bg-card p-3">
                    <Link href={`/admin/crm/${client.id}`} className="block hover:text-secondary">
                      <p className="text-sm font-medium">{client.contactName}</p>
                      <p className="text-xs text-muted-foreground">{client.companyName ?? client.email}</p>
                    </Link>
                    <StageSelect clientId={client.id} stage={client.stage} />
                  </div>
                ))}
                {columnClients.length === 0 && (
                  <p className="text-xs text-muted-foreground">{t("No clients in this stage.")}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
