"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Btn, Field, inputCls, Notice } from "@/components/invoicing/ui";
import { useT } from "@/lib/admin-i18n/client";
import { saveBranch, saveInvoiceDefaults, saveInvoiceNumbering } from "./actions";

function useSubmit(action: (fd: FormData) => Promise<{ error?: string }>) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const submit = (fd: FormData) =>
    start(async () => {
      const r = await action(fd);
      setMsg(r.error ? { tone: "error", text: r.error } : { tone: "ok", text: "Saved." });
      if (!r.error) router.refresh();
    });
  return { msg, pending, submit };
}

export function NumberingForm({ initial, example }: { initial: { prefix: string; nextNumber: number; padding: number }; example: string }) {
  const { t } = useT();
  const { msg, pending, submit } = useSubmit(saveInvoiceNumbering);
  const [v, setV] = useState(initial);
  const preview = `${v.prefix}${String(v.nextNumber || 0).padStart(Number(v.padding) || 1, "0")}`;
  return (
    <form action={submit} className="grid gap-3 sm:grid-cols-3">
      <Field label={t("Prefix")} htmlFor="num-prefix"><input id="num-prefix" name="prefix" className={inputCls} value={v.prefix} onChange={(e) => setV({ ...v, prefix: e.target.value })} /></Field>
      <Field label={t("Next number")} htmlFor="num-next"><input id="num-next" name="nextNumber" inputMode="numeric" className={inputCls} value={v.nextNumber} onChange={(e) => setV({ ...v, nextNumber: Number(e.target.value.replace(/\D/g, "")) })} /></Field>
      <Field label={t("Minimum digits")} htmlFor="num-pad"><input id="num-pad" name="padding" inputMode="numeric" className={inputCls} value={v.padding} onChange={(e) => setV({ ...v, padding: Number(e.target.value.replace(/\D/g, "")) })} /></Field>
      <p className="text-sm sm:col-span-3">{t("Next invoice will be")} <strong>{preview}</strong>{preview !== example && <> {t("(currently {number})", { number: example })}</>}.</p>
      <div className="flex items-center gap-3 sm:col-span-3"><Btn type="submit" variant="primary" disabled={pending}>{t("Save numbering")}</Btn>{msg && <Notice tone={msg.tone}>{t(msg.text)}</Notice>}</div>
    </form>
  );
}

export function DefaultsForm({ initial }: { initial: { defaultDueDays: number; defaultTaxRate: string; paymentInstructions: string; terms: string; customerNotes: string } }) {
  const { t } = useT();
  const { msg, pending, submit } = useSubmit(saveInvoiceDefaults);
  return (
    <form action={submit} className="grid gap-4 sm:grid-cols-2">
      <Field label={t("Days until due")} htmlFor="def-due"><input id="def-due" name="defaultDueDays" inputMode="numeric" className={inputCls} defaultValue={initial.defaultDueDays} /></Field>
      <Field label={t("Default tax rate (%)")} htmlFor="def-tax" hint={t("Used when tax is turned on for an invoice. Tax is off on new invoices until you turn it on.")}><input id="def-tax" name="defaultTaxRate" inputMode="decimal" className={inputCls} defaultValue={initial.defaultTaxRate} /></Field>
      <Field label={t("Payment instructions")} htmlFor="def-pay" className="sm:col-span-2"><textarea id="def-pay" name="paymentInstructions" rows={3} className={inputCls} defaultValue={initial.paymentInstructions} /></Field>
      <Field label={t("Terms and conditions")} htmlFor="def-terms" className="sm:col-span-2"><textarea id="def-terms" name="terms" rows={4} className={inputCls} defaultValue={initial.terms} /></Field>
      <Field label={t("Default note to customer")} htmlFor="def-notes" className="sm:col-span-2"><textarea id="def-notes" name="customerNotes" rows={2} className={inputCls} defaultValue={initial.customerNotes} /></Field>
      <div className="flex items-center gap-3 sm:col-span-2"><Btn type="submit" variant="primary" disabled={pending}>{t("Save defaults")}</Btn>{msg && <Notice tone={msg.tone}>{t(msg.text)}</Notice>}</div>
    </form>
  );
}

type Branch = { id: string; name: string; companyName: string; address: string; phone: string; email: string; licenseInfo: string; otherInfo: string; active: boolean; isDefault: boolean; hasLogo: boolean };

export function BranchForm({ branch, storageReady }: { branch?: Branch; storageReady: boolean }) {
  const { t } = useT();
  const { msg, pending, submit } = useSubmit(saveBranch);
  const p = (k: string) => `br-${branch?.id ?? "new"}-${k}`;
  return (
    <form action={submit} className="grid gap-4 sm:grid-cols-2">
      {branch && <input type="hidden" name="id" value={branch.id} />}
      <Field label={t("Branch name")} htmlFor={p("name")} hint={t("For staff, e.g. Main office")}><input id={p("name")} name="name" className={inputCls} defaultValue={branch?.name} required /></Field>
      <Field label={t("Company name (printed)")} htmlFor={p("co")}><input id={p("co")} name="companyName" className={inputCls} defaultValue={branch?.companyName} required /></Field>
      <Field label={t("Address")} htmlFor={p("addr")} className="sm:col-span-2"><textarea id={p("addr")} name="address" rows={2} className={inputCls} defaultValue={branch?.address} required /></Field>
      <Field label={t("Phone")} htmlFor={p("phone")}><input id={p("phone")} name="phone" className={inputCls} defaultValue={branch?.phone} /></Field>
      <Field label={t("Email")} htmlFor={p("email")}><input id={p("email")} name="email" type="email" className={inputCls} defaultValue={branch?.email} /></Field>
      <Field label={t("License information")} htmlFor={p("lic")} hint={t("Printed exactly as entered. Leave empty unless the license details are confirmed.")}><input id={p("lic")} name="licenseInfo" className={inputCls} defaultValue={branch?.licenseInfo} /></Field>
      <Field label={t("Other information")} htmlFor={p("other")}><input id={p("other")} name="otherInfo" className={inputCls} defaultValue={branch?.otherInfo} /></Field>
      <div className="space-y-2 sm:col-span-2">
        <p className="text-sm font-medium">{t("Logo")}</p>
        {branch?.hasLogo && (
          // eslint-disable-next-line @next/next/no-img-element -- private, auth-checked image route
          <img src={`/admin/invoices/settings/logo/${branch.id}`} alt={t("Current logo")} className="h-16 w-auto rounded border bg-white p-1" />
        )}
        {storageReady ? (
          <input name="logo" type="file" accept="image/png,image/jpeg" className="block text-sm" />
        ) : (
          <p className="text-sm text-muted-foreground">{t("Logo upload needs photo storage to be configured.")}</p>
        )}
        {branch?.hasLogo && <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="removeLogo" className="size-4" /> {t("Remove logo")}</label>}
      </div>
      <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="active" className="size-5" defaultChecked={branch?.active ?? true} /> {t("Active##branch")}</label>
      <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="isDefault" className="size-5" defaultChecked={branch?.isDefault ?? false} /> {t("Default branch for new invoices")}</label>
      <div className="flex items-center gap-3 sm:col-span-2"><Btn type="submit" variant="primary" disabled={pending}>{pending ? t("Saving…") : branch ? t("Save branch") : t("Add branch")}</Btn>{msg && <Notice tone={msg.tone}>{t(msg.text)}</Notice>}</div>
    </form>
  );
}
