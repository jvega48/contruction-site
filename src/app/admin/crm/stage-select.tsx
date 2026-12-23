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
import { updateClientStage } from "./actions";
import type { LeadStage } from "@/generated/prisma/enums";

const stages: { value: LeadStage; label: string }[] = [
  { value: "NEW_LEAD", label: "New Lead" },
  { value: "CONTACTED", label: "Contacted" },
  { value: "ESTIMATE_SENT", label: "Estimate Sent" },
  { value: "NEGOTIATION", label: "Negotiation" },
  { value: "WON", label: "Won" },
  { value: "LOST", label: "Lost" },
];

export function StageSelect({ clientId, stage }: { clientId: string; stage: LeadStage }) {
  const { t } = useT();
  const [pending, startTransition] = useTransition();

  return (
    <Select
      value={stage}
      disabled={pending}
      onValueChange={(value) => startTransition(() => { updateClientStage(clientId, value as LeadStage); })}
    >
      <SelectTrigger className="h-8 w-full text-xs">
        <SelectValue>{(value: string) => t(value)}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {stages.map((s) => (
          <SelectItem key={s.value} value={s.value}>
            {t(s.label)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
