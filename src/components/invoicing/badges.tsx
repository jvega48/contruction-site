"use client";

import { useT } from "@/lib/admin-i18n/client";
import { cn } from "@/lib/utils";
import { STATUS_CLS, STATUS_LABEL } from "./labels";

export function DemoBadge() {
  const { t } = useT();
  return (
    <span
      title={t("Template demo record, not a real customer or real money")}
      className="ml-2 inline-flex items-center rounded-full border border-dashed border-amber-500 px-2 py-0.5 align-middle text-[11px] font-semibold uppercase tracking-wide text-amber-700"
    >
      {t("Demo")}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const { t } = useT();
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", STATUS_CLS[status])}>
      {t(STATUS_LABEL[status] ?? status)}
    </span>
  );
}
