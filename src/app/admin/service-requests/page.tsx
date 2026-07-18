import { Metadata } from "next";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { RequestStatusSelect } from "./status-select";

export const metadata: Metadata = { title: "Service Requests" };

export default async function AdminServiceRequestsPage() {
  await getAdminSession();

  const requests = await prisma.serviceRequest.findMany({
    orderBy: { createdAt: "desc" },
    include: { client: true, project: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Service &amp; Warranty Requests</h1>
        <p className="text-muted-foreground">Client-submitted service and warranty claims.</p>
      </div>

      <div className="space-y-2">
        {requests.length === 0 && <p className="text-sm text-muted-foreground">No requests yet.</p>}
        {requests.map((request) => (
          <div key={request.id} className="rounded-lg border bg-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-medium">{request.subject}</p>
                <p className="text-xs text-muted-foreground">
                  {request.client.contactName}
                  {request.project ? ` · ${request.project.name}` : ""} ·{" "}
                  {request.createdAt.toLocaleDateString()}
                </p>
                <Badge variant="outline" className="mt-2">
                  {request.type === "WARRANTY" ? "Warranty Claim" : "Service Request"}
                </Badge>
              </div>
              <RequestStatusSelect requestId={request.id} status={request.status} />
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{request.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
