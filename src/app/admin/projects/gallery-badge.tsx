import { getT } from "@/lib/admin-i18n/server";
import { GALLERY_STATUS_LABEL } from "@/lib/projects/service";

const TONE: Record<string, string> = {
  DRAFT: "bg-muted text-muted-foreground",
  COMPLETED: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-100",
  PUBLISHED: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100",
  ARCHIVED: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200",
};

export async function GalleryBadge({ status }: { status: keyof typeof GALLERY_STATUS_LABEL }) {
  const { t } = await getT();
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONE[status]}`}>
      {t(GALLERY_STATUS_LABEL[status])}
    </span>
  );
}
