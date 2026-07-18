import { Metadata } from "next";
import { CheckCircle2, XCircle } from "lucide-react";
import { getEmployeeSession } from "@/lib/employee-auth";
import { prisma } from "@/lib/prisma";
import { ChecklistForm } from "./checklist-form";

export const metadata: Metadata = { title: "Safety Checklists" };

type ChecklistItem = { label: string; checked: boolean };

export default async function EmployeeSafetyPage() {
  const { employee } = await getEmployeeSession();

  const [assignedProjects, myChecklists] = await Promise.all([
    prisma.schedule.findMany({
      where: { employeeId: employee.id },
      distinct: ["projectId"],
      include: { project: true },
    }),
    prisma.safetyChecklist.findMany({
      where: { employeeId: employee.id },
      orderBy: { submittedAt: "desc" },
      take: 10,
      include: { project: true },
    }),
  ]);

  const projects = assignedProjects.map((s) => ({ id: s.project.id, name: s.project.name }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Safety Checklists</h1>
        <p className="text-muted-foreground">Complete a safety checklist at the start of each shift.</p>
      </div>

      <ChecklistForm projects={projects} />

      <div className="space-y-2">
        {myChecklists.length === 0 && <p className="text-sm text-muted-foreground">No checklists submitted yet.</p>}
        {myChecklists.map((checklist) => {
          const items = Array.isArray(checklist.items) ? (checklist.items as unknown as ChecklistItem[]) : [];
          return (
            <div key={checklist.id} className="rounded-lg border bg-card p-3 text-sm">
              <p className="text-xs text-muted-foreground">
                {checklist.project.name} · {checklist.submittedAt.toLocaleString()}
              </p>
              <div className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2">
                {items.map((item) => (
                  <span key={item.label} className="flex items-center gap-1.5 text-xs">
                    {item.checked ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-secondary" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 text-destructive" />
                    )}
                    {item.label}
                  </span>
                ))}
              </div>
              {checklist.notes && <p className="mt-2 text-muted-foreground">{checklist.notes}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
