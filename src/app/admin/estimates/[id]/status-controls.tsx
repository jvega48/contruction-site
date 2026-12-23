"use client";

import { useTransition } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/admin-i18n/client";
import { updateEstimateStatus, convertEstimateToInvoice } from "../actions";
import type { EstimateStatus } from "@/generated/prisma/enums";

const statuses: EstimateStatus[] = ["DRAFT", "SENT", "APPROVED", "REJECTED", "CONVERTED"];

// "##estimate" picks the Spanish wording for estimates; it is never shown.
const statusLabel: Record<EstimateStatus, string> = {
  DRAFT: "DRAFT##estimate",
  SENT: "SENT##estimate",
  APPROVED: "APPROVED##estimate",
  REJECTED: "REJECTED##estimate",
  CONVERTED: "CONVERTED##estimate",
};

export function EstimateStatusControls({ estimateId, status }: { estimateId: string; status: EstimateStatus }) {
  const { t } = useT();
  const [pending, startTransition] = useTransition();
  const [convertPending, startConvert] = useTransition();

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Select
        value={status}
        disabled={pending || status === "CONVERTED"}
        onValueChange={(value) =>
          startTransition(() => { updateEstimateStatus(estimateId, value as EstimateStatus); })
        }
      >
        <SelectTrigger className="w-40">
          <SelectValue>{(value: EstimateStatus) => t(statusLabel[value])}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {statuses.map((s) => (
            <SelectItem key={s} value={s} disabled={s === "CONVERTED"}>
              {t(statusLabel[s])}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {status === "APPROVED" && (
        <Button
          size="sm"
          disabled={convertPending}
          onClick={() => startConvert(() => { convertEstimateToInvoice(estimateId); })}
        >
          {convertPending ? t("Converting...") : t("Convert to Invoice")}
        </Button>
      )}
    </div>
  );
}
