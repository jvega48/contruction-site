import { Metadata } from "next";
import { getPortalSession } from "@/lib/portal-auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Schedule" };

export default async function PortalSchedulePage() {
  const { client } = await getPortalSession();

  const schedule = await prisma.schedule.findMany({
    where: { project: { clientId: client.id } },
    orderBy: { startsAt: "asc" },
    include: { project: true },
  });

  const now = new Date();
  const upcoming = schedule.filter((s) => s.endsAt >= now);
  const past = schedule.filter((s) => s.endsAt < now);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Schedule</h1>
        <p className="text-muted-foreground">Upcoming and past site visits across your projects.</p>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Upcoming</h2>
        {upcoming.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              Nothing scheduled.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {upcoming.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between rounded-lg border bg-card p-4">
                <div>
                  <p className="font-medium">{entry.project.name}</p>
                  {entry.notes && <p className="text-sm text-muted-foreground">{entry.notes}</p>}
                </div>
                <div className="text-right text-sm text-muted-foreground">
                  <p>{entry.startsAt.toLocaleDateString()}</p>
                  <p>
                    {entry.startsAt.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })} –{" "}
                    {entry.endsAt.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {past.length > 0 && (
        <div>
          <h2 className="mb-3 text-lg font-semibold">Past</h2>
          <div className="space-y-2 opacity-70">
            {past.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between rounded-lg border bg-card p-4">
                <p className="font-medium">{entry.project.name}</p>
                <p className="text-sm text-muted-foreground">{entry.startsAt.toLocaleDateString()}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
