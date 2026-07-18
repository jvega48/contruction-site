import { Metadata } from "next";
import { getEmployeeSession } from "@/lib/employee-auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { TimeOffForm } from "./time-off-form";

export const metadata: Metadata = { title: "Time Off" };

const statusColor: Record<string, string> = {
  PENDING: "bg-secondary/15 text-secondary",
  APPROVED: "bg-accent text-accent-foreground",
  DENIED: "bg-destructive/10 text-destructive",
};

export default async function EmployeeTimeOffPage() {
  const { employee } = await getEmployeeSession();

  const requests = await prisma.timeOffRequest.findMany({
    where: { employeeId: employee.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Time Off</h1>
        <p className="text-muted-foreground">Request time off and track approval status.</p>
      </div>

      <TimeOffForm />

      <div className="space-y-2">
        {requests.length === 0 && <p className="text-sm text-muted-foreground">No requests yet.</p>}
        {requests.map((request) => (
          <div key={request.id} className="flex items-center justify-between rounded-lg border bg-card p-3 text-sm">
            <div>
              <p className="font-medium">
                {request.startDate.toLocaleDateString()} – {request.endDate.toLocaleDateString()}
              </p>
              {request.reason && <p className="text-xs text-muted-foreground">{request.reason}</p>}
            </div>
            <Badge className={statusColor[request.status]}>{request.status}</Badge>
          </div>
        ))}
      </div>
    </div>
  );
}
