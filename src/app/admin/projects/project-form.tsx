"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Lock, Save } from "lucide-react";
import { Btn, Field, inputCls, Notice, Panel } from "@/components/invoicing/ui";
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
  canAddCustomer,
}: {
  projectId: string | null;
  initial: ProjectFormValues;
  categories: string[];
  canAddCustomer: boolean;
}) {
  const router = useRouter();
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

  const err = (k: string) => fieldErrors[k] && <span className="text-destructive">{fieldErrors[k]}</span>;

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      {error && <Notice tone="error">{error}</Notice>}

      <Panel title="Public details" description="Shown on the website once the project is published.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Project name" htmlFor="name" className="sm:col-span-2" hint={err("name")}>
            <input id="name" required className={inputCls} value={v.name} onChange={(e) => set("name", e.target.value)} maxLength={160} />
          </Field>
          <Field label="Project type" htmlFor="category" hint={err("category") || "Pick one (Residential, Roofing, Remodeling…) or type your own."}>
            <input id="category" list="project-categories" className={inputCls} value={v.category} onChange={(e) => set("category", e.target.value)} maxLength={60} />
            <datalist id="project-categories">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
          <Field label="General location" htmlFor="location" hint={err("location") || "City or area only, e.g. “Anaheim, CA”. Never a street address."}>
            <input id="location" className={inputCls} value={v.location} onChange={(e) => set("location", e.target.value)} maxLength={120} />
          </Field>
          <Field label="Completion date" htmlFor="completionDate" hint={err("completionDate")}>
            <input id="completionDate" type="date" className={inputCls} value={v.completionDate} onChange={(e) => set("completionDate", e.target.value)} />
          </Field>
          <Field label="Short summary" htmlFor="summary" className="sm:col-span-2" hint={err("summary") || `One or two sentences for the gallery card. ${v.summary.length}/300`}>
            <textarea id="summary" rows={2} className={inputCls} value={v.summary} onChange={(e) => set("summary", e.target.value)} maxLength={300} />
          </Field>
          <Field label="Detailed description" htmlFor="description" className="sm:col-span-2" hint={err("description")}>
            <textarea id="description" rows={6} className={inputCls} value={v.description} onChange={(e) => set("description", e.target.value)} maxLength={8000} />
          </Field>
          <Field label="Scope of work performed" htmlFor="scopeOfWork" className="sm:col-span-2" hint={err("scopeOfWork") || "One item per line shows as a list."}>
            <textarea id="scopeOfWork" rows={4} className={inputCls} value={v.scopeOfWork} onChange={(e) => set("scopeOfWork", e.target.value)} maxLength={4000} />
          </Field>
          <Field label="Materials or services used" htmlFor="materialsUsed" className="sm:col-span-2" hint={err("materialsUsed") || "Optional. One item per line."}>
            <textarea id="materialsUsed" rows={3} className={inputCls} value={v.materialsUsed} onChange={(e) => set("materialsUsed", e.target.value)} maxLength={2000} />
          </Field>
        </div>
      </Panel>

      <Panel
        title={
          <span className="inline-flex items-center gap-2">
            <Lock className="size-4" /> Private details
          </span>
        }
        description="Staff only. Never shown on the website."
        className="border-amber-300/70 bg-amber-50/40 dark:bg-amber-950/20"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <span className="block text-sm font-medium">Customer (optional)</span>
            <CustomerPicker value={v.customer} onChange={(c) => set("customer", c)} canAdd={canAddCustomer} />
            {err("clientId")}
          </div>
          <Field label="Customer or job reference" htmlFor="reference" hint={err("reference")}>
            <input id="reference" className={inputCls} value={v.reference} onChange={(e) => set("reference", e.target.value)} maxLength={120} />
          </Field>
          <Field label="Budget (optional)" htmlFor="budget" hint={err("budget")}>
            <input id="budget" inputMode="decimal" className={inputCls} value={v.budget} onChange={(e) => set("budget", e.target.value)} placeholder="0.00" />
          </Field>
          <Field label="Job-site address" htmlFor="address" className="sm:col-span-2" hint={err("address")}>
            <textarea id="address" rows={2} className={inputCls} value={v.address} onChange={(e) => set("address", e.target.value)} maxLength={500} />
          </Field>
          <Field label="Internal notes" htmlFor="internalNotes" className="sm:col-span-2" hint={err("internalNotes")}>
            <textarea id="internalNotes" rows={3} className={inputCls} value={v.internalNotes} onChange={(e) => set("internalNotes", e.target.value)} maxLength={4000} />
          </Field>
        </div>
      </Panel>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center justify-end gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border">
        <span className="mr-auto text-xs text-muted-foreground">
          {projectId ? "Saving doesn’t change whether the project is published." : "New projects start as private drafts."}
        </span>
        <Btn type="button" onClick={() => router.back()}>Cancel</Btn>
        <Btn type="submit" variant="primary" disabled={pending}>
          <Save /> {pending ? "Saving…" : projectId ? "Save changes" : "Save draft"}
        </Btn>
      </div>
    </form>
  );
}
