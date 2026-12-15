"use client";

import { Archive, ArchiveRestore, CheckCircle2, EyeOff, Globe, Undo2 } from "lucide-react";
import { ActionButton } from "@/components/invoicing/action-button";
import { setGalleryStatus } from "../gallery-actions";

type Status = "DRAFT" | "COMPLETED" | "PUBLISHED" | "ARCHIVED";

const run = (id: string, s: Status) => async () => {
  const r = await setGalleryStatus(id, s);
  return "error" in r ? { error: r.error } : undefined;
};

/** Status buttons for one project. The server re-checks every permission. */
export function GalleryControls({
  projectId,
  status,
  canEdit,
  canPublish,
}: {
  projectId: string;
  status: Status;
  canEdit: boolean;
  canPublish: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {status === "DRAFT" && canEdit && (
        <ActionButton action={run(projectId, "COMPLETED")} pendingLabel="Saving…">
          <CheckCircle2 /> Mark completed
        </ActionButton>
      )}
      {status === "COMPLETED" && canEdit && (
        <ActionButton action={run(projectId, "DRAFT")} pendingLabel="Saving…">
          <Undo2 /> Back to draft
        </ActionButton>
      )}
      {(status === "DRAFT" || status === "COMPLETED") && canPublish && (
        <ActionButton variant="primary" action={run(projectId, "PUBLISHED")} pendingLabel="Publishing…">
          <Globe /> Publish to website
        </ActionButton>
      )}
      {status === "PUBLISHED" && canPublish && (
        <ActionButton action={run(projectId, "COMPLETED")} pendingLabel="Unpublishing…">
          <EyeOff /> Unpublish
        </ActionButton>
      )}
      {status !== "ARCHIVED" && canPublish && (
        <ActionButton variant="ghost" action={run(projectId, "ARCHIVED")} pendingLabel="Archiving…">
          <Archive /> Archive
        </ActionButton>
      )}
      {status === "ARCHIVED" && canPublish && (
        <ActionButton action={run(projectId, "COMPLETED")} pendingLabel="Restoring…">
          <ArchiveRestore /> Restore
        </ActionButton>
      )}
    </div>
  );
}
