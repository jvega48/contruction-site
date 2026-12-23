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
import { updateEquipmentStatus } from "./actions";

const statuses = ["available", "in_use", "maintenance", "out_of_service"];

export function EquipmentStatusSelect({ equipmentId, status }: { equipmentId: string; status: string }) {
  const { t } = useT();
  const [pending, startTransition] = useTransition();

  return (
    <Select
      value={status}
      disabled={pending}
      onValueChange={(value) => startTransition(() => { updateEquipmentStatus(equipmentId, value as string); })}
    >
      <SelectTrigger className="min-w-36 text-xs">
        <SelectValue>{(value: string) => t(value)}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {statuses.map((s) => (
          <SelectItem key={s} value={s}>
            {t(s.replace("_", " "))}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
