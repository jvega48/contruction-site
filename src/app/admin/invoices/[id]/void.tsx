"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban } from "lucide-react";
import { Btn, Field, inputCls, Notice, Panel } from "@/components/invoicing/ui";
import { voidInvoiceAction } from "../actions";

export function VoidPanel({ invoiceId, number, hasPayments }: { invoiceId: string; number: string; hasPayments: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <Panel title="Void invoice" description="Voiding cancels the invoice. It stays on record, keeps its number and can't be undone." className="border-destructive/30">
      {hasPayments ? (
        <Notice tone="warn">This invoice has payments recorded. Reverse them first if the invoice really should be voided.</Notice>
      ) : !open ? (
        <Btn variant="dangerOutline" onClick={() => setOpen(true)}><Ban /> Void this invoice…</Btn>
      ) : (
        <div className="space-y-3">
          <Field label="Reason" htmlFor="void-reason">
            <input id="void-reason" className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Created by mistake" />
          </Field>
          <Field label={`Type ${number} to confirm`} htmlFor="void-confirm">
            <input id="void-confirm" className={inputCls} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
          </Field>
          {error && <Notice tone="error">{error}</Notice>}
          <div className="flex flex-wrap gap-2">
            <Btn
              variant="danger"
              disabled={pending || confirm.trim() !== number || reason.trim().length < 3}
              onClick={() =>
                start(async () => {
                  const r = await voidInvoiceAction(invoiceId, reason, confirm);
                  if (r.error) return setError(r.error);
                  setOpen(false);
                  router.refresh();
                })
              }
            >
              {pending ? "Voiding…" : `Void ${number}`}
            </Btn>
            <Btn onClick={() => setOpen(false)}>Cancel</Btn>
          </div>
        </div>
      )}
    </Panel>
  );
}
