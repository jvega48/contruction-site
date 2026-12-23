"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Lock, Save } from "lucide-react";
import { Btn, Field, inputCls, Notice, Panel } from "@/components/invoicing/ui";
import { useT } from "@/lib/admin-i18n/client";
import { CustomerPicker, type PickedCustomer } from "@/components/invoicing/customer-picker";
import { saveProject } from "./gallery-actions";

export type ProjectFormValues = {
  name: string;
  category: string;
  summary: string;
  description: string;
  location: string;
  completionDate: string;
  scopeOfWork: string;
  materialsUsed: string;
  internalNotes: string;
  reference: string;
  address: string;
  budget: string;
  customer: PickedCustomer | null;
};

export const EMPTY_PROJECT: ProjectFormValues = {
  name: "",
  category: "",
  summary: "",
  description: "",
  location: "",
  completionDate: "",
  scopeOfWork: "",
  materialsUsed: "",
  internalNotes: "",
  reference: "",
  address: "",
  budget: "",
  customer: null,
};

export function ProjectForm({
  projectId,
  initial,
  categories,
  standardCategories,
  canAddCustomer,
}: {
  projectId: string | null;
  initial: ProjectFormValues;
  categories: string[];
  /** Built-in types, shown with their translated name next to the stored one. */
  standardCategories: readonly string[];
  canAddCustomer: boolean;
}) {
  const router = useRouter();
  const { t, lang } = useT();
  const [v, setV] = useState(initial);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function set<K extends keyof ProjectFormValues>(k: K, value: ProjectFormValues[K]) {
    setV((s) => ({ ...s, [k]: value }));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      setError(null);
      setFieldErrors({});
      const r = await saveProject(projectId, {
        name: v.name,
        category: v.category,
        summary: v.summary,
        description: v.description,
        location: v.location,
        completionDate: v.completionDate,
        scopeOfWork: v.scopeOfWork,
        materialsUsed: v.materialsUsed,
        internalNotes: v.internalNotes,
        reference: v.reference,
        address: v.address,
        budget: v.budget,
        clientId: v.customer?.id ?? "",
      });
      if ("error" in r) {
        setError(r.error);
        setFieldErrors(r.fieldErrors ?? {});
        return;
      }
      router.push(`/admin/projects/${r.id}?saved=1`);
      router.refresh();
    });
  }

  const err = (k: string) => fieldErrors[k] && <span className="text-destructive">{t(fieldErrors[k])}</span>;

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      {error && <Notice tone="error">{t(error)}</Notice>}

      <Panel title={t("Public details")} description={t("Shown on the website once the project is published.")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("Project name")} htmlFor="name" className="sm:col-span-2" hint={err("name")}>
            <input id="name" required className={inputCls} value={v.name} onChange={(e) => set("name", e.target.value)} maxLength={160} />
          </Field>
          <Field label={t("Project type")} htmlFor="category" hint={err("category") || t("Pick one (Residential, Roofing, Remodeling…) or type your own.")}>
            <input id="category" list="project-categories" className={inputCls} value={v.category} onChange={(e) => set("category", e.target.value)} maxLength={60} />
            <datalist id="project-categories">
              {categories.map((c) => (
                <option key={c} value={c} label={lang === "es" && standardCategories.includes(c) ? t(c) : undefined} />
              ))}
            </datalist>
          </Field>
          <Field label={t("General location")} htmlFor="location" hint={err("location") || t("City or area only, e.g. “Anaheim, CA”. Never a street address.")}>
            <input id="location" className={inputCls} value={v.location} onChange={(e) => set("location", e.target.value)} maxLength={120} />
          </Field>
          <Field label={t("Completion date")} htmlFor="completionDate" hint={err("completionDate")}>
            <input id="completionDate" type="date" className={inputCls} value={v.completionDate} onChange={(e) => set("completionDate", e.target.value)} />
          </Field>
          <Field label={t("Short summary")} htmlFor="summary" className="sm:col-span-2" hint={err("summary") || t("One or two sentences for the gallery card. {n}/300", { n: v.summary.length })}>
            <textarea id="summary" rows={2} className={inputCls} value={v.summary} onChange={(e) => set("summary", e.target.value)} maxLength={300} />
          </Field>
          <Field label={t("Detailed description")} htmlFor="description" className="sm:col-span-2" hint={err("description")}>
            <textarea id="description" rows={6} className={inputCls} value={v.description} onChange={(e) => set("description", e.target.value)} maxLength={8000} />
          </Field>
          <Field label={t("Scope of work performed")} htmlFor="scopeOfWork" className="sm:col-span-2" hint={err("scopeOfWork") || t("One item per line shows as a list.")}>
            <textarea id="scopeOfWork" rows={4} className={inputCls} value={v.scopeOfWork} onChange={(e) => set("scopeOfWork", e.target.value)} maxLength={4000} />
          </Field>
          <Field label={t("Materials or services used")} htmlFor="materialsUsed" className="sm:col-span-2" hint={err("materialsUsed") || t("Optional. One item per line.")}>
            <textarea id="materialsUsed" rows={3} className={inputCls} value={v.materialsUsed} onChange={(e) => set("materialsUsed", e.target.value)} maxLength={2000} />
          </Field>
        </div>
      </Panel>

      <Panel
        title={
          <span className="inline-flex items-center gap-2">
            <Lock className="size-4" /> {t("Private details")}
          </span>
        }
        description={t("Staff only. Never shown on the website.")}
        className="border-amber-300/70 bg-amber-50/40 dark:bg-amber-950/20"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <span className="block text-sm font-medium">{t("Customer (optional)")}</span>
            <CustomerPicker value={v.customer} onChange={(c) => set("customer", c)} canAdd={canAddCustomer} />
            {err("clientId")}
          </div>
          <Field label={t("Customer or job reference")} htmlFor="reference" hint={err("reference")}>
            <input id="reference" className={inputCls} value={v.reference} onChange={(e) => set("reference", e.target.value)} maxLength={120} />
          </Field>
          <Field label={t("Budget (optional)")} htmlFor="budget" hint={err("budget")}>
            <input id="budget" inputMode="decimal" className={inputCls} value={v.budget} onChange={(e) => set("budget", e.target.value)} placeholder="0.00" />
          </Field>
          <Field label={t("Job-site address")} htmlFor="address" className="sm:col-span-2" hint={err("address")}>
            <textarea id="address" rows={2} className={inputCls} value={v.address} onChange={(e) => set("address", e.target.value)} maxLength={500} />
          </Field>
          <Field label={t("Internal notes")} htmlFor="internalNotes" className="sm:col-span-2" hint={err("internalNotes")}>
            <textarea id="internalNotes" rows={3} className={inputCls} value={v.internalNotes} onChange={(e) => set("internalNotes", e.target.value)} maxLength={4000} />
          </Field>
        </div>
      </Panel>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center justify-end gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border">
        <span className="mr-auto text-xs text-muted-foreground">
          {projectId ? t("Saving doesn’t change whether the project is published.") : t("New projects start as private drafts.")}
        </span>
        <Btn type="button" onClick={() => router.back()}>{t("Cancel")}</Btn>
        <Btn type="submit" variant="primary" disabled={pending}>
          <Save /> {pending ? t("Saving…") : projectId ? t("Save changes") : t("Save draft")}
        </Btn>
      </div>
    </form>
  );
}
