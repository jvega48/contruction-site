import { Metadata } from "next";
import { getEmployeeSession } from "@/lib/employee-auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "My Schedule" };

export default async function EmployeeSchedulePage() {
  const { employee } = await getEmployeeSession();

  const schedule = await prisma.schedule.findMany({
    where: { employeeId: employee.id },
    orderBy: { startsAt: "asc" },
    include: { project: true },
  });

  const now = new Date();
  const upcoming = schedule.filter((s) => s.endsAt >= now);
  const past = schedule.filter((s) => s.endsAt < now);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">My Schedule</h1>
        <p className="text-muted-foreground">Your upcoming and past assignments.</p>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Upcoming</h2>
        <div className="space-y-2">
          {upcoming.length === 0 && <p className="text-sm text-muted-foreground">Nothing scheduled.</p>}
          {upcoming.map((entry) => (
            <div key={entry.id} className="flex items-center justify-between rounded-lg border bg-card p-3 text-sm">
              <div>
                <p className="font-medium">{entry.project.name}</p>
                {entry.notes && <p className="text-xs text-muted-foreground">{entry.notes}</p>}
              </div>
              <div className="text-right text-xs text-muted-foreground">
                <p>{entry.startsAt.toLocaleDateString()}</p>
                <p>
                  {entry.startsAt.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })} –{" "}
                  {entry.endsAt.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {past.length > 0 && (
        <div>
          <h2 className="mb-3 text-lg font-semibold">Past</h2>
          <div className="space-y-2 opacity-70">
            {past.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between rounded-lg border bg-card p-3 text-sm">
                <p className="font-medium">{entry.project.name}</p>
                <p className="text-xs text-muted-foreground">{entry.startsAt.toLocaleDateString()}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
