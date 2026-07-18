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
import { updateInvoiceStatus, duplicateInvoice } from "../actions";
import type { InvoiceStatus } from "@/generated/prisma/enums";

const statuses: InvoiceStatus[] = ["DRAFT", "SENT", "PARTIAL", "PAID", "OVERDUE", "VOID"];

export function InvoiceStatusControls({ invoiceId, status }: { invoiceId: string; status: InvoiceStatus }) {
  const [pending, startTransition] = useTransition();
  const [duplicating, startDuplicate] = useTransition();

  return (
    <div className="flex items-center gap-3">
      <Select
        value={status}
        disabled={pending}
        onValueChange={(value) => startTransition(() => { updateInvoiceStatus(invoiceId, value as InvoiceStatus); })}
      >
        <SelectTrigger className="w-36">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {statuses.map((s) => (
            <SelectItem key={s} value={s}>
              {s}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        variant="outline"
        size="sm"
        disabled={duplicating}
        onClick={() => startDuplicate(() => { duplicateInvoice(invoiceId); })}
      >
        {duplicating ? "Duplicating..." : "Duplicate"}
      </Button>
    </div>
  );
}
