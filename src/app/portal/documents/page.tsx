import { Metadata } from "next";
import { getPortalSession } from "@/lib/portal-auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { DocumentUploadForm } from "./upload-form";

export const metadata: Metadata = { title: "Documents" };

export default async function PortalDocumentsPage() {
  const { client } = await getPortalSession();

  const documents = await prisma.document.findMany({
    where: {
      OR: [{ clientId: client.id }, { project: { clientId: client.id } }],
    },
    orderBy: { createdAt: "desc" },
    include: { project: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Documents</h1>
        <p className="text-muted-foreground">Contracts, permits, photos, and other project files.</p>
      </div>

      <DocumentUploadForm />

      {documents.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            No documents yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {documents.map((doc) => (
            <a
              key={doc.id}
              href={doc.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-lg border bg-card p-4 hover:bg-muted/50"
            >
              <div>
                <p className="font-medium">{doc.name}</p>
                <p className="text-xs text-muted-foreground">
                  {doc.project?.name ?? "General"} · {doc.createdAt.toLocaleDateString()}
                </p>
              </div>
              <Badge variant="secondary" className="bg-secondary/15 text-secondary uppercase">
                {doc.category}
              </Badge>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
