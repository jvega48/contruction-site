import { Metadata } from "next";
import { getPortalSession } from "@/lib/portal-auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { ServiceRequestForm } from "./request-form";

export const metadata: Metadata = { title: "Service Requests" };

const statusColor: Record<string, string> = {
  OPEN: "bg-secondary/15 text-secondary",
  IN_PROGRESS: "bg-secondary/15 text-secondary",
  RESOLVED: "bg-accent text-accent-foreground",
  CLOSED: "bg-muted text-muted-foreground",
};

export default async function PortalServiceRequestsPage() {
  const { client } = await getPortalSession();

  const [requests, projects] = await Promise.all([
    prisma.serviceRequest.findMany({
      where: { clientId: client.id },
      orderBy: { createdAt: "desc" },
      include: { project: true },
    }),
    prisma.project.findMany({
      where: { clientId: client.id },
      select: { id: true, name: true },
    }),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Service &amp; Warranty Requests</h1>
        <p className="text-muted-foreground">
          Report an issue or request warranty service on a completed project.
        </p>
      </div>

      <ServiceRequestForm projects={projects} />

      <div>
        <h2 className="mb-3 text-lg font-semibold">Your Requests</h2>
        {requests.length === 0 ? (
          <p className="text-sm text-muted-foreground">No requests submitted yet.</p>
        ) : (
          <div className="space-y-2">
            {requests.map((request) => (
              <div key={request.id} className="rounded-lg border bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{request.subject}</p>
                    <p className="text-xs text-muted-foreground">
                      {request.type === "WARRANTY" ? "Warranty Claim" : "Service Request"}
                      {request.project ? ` · ${request.project.name}` : ""} ·{" "}
                      {request.createdAt.toLocaleDateString()}
                    </p>
                  </div>
                  <Badge className={statusColor[request.status]}>{request.status.replace("_", " ")}</Badge>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{request.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
