"use client";

import { Archive, ArchiveRestore, CheckCircle2, EyeOff, Globe, Undo2 } from "lucide-react";
import { ActionButton } from "@/components/invoicing/action-button";
import { useT } from "@/lib/admin-i18n/client";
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
  const { t } = useT();
  return (
    <div className="flex flex-wrap gap-2">
      {status === "DRAFT" && canEdit && (
        <ActionButton action={run(projectId, "COMPLETED")} pendingLabel={t("Saving…")}>
          <CheckCircle2 /> {t("Mark completed")}
        </ActionButton>
      )}
      {status === "COMPLETED" && canEdit && (
        <ActionButton action={run(projectId, "DRAFT")} pendingLabel={t("Saving…")}>
          <Undo2 /> {t("Back to draft")}
        </ActionButton>
      )}
      {(status === "DRAFT" || status === "COMPLETED") && canPublish && (
        <ActionButton variant="primary" action={run(projectId, "PUBLISHED")} pendingLabel={t("Publishing…")}>
          <Globe /> {t("Publish to website")}
        </ActionButton>
      )}
      {status === "PUBLISHED" && canPublish && (
        <ActionButton action={run(projectId, "COMPLETED")} pendingLabel={t("Unpublishing…")}>
          <EyeOff /> {t("Unpublish##project")}
        </ActionButton>
      )}
      {status !== "ARCHIVED" && canPublish && (
        <ActionButton variant="ghost" action={run(projectId, "ARCHIVED")} pendingLabel={t("Archiving…")}>
          <Archive /> {t("Archive")}
        </ActionButton>
      )}
      {status === "ARCHIVED" && canPublish && (
        <ActionButton action={run(projectId, "COMPLETED")} pendingLabel={t("Restoring…")}>
          <ArchiveRestore /> {t("Restore")}
        </ActionButton>
      )}
    </div>
  );
}
