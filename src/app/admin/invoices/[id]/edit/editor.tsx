"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  Copy,
  Eye,
  Lock,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { calculateInvoice, formatCents, lineTotalCents, type LineKind } from "@/lib/invoicing/money";
import { CustomerPicker, type PickedCustomer } from "@/components/invoicing/customer-picker";
import { Btn, Field, inputCls, KIND_LABEL, Notice, Panel } from "@/components/invoicing/ui";
import { useT } from "@/lib/admin-i18n/client";
import { dateLocale } from "@/lib/admin-i18n/core";
import { deleteInvoiceDraft, finalizeInvoice, saveInvoiceDraft } from "../../actions";
import { searchCatalog } from "../../catalog/actions";
import { PhotoManager, type EditorPhoto } from "./photos";

export type EditorLine = {
  id: string;
  kind: LineKind;
  material: string;
  description: string;
  quantity: string;
  unit: string;
  unitPrice: string;
  taxable: boolean;
  catalogItemId: string | null;
};

export type EditorState = {
  customer: PickedCustomer;
  branchId: string;
  invoiceDate: string;
  dueDate: string;
  projectName: string;
  jobAddress: string;
  poNumber: string;
  notes: string;
  internalNotes: string;
  paymentInstructions: string;
  terms: string;
  taxEnabled: boolean;
  taxRate: string;
  discountType: "NONE" | "AMOUNT" | "PERCENT";
  discountValue: string;
  items: EditorLine[];
};

type CatalogRow = Awaited<ReturnType<typeof searchCatalog>>[number];

const UNITS = ["ea", "sq ft", "ln ft", "cu yd", "ton", "hr", "day", "box", "bag", "gal", "sheet", "roll", "lot"];

function newLine(kind: LineKind): EditorLine {
  return {
    id: crypto.randomUUID(),
    kind,
    material: "",
    description: "",
    quantity: "1",
    unit: kind === "LABOR" ? "hr" : kind === "EQUIPMENT" ? "day" : "ea",
    unitPrice: "",
    taxable: false,
    catalogItemId: null,
  };
}

function trimPrice(v: string) {
  // "8.5000" → "8.50"; keeps extra precision when present ("0.0450" → "0.045")
  if (!v.includes(".")) return v;
  const [w, f] = v.split(".");
  const t = f.replace(/0+$/, "");
  return `${w}.${t.length < 2 ? t.padEnd(2, "0") : t}`;
}

function toPayload(s: EditorState) {
  return {
    clientId: s.customer.id,
    branchId: s.branchId || null,
    invoiceDate: s.invoiceDate,
    dueDate: s.dueDate || null,
    projectName: s.projectName,
    jobAddress: s.jobAddress,
    poNumber: s.poNumber,
    notes: s.notes,
    internalNotes: s.internalNotes,
    paymentInstructions: s.paymentInstructions,
    terms: s.terms,
    taxEnabled: s.taxEnabled,
    taxRate: s.taxRate || "0",
    discountType: s.discountType,
    discountValue: s.discountValue || "0",
    items: s.items.map((i) => ({
      id: i.id,
      kind: i.kind,
      material: i.material,
      description: i.description,
      quantity: i.quantity,
      unit: i.unit,
      unitPrice: i.unitPrice || "0",
      taxable: i.taxable,
      catalogItemId: i.catalogItemId,
    })),
  };
}

function addDaysIso(iso: string, days: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function InvoiceEditor({
  invoiceId,
  number,
  initial,
  branches,
  photos,
  canAddCustomer,
  storageReady,
  revisionOf,
}: {
  invoiceId: string;
  number: string;
  initial: EditorState;
  branches: { id: string; label: string }[];
  photos: EditorPhoto[];
  canAddCustomer: boolean;
  storageReady: boolean;
  revisionOf: string | null;
}) {
  const { t, lang } = useT();
  const router = useRouter();
  const [s, setS] = useState<EditorState>(initial);
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(toPayload(initial)));
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string; at?: Date } | null>(null);
  const [confirmFinal, setConfirmFinal] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(toPayload(s)) !== savedJson;
  const dirtyRef = useRef(dirty);
  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const set = <K extends keyof EditorState>(k: K, v: EditorState[K]) => setS((p) => ({ ...p, [k]: v }));
  const setItem = (id: string, patch: Partial<EditorLine>) =>
    setS((p) => ({ ...p, items: p.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }));
  const move = (idx: number, dir: -1 | 1) =>
    setS((p) => {
      const items = [...p.items];
      const j = idx + dir;
      if (j < 0 || j >= items.length) return p;
      [items[idx], items[j]] = [items[j], items[idx]];
      return { ...p, items };
    });

  // Live totals with the same exact arithmetic the server uses.
  const lineResults = s.items.map((i) => {
    try {
      return { cents: lineTotalCents(i.quantity || "0", i.unitPrice || "0"), error: null as string | null };
    } catch (e) {
      return { cents: null, error: e instanceof Error ? e.message : "Invalid" };
    }
  });
  const totals = useMemo(() => {
    try {
      return {
        r: calculateInvoice({
          lines: s.items.map((i) => ({ kind: i.kind, quantity: i.quantity || "0", unitPrice: i.unitPrice || "0", taxable: i.taxable })),
          taxEnabled: s.taxEnabled,
          taxRate: s.taxRate || "0",
          discountType: s.discountType,
          discountValue: s.discountValue || "0",
        }),
        error: null,
      };
    } catch (e) {
      return { r: null, error: e instanceof Error ? e.message : "Check the amounts." };
    }
  }, [s.items, s.taxEnabled, s.taxRate, s.discountType, s.discountValue]);

  async function save(): Promise<boolean> {
    const payload = toPayload(s);
    const r = await saveInvoiceDraft(invoiceId, payload);
    if (r.error) {
      setMessage({ tone: "error", text: r.error });
      return false;
    }
    setSavedJson(JSON.stringify(payload));
    setMessage({ tone: "ok", text: "Draft saved at {time}.", at: new Date() });
    return true;
  }

  const onSave = () => start(async () => void (await save()));
  const onPreview = () => {
    // Open the tab synchronously so pop-up blockers allow it, then load the PDF after saving.
    const tab = window.open("about:blank", "_blank");
    start(async () => {
      const ok = dirty ? await save() : true;
      if (ok && tab) tab.location.href = `/admin/invoices/${invoiceId}/pdf`;
      else tab?.close();
    });
  };
  const onFinalize = () =>
    start(async () => {
      const r = await finalizeInvoice(invoiceId, toPayload(s));
      if (r.error) {
        setMessage({ tone: "error", text: r.error });
        setConfirmFinal(false);
        return;
      }
      setSavedJson(JSON.stringify(toPayload(s)));
      router.push(r.url ?? `/admin/invoices/${invoiceId}`);
    });

  const addFromCatalog = (c: CatalogRow) => {
    setS((p) => ({
      ...p,
      items: [
        ...p.items,
        {
          id: crypto.randomUUID(),
          kind: c.kind as LineKind,
          material: c.name,
          description: c.description ?? "",
          quantity: "1",
          unit: c.unit,
          unitPrice: trimPrice(c.unitPrice),
          taxable: false,
          catalogItemId: c.id,
        },
      ],
    }));
    setCatalogOpen(false);
  };

  return (
    <div className="space-y-6 pb-32">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">{t("Draft invoice")}</p>
          <h1 className="text-2xl font-bold">{number}</h1>
          {revisionOf && <p className="text-sm text-muted-foreground">{t("Revision of {number}. The original is voided when this one is finalised.", { number: revisionOf })}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn onClick={onPreview} disabled={pending}><Eye /> {t("Preview PDF")}</Btn>
          <Btn variant="dark" onClick={onSave} disabled={pending || !dirty}><Save /> {dirty ? t("Save draft") : t("Saved")}</Btn>
        </div>
      </div>

      {message && <Notice tone={message.tone}>{message.at ? t(message.text, { time: message.at.toLocaleTimeString(lang === "en" ? [] : dateLocale(lang), { hour: "numeric", minute: "2-digit" }) }) : t(message.text)}</Notice>}

      <Panel title={t("Customer and branch")}>
        <div className="grid gap-4 md:grid-cols-2">
          <CustomerPicker
            value={s.customer.id ? s.customer : null}
            canAdd={canAddCustomer}
            onChange={(c) => {
              setS((p) => ({
                ...p,
                customer: c ?? { id: "", label: "", serviceAddress: null },
                jobAddress: c && !p.jobAddress && c.serviceAddress ? c.serviceAddress : p.jobAddress,
              }));
            }}
          />
          <Field label={t("Issuing branch")} htmlFor="branch">
            <select id="branch" className={inputCls} value={s.branchId} onChange={(e) => set("branchId", e.target.value)}>
              <option value="">{t("Choose a branch…")}</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>{b.label}</option>
              ))}
            </select>
          </Field>
        </div>
      </Panel>

      <Panel title={t("Invoice information")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("Invoice date")} htmlFor="invoiceDate">
            <input id="invoiceDate" type="date" className={inputCls} value={s.invoiceDate} onChange={(e) => set("invoiceDate", e.target.value)} required />
          </Field>
          <Field
            label={t("Due date")}
            htmlFor="dueDate"
            hint={
              <span className="flex flex-wrap gap-2">
                {[
                  ["On receipt", 0],
                  ["15 days", 15],
                  ["30 days", 30],
                ].map(([label, days]) => (
                  <button key={label} type="button" className="underline" onClick={() => set("dueDate", addDaysIso(s.invoiceDate, Number(days)))}>
                    {t(String(label))}
                  </button>
                ))}
              </span>
            }
          >
            <input id="dueDate" type="date" className={inputCls} value={s.dueDate} onChange={(e) => set("dueDate", e.target.value)} />
          </Field>
          <Field label={t("Project name")} htmlFor="projectName">
            <input id="projectName" className={inputCls} value={s.projectName} onChange={(e) => set("projectName", e.target.value)} />
          </Field>
          <Field label={t("PO / reference number")} htmlFor="poNumber">
            <input id="poNumber" className={inputCls} value={s.poNumber} onChange={(e) => set("poNumber", e.target.value)} />
          </Field>
          <Field label={t("Job address")} htmlFor="jobAddress" className="sm:col-span-2">
            <textarea id="jobAddress" rows={2} className={inputCls} value={s.jobAddress} onChange={(e) => set("jobAddress", e.target.value)} />
          </Field>
        </div>
      </Panel>

      <Panel
        title={t("Materials and charges")}
        description={t("Every line: what it is, how many, the unit and the price per unit. The line total is worked out for you.")}
      >
        <div className="space-y-3">
          {s.items.length === 0 && (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{t("No lines yet. Add a material below.")}</p>
          )}
          {s.items.map((item, idx) => {
            const lr = lineResults[idx];
            const pid = (k: string) => `line-${item.id}-${k}`;
            return (
              <div key={item.id} className="rounded-lg border bg-background p-3 sm:p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex size-7 items-center justify-center rounded-full bg-muted text-xs font-bold">{idx + 1}</span>
                    <select
                      aria-label={t("Line {n} type", { n: idx + 1 })}
                      className="min-h-9 rounded-md border bg-background px-2 text-sm font-medium"
                      value={item.kind}
                      onChange={(e) => setItem(item.id, { kind: e.target.value as LineKind })}
                    >
                      {(["MATERIAL", "LABOR", "EQUIPMENT", "OTHER"] as const).map((k) => (
                        <option key={k} value={k}>{t(KIND_LABEL[k])}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-1">
                    <Btn variant="ghost" className="min-h-9 px-2" aria-label={t("Move line {n} up", { n: idx + 1 })} disabled={idx === 0} onClick={() => move(idx, -1)}><ArrowUp /></Btn>
                    <Btn variant="ghost" className="min-h-9 px-2" aria-label={t("Move line {n} down", { n: idx + 1 })} disabled={idx === s.items.length - 1} onClick={() => move(idx, 1)}><ArrowDown /></Btn>
                    <Btn
                      variant="ghost"
                      className="min-h-9 px-2"
                      aria-label={t("Duplicate line {n}", { n: idx + 1 })}
                      onClick={() =>
                        setS((p) => {
                          const items = [...p.items];
                          items.splice(idx + 1, 0, { ...item, id: crypto.randomUUID() });
                          return { ...p, items };
                        })
                      }
                    >
                      <Copy />
                    </Btn>
                    <Btn
                      variant="ghost"
                      className="min-h-9 px-2 text-destructive"
                      aria-label={t("Remove line {n}", { n: idx + 1 })}
                      onClick={() => setS((p) => ({ ...p, items: p.items.filter((i) => i.id !== item.id) }))}
                    >
                      <Trash2 />
                    </Btn>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-12">
                  <Field label={item.kind === "MATERIAL" ? t("Material") : t("Item")} htmlFor={pid("m")} className="col-span-2 md:col-span-5">
                    <input id={pid("m")} className={inputCls} value={item.material} onChange={(e) => setItem(item.id, { material: e.target.value })} placeholder={item.kind === "MATERIAL" ? t("e.g. 2x4 lumber") : ""} />
                  </Field>
                  <Field label={t("Description")} htmlFor={pid("d")} className="col-span-2 md:col-span-7">
                    <input id={pid("d")} className={inputCls} value={item.description} onChange={(e) => setItem(item.id, { description: e.target.value })} placeholder={t("Optional details")} />
                  </Field>
                  <Field label={t("Quantity")} htmlFor={pid("q")} className="md:col-span-2">
                    <input id={pid("q")} className={inputCls} inputMode="decimal" value={item.quantity} onChange={(e) => setItem(item.id, { quantity: e.target.value })} />
                  </Field>
                  <Field label={t("Unit")} htmlFor={pid("u")} className="md:col-span-2">
                    <input id={pid("u")} className={inputCls} list="unit-options" value={item.unit} onChange={(e) => setItem(item.id, { unit: e.target.value })} />
                  </Field>
                  <Field label={t("Unit price ($)")} htmlFor={pid("p")} className="md:col-span-3">
                    <input id={pid("p")} className={inputCls} inputMode="decimal" value={item.unitPrice} onChange={(e) => setItem(item.id, { unitPrice: e.target.value })} placeholder="0.00" />
                  </Field>
                  <div className="flex items-end md:col-span-2">
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                      <input type="checkbox" className="size-5" checked={item.taxable} onChange={(e) => setItem(item.id, { taxable: e.target.checked })} />
                      {t("Taxable")}
                    </label>
                  </div>
                  <div className="col-span-2 flex flex-col items-end justify-end md:col-span-3">
                    <span className="text-xs text-muted-foreground">{t("Line total")}</span>
                    <span className="text-lg font-bold tabular-nums">{lr.cents !== null ? formatCents(lr.cents) : "—"}</span>
                  </div>
                </div>
                {lr.error && <p className="mt-2 text-sm text-destructive">{t(lr.error)}</p>}
                {item.catalogItemId && <p className="mt-2 text-xs text-muted-foreground">{t("From the catalog. Changing it here only changes this invoice.")}</p>}
              </div>
            );
          })}
          <datalist id="unit-options">
            {UNITS.map((u) => (
              <option key={u} value={u} label={lang === "en" ? undefined : t(u)} />
            ))}
          </datalist>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <Btn variant="primary" onClick={() => set("items", [...s.items, newLine("MATERIAL")])}><Plus /> {t("Add material")}</Btn>
            <Btn onClick={() => set("items", [...s.items, newLine("LABOR")])}><Plus /> {t("Labor")}</Btn>
            <Btn onClick={() => set("items", [...s.items, newLine("EQUIPMENT")])}><Plus /> {t("Equipment")}</Btn>
            <Btn onClick={() => set("items", [...s.items, newLine("OTHER")])}><Plus /> {t("Other charge")}</Btn>
            <Btn variant="dark" className="col-span-2" onClick={() => setCatalogOpen(true)}><BookOpen /> {t("Add from catalog")}</Btn>
          </div>
          {catalogOpen && <CatalogPicker onPick={addFromCatalog} onClose={() => setCatalogOpen(false)} />}
        </div>
      </Panel>

      <PhotoManager
        invoiceId={invoiceId}
        initial={photos}
        lines={s.items.map((i, idx) => ({ id: i.id, label: `${idx + 1}. ${i.material || t(KIND_LABEL[i.kind])}` }))}
        storageReady={storageReady}
        ensureSaved={async () => (dirty ? save() : true)}
        editablePdfFlag
      />

      <Panel title={t("Tax and discount")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-3">
            <label className="flex min-h-11 cursor-pointer items-center gap-3 font-medium">
              <input type="checkbox" className="size-5" checked={s.taxEnabled} onChange={(e) => set("taxEnabled", e.target.checked)} />
              {t("Charge sales tax on this invoice")}
            </label>
            {s.taxEnabled && (
              <Field label={t("Tax rate (%)")} htmlFor="taxRate" hint={t("Tax applies only to lines marked “Taxable”. Nothing is taxed automatically.")}>
                <input id="taxRate" className={inputCls} inputMode="decimal" value={s.taxRate} onChange={(e) => set("taxRate", e.target.value)} />
              </Field>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("Discount")} htmlFor="discountType">
              <select id="discountType" className={inputCls} value={s.discountType} onChange={(e) => set("discountType", e.target.value as EditorState["discountType"])}>
                <option value="NONE">{t("No discount")}</option>
                <option value="AMOUNT">{t("Amount ($)")}</option>
                <option value="PERCENT">{t("Percent (%)")}</option>
              </select>
            </Field>
            {s.discountType !== "NONE" && (
              <Field label={s.discountType === "AMOUNT" ? t("Amount ($)") : t("Percent (%)")} htmlFor="discountValue">
                <input id="discountValue" className={inputCls} inputMode="decimal" value={s.discountValue} onChange={(e) => set("discountValue", e.target.value)} />
              </Field>
            )}
          </div>
        </div>
      </Panel>

      <Panel title={t("Summary")}>
        {totals.error && <Notice tone="error">{t(totals.error)}</Notice>}
        {totals.r && (
          <dl className="ml-auto max-w-sm space-y-1.5 text-sm tabular-nums">
            {(
              [
                ["Materials", totals.r.materials],
                ["Labor", totals.r.labor],
                ["Equipment", totals.r.equipment],
                ["Other charges", totals.r.other],
              ] as const
            ).map(([l, v]) => (
              <div key={l} className="flex justify-between text-muted-foreground"><dt>{t(l)}</dt><dd>{formatCents(v)}</dd></div>
            ))}
            <div className="flex justify-between border-t pt-1.5 font-semibold"><dt>{t("Subtotal")}</dt><dd>{formatCents(totals.r.subtotal)}</dd></div>
            {totals.r.discount > BigInt(0) && (
              <div className="flex justify-between"><dt>{t("Discount")}</dt><dd>-{formatCents(totals.r.discount)}</dd></div>
            )}
            {s.taxEnabled && (
              <>
                <div className="flex justify-between text-muted-foreground"><dt>{t("Taxable amount")}</dt><dd>{formatCents(totals.r.taxableSubtotal)}</dd></div>
                <div className="flex justify-between"><dt>{t("Tax ({rate}%)", { rate: s.taxRate || 0 })}</dt><dd>{formatCents(totals.r.tax)}</dd></div>
              </>
            )}
            <div className="flex justify-between border-t-2 border-foreground pt-2 text-lg font-bold"><dt>{t("Invoice total")}</dt><dd>{formatCents(totals.r.total)}</dd></div>
          </dl>
        )}
      </Panel>

      <Panel title={t("Notes, payment instructions and terms")}>
        <div className="grid gap-4">
          <Field label={t("Notes for the customer")} htmlFor="notes" hint={t("Printed on the invoice.")}>
            <textarea id="notes" rows={3} className={inputCls} value={s.notes} onChange={(e) => set("notes", e.target.value)} />
          </Field>
          <Field label={t("Payment instructions")} htmlFor="paymentInstructions" hint={t("Printed on the invoice. Default text is set in Invoices → Settings.")}>
            <textarea id="paymentInstructions" rows={3} className={inputCls} value={s.paymentInstructions} onChange={(e) => set("paymentInstructions", e.target.value)} />
          </Field>
          <Field label={t("Terms and conditions")} htmlFor="terms" hint={t("Printed on the invoice.")}>
            <textarea id="terms" rows={3} className={inputCls} value={s.terms} onChange={(e) => set("terms", e.target.value)} />
          </Field>
          <Field
            label={t("Internal notes")}
            htmlFor="internalNotes"
            hint={<span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400"><Lock className="size-3" /> {t("Staff only. Never printed or shown to the customer.")}</span>}
          >
            <textarea id="internalNotes" rows={3} className={`${inputCls} border-amber-300 bg-amber-50/50 dark:bg-amber-950/20`} value={s.internalNotes} onChange={(e) => set("internalNotes", e.target.value)} />
          </Field>
        </div>
      </Panel>

      <Panel title={t("Finish")}>
        {confirmFinal ? (
          <div className="space-y-3">
            <Notice tone="warn">
              {t("Finalising saves the invoice exactly as it is now, locks it and marks it")} <strong>{t("Sent")}</strong>{t(". After that it can’t be edited; changes are made with a revision. Check the PDF preview first.")}
            </Notice>
            <div className="flex flex-wrap gap-2">
              <Btn variant="primary" disabled={pending} onClick={onFinalize}><CheckCircle2 /> {pending ? t("Finalising…") : t("Yes, finalise {number}", { number })}</Btn>
              <Btn onClick={() => setConfirmFinal(false)}>{t("Not yet")}</Btn>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <Btn variant="primary" disabled={pending || s.items.length === 0 || !s.customer.id} onClick={() => setConfirmFinal(true)}>
                <CheckCircle2 /> {t("Finalise and mark sent")}
              </Btn>
              <Btn onClick={onPreview} disabled={pending}><Eye /> {t("Preview PDF")}</Btn>
            </div>
            {confirmDelete ? (
              <span className="flex flex-wrap items-center gap-2 text-sm">
                {t("Delete this draft and its photos?")}
                <Btn variant="danger" disabled={pending} onClick={() => start(async () => {
                  const r = await deleteInvoiceDraft(invoiceId);
                  if (r?.error) setMessage({ tone: "error", text: r.error });
                })}>{t("Delete draft")}</Btn>
                <Btn onClick={() => setConfirmDelete(false)}>{t("Keep")}</Btn>
              </span>
            ) : (
              <Btn variant="dangerOutline" onClick={() => setConfirmDelete(true)}><Trash2 /> {t("Delete draft")}</Btn>
            )}
          </div>
        )}
      </Panel>

      {/* Always-visible total and save on small screens */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 p-3 shadow-lg backdrop-blur lg:left-64">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div>
            <p className="text-xs text-muted-foreground">{dirty ? t("Unsaved changes") : t("All changes saved")}</p>
            <p className="text-lg font-bold tabular-nums">{totals.r ? formatCents(totals.r.total) : "—"}</p>
          </div>
          <Btn variant="dark" onClick={onSave} disabled={pending || !dirty}><Save /> {pending ? t("Saving…") : dirty ? t("Save") : t("Saved")}</Btn>
        </div>
      </div>
    </div>
  );
}

function CatalogPicker({ onPick, onClose }: { onPick: (c: CatalogRow) => void; onClose: () => void }) {
  const { t } = useT();
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<CatalogRow[] | null>(null);
  useEffect(() => {
    let off = false;
    const timer = setTimeout(async () => {
      const r = await searchCatalog(q);
      if (!off) setRows(r);
    }, 200);
    return () => {
      off = true;
      clearTimeout(timer);
    };
  }, [q]);
  return (
    <div className="rounded-lg border-2 border-secondary/40 p-3">
      <div className="mb-2 flex gap-2">
        <input autoFocus className={inputCls} placeholder={t("Search the catalog")} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t("Search the catalog")} />
        <Btn onClick={onClose}>{t("Close")}</Btn>
      </div>
      {rows === null ? (
        <p className="p-2 text-sm text-muted-foreground">{t("Loading…")}</p>
      ) : rows.length === 0 ? (
        <p className="p-2 text-sm text-muted-foreground">{q ? t("No catalog items match.") : t("No catalog items yet. Add them in Invoices → Catalog.")}</p>
      ) : (
        <ul className="max-h-72 divide-y overflow-y-auto">
          {rows.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => onPick(r)} className="flex min-h-11 w-full items-center justify-between gap-3 px-2 py-2 text-left hover:bg-muted">
                <span>
                  <span className="block font-medium">{r.name}</span>
                  <span className="block text-xs text-muted-foreground">{[t(KIND_LABEL[r.kind]), r.category, r.sku].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="whitespace-nowrap text-sm font-semibold">${trimPrice(r.unitPrice)} / {r.unit}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
