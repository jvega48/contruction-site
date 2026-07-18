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
import { updateEstimateStatus, convertEstimateToInvoice } from "../actions";
import type { EstimateStatus } from "@/generated/prisma/enums";

const statuses: EstimateStatus[] = ["DRAFT", "SENT", "APPROVED", "REJECTED", "CONVERTED"];

export function EstimateStatusControls({ estimateId, status }: { estimateId: string; status: EstimateStatus }) {
  const [pending, startTransition] = useTransition();
  const [convertPending, startConvert] = useTransition();

  return (
    <div className="flex items-center gap-3">
      <Select
        value={status}
        disabled={pending || status === "CONVERTED"}
        onValueChange={(value) =>
          startTransition(() => { updateEstimateStatus(estimateId, value as EstimateStatus); })
        }
      >
        <SelectTrigger className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {statuses.map((s) => (
            <SelectItem key={s} value={s} disabled={s === "CONVERTED"}>
              {s}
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
          {convertPending ? "Converting..." : "Convert to Invoice"}
        </Button>
      )}
    </div>
  );
}
