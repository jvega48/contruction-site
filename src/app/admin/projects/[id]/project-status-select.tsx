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
import { updateProjectStatus } from "../actions";
import type { ProjectStatus } from "@/generated/prisma/enums";

const statuses: ProjectStatus[] = ["PLANNING", "ACTIVE", "DELAYED", "ON_HOLD", "COMPLETED", "CANCELLED"];

export function ProjectStatusSelect({ projectId, status }: { projectId: string; status: ProjectStatus }) {
  const { t, lang } = useT();
  const [pending, startTransition] = useTransition();

  return (
    <Select
      value={status}
      disabled={pending}
      onValueChange={(value) => startTransition(() => { updateProjectStatus(projectId, value as ProjectStatus); })}
    >
      <SelectTrigger className="w-44">
        <SelectValue>{(v: ProjectStatus) => (lang === "es" ? t(v.replace("_", " ")) : v)}</SelectValue>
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
