"use client";

import { useTransition } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useT } from "@/lib/admin-i18n/client";
import { updateServiceRequestStatus } from "./actions";
import type { ServiceRequestStatus } from "@/generated/prisma/enums";

const statuses: ServiceRequestStatus[] = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];
const STATUS_LABEL: Record<ServiceRequestStatus, string> = {
  OPEN: "OPEN##request",
  IN_PROGRESS: "IN PROGRESS##request",
  RESOLVED: "RESOLVED##request",
  CLOSED: "CLOSED##request",
};

export function RequestStatusSelect({ requestId, status }: { requestId: string; status: ServiceRequestStatus }) {
  const { t, lang } = useT();
  const [pending, startTransition] = useTransition();

  return (
    <Select
      value={status}
      items={lang === "es" ? statuses.map((s) => ({ value: s, label: t(STATUS_LABEL[s]) })) : undefined}
      disabled={pending}
      onValueChange={(value) =>
        startTransition(() => { updateServiceRequestStatus(requestId, value as ServiceRequestStatus); })
      }
    >
      <SelectTrigger className="w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {statuses.map((s) => (
          <SelectItem key={s} value={s}>
            {t(STATUS_LABEL[s])}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
