"use client";

import { useState, useTransition } from "react";
import { createCustomer, updateCustomer, type CustomerInput, type CustomerResult } from "@/app/admin/customers/actions";
import { Btn, Field, inputCls, Notice } from "./ui";

export type CustomerFormValues = {
  customerType: "INDIVIDUAL" | "BUSINESS";
  contactName: string;
  companyName: string;
  phone: string;
  email: string;
  address: string;
  serviceAddress: string;
  notes: string;
};

export const emptyCustomer: CustomerFormValues = {
  customerType: "INDIVIDUAL",
  contactName: "",
  companyName: "",
  phone: "",
  email: "",
  address: "",
  serviceAddress: "",
  notes: "",
};

/** Add or edit a customer. Warns about likely duplicates before creating one. */
export function CustomerForm({
  initial = emptyCustomer,
  customerId,
  onSaved,
  onCancel,
  compact,
}: {
  initial?: CustomerFormValues;
  customerId?: string;
  onSaved: (c: NonNullable<CustomerResult["customer"]>) => void;
  onCancel?: () => void;
  compact?: boolean;
}) {
  const [v, setV] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [duplicates, setDuplicates] = useState<CustomerResult["duplicates"]>();
  const [pending, start] = useTransition();
  const set = (k: keyof CustomerFormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setV({ ...v, [k]: e.target.value });

  function submit(allowDuplicate = false) {
    start(async () => {
      setError(null);
      const input: CustomerInput = { ...v };
      const r = customerId ? await updateCustomer(customerId, input) : await createCustomer(input, { allowDuplicate });
      if (r.customer) {
        setDuplicates(undefined);
        onSaved(r.customer);
      } else {
        setError(r.error ?? "Could not save the customer.");
        setDuplicates(r.duplicates);
      }
    });
  }

  const id = (k: string) => `cust-${customerId ?? "new"}-${k}`;
  return (
    <div className="space-y-4">
      <div className="flex gap-2" role="radiogroup" aria-label="Customer type">
        {(["INDIVIDUAL", "BUSINESS"] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={v.customerType === t}
            onClick={() => setV({ ...v, customerType: t })}
            className={`min-h-11 flex-1 rounded-lg border px-3 text-sm font-semibold ${v.customerType === t ? "border-secondary bg-secondary/10 text-secondary" : "bg-background"}`}
          >
            {t === "INDIVIDUAL" ? "Individual" : "Business"}
          </button>
        ))}
      </div>
      <div className={`grid gap-4 ${compact ? "" : "sm:grid-cols-2"}`}>
        {v.customerType === "BUSINESS" && (
          <Field label="Business name" htmlFor={id("company")}>
            <input id={id("company")} className={inputCls} value={v.companyName} onChange={set("companyName")} autoComplete="organization" />
          </Field>
        )}
        <Field label={v.customerType === "BUSINESS" ? "Contact person" : "Customer name"} htmlFor={id("name")}>
          <input id={id("name")} className={inputCls} value={v.contactName} onChange={set("contactName")} autoComplete="name" required />
        </Field>
        <Field label="Phone" htmlFor={id("phone")}>
          <input id={id("phone")} className={inputCls} value={v.phone} onChange={set("phone")} type="tel" autoComplete="tel" inputMode="tel" />
        </Field>
        <Field label="Email" hint="Optional" htmlFor={id("email")}>
          <input id={id("email")} className={inputCls} value={v.email} onChange={set("email")} type="email" autoComplete="email" inputMode="email" />
        </Field>
        <Field label="Billing address" htmlFor={id("address")} className={compact ? "" : "sm:col-span-2"}>
          <textarea id={id("address")} className={inputCls} rows={2} value={v.address} onChange={set("address")} />
        </Field>
        <Field label="Job / service address" hint="Used as the job address on new invoices. Leave empty if it’s the billing address." htmlFor={id("service")} className={compact ? "" : "sm:col-span-2"}>
          <textarea id={id("service")} className={inputCls} rows={2} value={v.serviceAddress} onChange={set("serviceAddress")} />
        </Field>
        <Field label="Notes (internal)" htmlFor={id("notes")} className={compact ? "" : "sm:col-span-2"}>
          <textarea id={id("notes")} className={inputCls} rows={2} value={v.notes} onChange={set("notes")} />
        </Field>
      </div>
      {error && (
        <Notice tone={duplicates?.length ? "warn" : "error"}>
          <p>{error}</p>
          {duplicates?.length ? (
            <>
              <ul className="mt-2 list-disc pl-5">
                {duplicates.map((d) => (
                  <li key={d.id}>
                    {d.label}{" "}
                    <button type="button" className="font-semibold underline" onClick={() => onSaved({ id: d.id, label: d.label, serviceAddress: null })}>
                      Use this customer
                    </button>
                  </li>
                ))}
              </ul>
              <button type="button" className="mt-2 text-sm font-semibold underline" onClick={() => submit(true)}>
                It’s a different customer — create anyway
              </button>
            </>
          ) : null}
        </Notice>
      )}
      <div className="flex flex-wrap gap-2">
        <Btn variant="primary" disabled={pending} onClick={() => submit(false)}>
          {pending ? "Saving…" : customerId ? "Save customer" : "Add customer"}
        </Btn>
        {onCancel && <Btn onClick={onCancel}>Cancel</Btn>}
      </div>
    </div>
  );
}
