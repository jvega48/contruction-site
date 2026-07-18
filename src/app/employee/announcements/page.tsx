import { Metadata } from "next";
import { getEmployeeSession } from "@/lib/employee-auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { MarkReadButton } from "./mark-read-button";

export const metadata: Metadata = { title: "Announcements" };

export default async function EmployeeAnnouncementsPage() {
  const { dbUser } = await getEmployeeSession();

  const notifications = await prisma.notification.findMany({
    where: { userId: dbUser.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Announcements</h1>
        <p className="text-muted-foreground">Company updates and notifications.</p>
      </div>

      <div className="space-y-2">
        {notifications.length === 0 && <p className="text-sm text-muted-foreground">No announcements yet.</p>}
        {notifications.map((n) => (
          <div key={n.id} className="flex items-start justify-between gap-3 rounded-lg border bg-card p-3 text-sm">
            <div>
              <div className="flex items-center gap-2">
                <p className="font-medium">{n.title}</p>
                {!n.read && <Badge variant="secondary">New</Badge>}
              </div>
              {n.body && <p className="mt-1 text-muted-foreground">{n.body}</p>}
              <p className="mt-1 text-xs text-muted-foreground">{n.createdAt.toLocaleString()}</p>
            </div>
            {!n.read && <MarkReadButton notificationId={n.id} />}
          </div>
        ))}
      </div>
    </div>
  );
}
