"use client";

import { useTransition } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateServiceRequestStatus } from "./actions";
import type { ServiceRequestStatus } from "@/generated/prisma/enums";

const statuses: ServiceRequestStatus[] = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];

export function RequestStatusSelect({ requestId, status }: { requestId: string; status: ServiceRequestStatus }) {
  const [pending, startTransition] = useTransition();

  return (
    <Select
      value={status}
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
            {s.replace("_", " ")}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
