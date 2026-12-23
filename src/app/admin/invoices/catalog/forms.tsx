"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Btn, Field, inputCls, Notice } from "@/components/invoicing/ui";
import { useT } from "@/lib/admin-i18n/client";
import { saveCatalogItem, setCatalogItemActive } from "./actions";

type Item = { id: string; name: string; description: string; kind: string; unit: string; unitPrice: string; category: string; sku: string; active: boolean };

export function CatalogItemForm({ item }: { item?: Item }) {
  const { t } = useT();
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const p = (k: string) => `cat-${item?.id ?? "new"}-${k}`;
  return (
    <form
      ref={ref}
      className="grid gap-3 sm:grid-cols-6"
      action={(fd) =>
        start(async () => {
          const r = await saveCatalogItem(fd);
          if (r.error) return setMsg({ tone: "error", text: r.error });
          setMsg({ tone: "ok", text: "Saved." });
          if (!item) ref.current?.reset();
          router.refresh();
        })
      }
    >
      {item && <input type="hidden" name="id" value={item.id} />}
      <input type="hidden" name="active" value={item && !item.active ? "off" : "on"} />
      <Field label={t("Name")} htmlFor={p("name")} className="sm:col-span-3"><input id={p("name")} name="name" className={inputCls} defaultValue={item?.name} required /></Field>
      <Field label={t("Type")} htmlFor={p("kind")} className="sm:col-span-3">
        <select id={p("kind")} name="kind" className={inputCls} defaultValue={item?.kind ?? "MATERIAL"}>
          <option value="MATERIAL">{t("Material")}</option><option value="LABOR">{t("Labor")}</option><option value="EQUIPMENT">{t("Equipment")}</option><option value="OTHER">{t("Other charge")}</option>
        </select>
      </Field>
      <Field label={t("Default unit")} htmlFor={p("unit")} className="sm:col-span-2"><input id={p("unit")} name="unit" className={inputCls} defaultValue={item?.unit ?? "ea"} required /></Field>
      <Field label={t("Default price ($)")} htmlFor={p("price")} className="sm:col-span-2"><input id={p("price")} name="unitPrice" inputMode="decimal" className={inputCls} defaultValue={item?.unitPrice} required /></Field>
      <Field label={t("Category")} htmlFor={p("cat")} className="sm:col-span-2"><input id={p("cat")} name="category" className={inputCls} defaultValue={item?.category} /></Field>
      <Field label={t("SKU / code")} htmlFor={p("sku")} className="sm:col-span-2"><input id={p("sku")} name="sku" className={inputCls} defaultValue={item?.sku} /></Field>
      <Field label={t("Description")} htmlFor={p("desc")} className="sm:col-span-4"><input id={p("desc")} name="description" className={inputCls} defaultValue={item?.description} /></Field>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-6">
        <Btn type="submit" variant="primary" disabled={pending}>{pending ? t("Saving…") : item ? t("Save changes") : t("Add to catalog")}</Btn>
        {msg && <Notice tone={msg.tone}>{t(msg.text)}</Notice>}
      </div>
    </form>
  );
}

export function ToggleActive({ id, active }: { id: string; active: boolean }) {
  const { t } = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Btn
      variant={active ? "dangerOutline" : "outline"}
      disabled={pending}
      onClick={() => start(async () => { await setCatalogItemActive(id, !active); router.refresh(); })}
    >
      {active ? t("Deactivate (hide from new invoices)") : t("Reactivate")}
    </Btn>
  );
}
