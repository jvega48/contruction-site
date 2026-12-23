"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Banknote, Undo2 } from "lucide-react";
import { Btn, Field, inputCls, Notice, Panel } from "@/components/invoicing/ui";
import { useT } from "@/lib/admin-i18n/client";
import { recordInvoicePayment, reverseInvoicePayment } from "../actions";

function todayIso() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

/** Record money the company actually received. Nothing here is automatic. */
export function RecordPayment({ invoiceId, balance }: { invoiceId: string; balance: string }) {
  const { t } = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({ amount: "", paidAt: todayIso(), method: "CHECK", reference: "", notes: "" });
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value });

  if (!open) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Btn variant="primary" onClick={() => setOpen(true)}><Banknote /> {t("Record a payment")}</Btn>
        {msg && <Notice tone={msg.tone}>{t(msg.text)}</Notice>}
      </div>
    );
  }
  return (
    <Panel title={t("Record a payment")} description={t("Balance due: {balance}. Record only money that has been received.", { balance })}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("Amount ($)")} htmlFor="pay-amount" hint={<button type="button" className="underline" onClick={() => setV({ ...v, amount: balance.replace(/[$,]/g, "") })}>{t("Full balance")}</button>}>
          <input id="pay-amount" className={inputCls} inputMode="decimal" value={v.amount} onChange={set("amount")} placeholder="0.00" />
        </Field>
        <Field label={t("Date received")} htmlFor="pay-date">
          <input id="pay-date" type="date" className={inputCls} value={v.paidAt} onChange={set("paidAt")} />
        </Field>
        <Field label={t("Method")} htmlFor="pay-method">
          <select id="pay-method" className={inputCls} value={v.method} onChange={set("method")}>
            <option value="CASH">{t("Cash")}</option>
            <option value="CHECK">{t("Check")}</option>
            <option value="BANK_TRANSFER">{t("Bank transfer")}</option>
            <option value="CREDIT_CARD">{t("Card")}</option>
            <option value="OTHER">{t("Other")}</option>
          </select>
        </Field>
        <Field label={t("Reference / check #")} htmlFor="pay-ref">
          <input id="pay-ref" className={inputCls} value={v.reference} onChange={set("reference")} />
        </Field>
        <Field label={t("Notes")} htmlFor="pay-notes" className="sm:col-span-2">
          <textarea id="pay-notes" rows={2} className={inputCls} value={v.notes} onChange={set("notes")} />
        </Field>
      </div>
      {msg && <div className="mt-4"><Notice tone={msg.tone}>{t(msg.text)}</Notice></div>}
      <div className="mt-4 flex flex-wrap gap-2">
        <Btn
          variant="primary"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await recordInvoicePayment(invoiceId, v);
              if (r.error) return setMsg({ tone: "error", text: r.error });
              setMsg({ tone: "ok", text: "Payment recorded." });
              setV({ ...v, amount: "", reference: "", notes: "" });
              setOpen(false);
              router.refresh();
            })
          }
        >
          {pending ? t("Saving…") : t("Save payment")}
        </Btn>
        <Btn onClick={() => setOpen(false)}>{t("Cancel")}</Btn>
      </div>
    </Panel>
  );
}

/** Undo a payment entered by mistake; it stays on record as reversed. */
export function ReversePayment({ paymentId }: { paymentId: string }) {
  const { t } = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!open) return <Btn variant="ghost" className="min-h-9" onClick={() => setOpen(true)}><Undo2 /> {t("Reverse")}</Btn>;
  return (
    <div className="w-full space-y-2 sm:w-80">
      <input className={inputCls} placeholder={t("Why? (e.g. check bounced, entered twice)")} value={reason} onChange={(e) => setReason(e.target.value)} aria-label={t("Reason for reversing")} />
      {error && <p className="text-xs text-destructive">{t(error)}</p>}
      <div className="flex gap-2">
        <Btn
          variant="danger"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await reverseInvoicePayment(paymentId, reason);
              if (r.error) return setError(r.error);
              setOpen(false);
              router.refresh();
            })
          }
        >
          {t("Reverse payment")}
        </Btn>
        <Btn onClick={() => setOpen(false)}>{t("Cancel")}</Btn>
      </div>
    </div>
  );
}
