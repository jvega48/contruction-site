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
import { updateUserRole } from "./actions";
import type { Role } from "@/generated/prisma/enums";

const roles: Role[] = [
  "ADMINISTRATOR",
  "OFFICE_MANAGER",
  "PROJECT_MANAGER",
  "ESTIMATOR",
  "FOREMAN",
  "EMPLOYEE",
];

export function RoleSelect({ userId, role }: { userId: string; role: Role }) {
  const { t } = useT();
  const [pending, startTransition] = useTransition();

  return (
    <Select
      value={role}
      disabled={pending}
      onValueChange={(value) => startTransition(() => { updateUserRole(userId, value as Role); })}
    >
      <SelectTrigger className="min-w-44 text-xs">
        <SelectValue>{(value: string) => t(value)}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {roles.map((r) => (
          <SelectItem key={r} value={r}>
            {t(r.replace("_", " "))}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
