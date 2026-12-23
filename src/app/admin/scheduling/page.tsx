import { Metadata } from "next";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { dateLocale } from "@/lib/admin-i18n/core";
import { getT } from "@/lib/admin-i18n/server";
import { ScheduleForm } from "./schedule-form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Scheduling") };
}

export default async function AdminSchedulingPage() {
  await getAdminSession();
  const { t, lang } = await getT();

  const [schedule, projects, employees, equipment] = await Promise.all([
    prisma.schedule.findMany({
      where: { endsAt: { gte: new Date() } },
      orderBy: { startsAt: "asc" },
      include: { project: true, employee: { include: { user: true } }, equipment: true },
    }),
    prisma.project.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.employee.findMany({ include: { user: true }, orderBy: { user: { fullName: "asc" } } }),
    prisma.equipment.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  const grouped = new Map<string, typeof schedule>();
  for (const entry of schedule) {
    const key = entry.startsAt.toLocaleDateString(dateLocale(lang), {
      weekday: "long",
      month: "short",
      day: "numeric",
    });
    grouped.set(key, [...(grouped.get(key) ?? []), entry]);
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">{t("Scheduling")}</h1>
        <p className="text-muted-foreground">{t("Assign employees and equipment to projects with conflict detection.")}</p>
      </div>

      <ScheduleForm
        projects={projects}
        employees={employees.map((e) => ({ id: e.id, name: e.user.fullName }))}
        equipment={equipment}
      />

      <div className="space-y-6">
        {grouped.size === 0 && <p className="text-sm text-muted-foreground">{t("Nothing scheduled.")}</p>}
        {[...grouped.entries()].map(([day, entries]) => (
          <div key={day}>
            <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{day}</h2>
            <div className="space-y-2">
              {entries.map((entry) => (
                <div key={entry.id} className="flex items-center justify-between rounded-lg border bg-card p-3 text-sm">
                  <div>
                    <p className="font-medium">{entry.project.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {entry.employee?.user.fullName ?? t("Unassigned")}
                      {entry.equipment ? ` · ${entry.equipment.name}` : ""}
                      {entry.notes ? ` · ${entry.notes}` : ""}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {entry.startsAt.toLocaleTimeString(dateLocale(lang), { hour: "numeric", minute: "2-digit" })} –{" "}
                    {entry.endsAt.toLocaleTimeString(dateLocale(lang), { hour: "numeric", minute: "2-digit" })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
