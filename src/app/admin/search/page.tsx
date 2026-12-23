import Link from "next/link";
import { Metadata } from "next";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { getT } from "@/lib/admin-i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Search") };
}

export default async function AdminSearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  await getAdminSession();
  const { t } = await getT();

  const query = q?.trim();
  const insensitive = { contains: query ?? "", mode: "insensitive" as const };

  const [clients, projects, invoices, employees, materials, documents, tasks] = query
    ? await Promise.all([
        prisma.client.findMany({
          where: { OR: [{ contactName: insensitive }, { companyName: insensitive }, { email: insensitive }] },
          take: 5,
        }),
        prisma.project.findMany({ where: { name: insensitive }, take: 5, include: { client: true } }),
        prisma.invoice.findMany({ where: { number: insensitive }, take: 5, include: { client: true } }),
        prisma.user.findMany({
          where: { role: { not: "CLIENT" }, OR: [{ fullName: insensitive }, { email: insensitive }] },
          take: 5,
        }),
        prisma.material.findMany({ where: { name: insensitive }, take: 5 }),
        prisma.document.findMany({ where: { name: insensitive }, take: 5 }),
        prisma.task.findMany({ where: { title: insensitive }, take: 5, include: { project: true } }),
      ])
    : [[], [], [], [], [], [], []];

  const hasResults =
    clients.length + projects.length + invoices.length + employees.length + materials.length + documents.length + tasks.length >
    0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t("Search")}</h1>
        <p className="text-muted-foreground">{t("Search across clients, projects, invoices, employees, materials, documents, and tasks.")}</p>
      </div>

      <form method="get" className="max-w-md">
        <Input name="q" defaultValue={query} placeholder={t("Search everything...")} autoFocus />
      </form>

      {query && !hasResults && (
        <p className="text-sm text-muted-foreground">{t("No results for “{query}”.", { query })}</p>
      )}

      {clients.length > 0 && (
        <ResultSection title={t("Clients")}>
          {clients.map((c) => (
            <ResultRow key={c.id} href={`/admin/crm/${c.id}`} primary={c.contactName} secondary={c.companyName ?? c.email ?? undefined} />
          ))}
        </ResultSection>
      )}

      {projects.length > 0 && (
        <ResultSection title={t("Projects")}>
          {projects.map((p) => (
            <ResultRow key={p.id} href={`/admin/projects/${p.id}`} primary={p.name} secondary={p.client?.contactName ?? t("No customer")} />
          ))}
        </ResultSection>
      )}

      {invoices.length > 0 && (
        <ResultSection title={t("Invoices")}>
          {invoices.map((i) => (
            <ResultRow key={i.id} href={`/admin/invoices/${i.id}`} primary={i.number} secondary={i.client.contactName} />
          ))}
        </ResultSection>
      )}

      {employees.length > 0 && (
        <ResultSection title={t("Employees")}>
          {employees.map((e) => (
            <ResultRow key={e.id} href="/admin/employees" primary={e.fullName} secondary={t(e.role.replace("_", " "))} />
          ))}
        </ResultSection>
      )}

      {materials.length > 0 && (
        <ResultSection title={t("Materials")}>
          {materials.map((m) => (
            <ResultRow key={m.id} href="/admin/inventory" primary={m.name} secondary={m.supplier ?? undefined} />
          ))}
        </ResultSection>
      )}

      {documents.length > 0 && (
        <ResultSection title={t("Documents")}>
          {documents.map((d) => (
            <ResultRow key={d.id} href={d.url} primary={d.name} secondary={t(d.category)} />
          ))}
        </ResultSection>
      )}

      {tasks.length > 0 && (
        <ResultSection title={t("Tasks")}>
          {tasks.map((task) => (
            <ResultRow key={task.id} href={`/admin/projects/${task.projectId}`} primary={task.title} secondary={task.project.name} />
          ))}
        </ResultSection>
      )}
    </div>
  );
}

function ResultSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{title}</h2>
      <Card>
        <CardContent className="divide-y p-0">{children}</CardContent>
      </Card>
    </div>
  );
}

function ResultRow({ href, primary, secondary }: { href: string; primary: string; secondary?: string }) {
  return (
    <Link href={href} className="flex items-center justify-between p-3 text-sm hover:bg-muted/50">
      <span className="font-medium">{primary}</span>
      {secondary && <span className="text-muted-foreground">{secondary}</span>}
    </Link>
  );
}
