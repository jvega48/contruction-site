"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Sparkles, X } from "lucide-react";
import { LineItemsEditor } from "@/components/admin/line-items-editor";
import { compress } from "@/components/invoicing/compress-image";
import { Notice } from "@/components/invoicing/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/lib/admin-i18n/client";
import type { EstimateDraft } from "@/lib/estimate-ai";
import { computeEstimateTotal } from "@/lib/estimate-math";
import { MAX_ESTIMATE_BYTES, MAX_ESTIMATE_PHOTOS } from "@/lib/estimate-photos";

type Photo = { id: number; blob: Blob; url: string };
const START = { laborCost: "0", materialCost: "0", equipmentCost: "0", marginPct: "15", taxRate: "0", discount: "0", notes: "" };
const NUMBERS = [
  { id: "laborCost", label: "Labor cost", step: "0.01" },
  { id: "materialCost", label: "Material cost", step: "0.01" },
  { id: "equipmentCost", label: "Equipment cost", step: "0.01" },
  { id: "marginPct", label: "Margin (%)", step: "0.1" },
  { id: "taxRate", label: "Tax rate (%)", step: "0.01" },
  { id: "discount", label: "Discount ($)", step: "0.01" },
] as const;

/** The estimate's lines, costs and notes, which staff can type or have drafted from photos. */
export function EstimateBody({ aiReady }: { aiReady: boolean }) {
  const { t } = useT();
  const [v, setV] = useState(START);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [instructions, setInstructions] = useState("");
  const [draft, setDraft] = useState<{ n: number; data: EstimateDraft } | null>(null);
  const [busy, setBusy] = useState<"photos" | "ai" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const nextId = useRef(1);
  const urls = useRef(new Set<string>());

  useEffect(() => {
    const all = urls.current;
    return () => all.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  async function add(files: File[]) {
    if (!files.length || busy) return;
    setError(null);
    if (photos.length + files.length > MAX_ESTIMATE_PHOTOS) return setError(`Use at most ${MAX_ESTIMATE_PHOTOS} photos.`);
    setBusy("photos");
    try {
      for (const file of files) {
        const blob = await compress(file, 1568);
        const url = URL.createObjectURL(blob);
        urls.current.add(url);
        const id = nextId.current++;
        setPhotos((p) => [...p, { id, blob, url }]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "The upload could not be read. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function generate() {
    setError(null);
    if (photos.reduce((n, p) => n + p.blob.size, 0) > MAX_ESTIMATE_BYTES) {
      return setError("Those photos are too large together. Remove one and try again.");
    }
    setBusy("ai");
    try {
      const body = new FormData();
      photos.forEach((p) => body.append("photo", p.blob, `photo-${p.id}.jpg`));
      body.set("instructions", instructions);
      const res = await fetch("/admin/estimates/generate", { method: "POST", body });
      if (res.redirected) return setError("Your session has ended. Sign in again in another tab, then try again.");
      const r = (await res.json().catch(() => null)) as { draft?: EstimateDraft; error?: string } | null;
      const d = r?.draft;
      if (!d) return setError(r?.error ?? "The AI could not finish this estimate. Try again, or use fewer photos.");
      setDraft((prev) => ({ n: (prev?.n ?? 0) + 1, data: d }));
      setV((s) => ({
        ...s,
        laborCost: String(d.laborCost),
        materialCost: String(d.materialCost),
        equipmentCost: String(d.equipmentCost),
        taxRate: d.taxRate === null ? s.taxRate : String(d.taxRate),
        discount: d.discount === null ? s.discount : String(d.discount),
        notes: d.notes,
      }));
    } catch {
      setError("Could not reach the website. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  }

  const total = computeEstimateTotal({
    laborCost: Number(v.laborCost) || 0,
    materialCost: Number(v.materialCost) || 0,
    equipmentCost: Number(v.equipmentCost) || 0,
    marginPct: Number(v.marginPct) || 0,
    taxRate: Number(v.taxRate) || 0,
    discount: Number(v.discount) || 0,
  });

  return (
    <>
      <section
        aria-labelledby="ai-title"
        className="space-y-3 rounded-lg border border-dashed p-4"
        onPaste={(e) => {
          const files = [...e.clipboardData.files].filter((f) => f.type.startsWith("image/"));
          if (files.length && aiReady) {
            e.preventDefault();
            void add(files);
          }
        }}
      >
        <div>
          <h2 id="ai-title" className="flex items-center gap-2 font-semibold">
            <Sparkles className="h-4 w-4 text-secondary" /> {t("Generate from photos")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t("Add job photos, or screenshots of messages, notes or price lists. The AI fills in the estimate below for you to check.")}
          </p>
        </div>
        {!aiReady && <Notice tone="warn">{t("Photo estimates are not set up yet. An administrator needs to add an Anthropic API key.")}</Notice>}

        {photos.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {photos.map((p, i) => (
              <li key={p.id} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- local preview of a file that is not uploaded yet */}
                <img src={p.url} alt={t("Photo {n}", { n: i + 1 })} className="h-20 w-20 rounded-md border object-cover" />
                <button
                  type="button"
                  aria-label={t("Remove photo {n}", { n: i + 1 })}
                  disabled={busy !== null}
                  onClick={() => setPhotos((all) => all.filter((x) => x.id !== p.id))}
                  className="absolute -right-2 -top-2 rounded-full border bg-background p-1 shadow-sm"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="aiInstructions">{t("Describe the job (optional)")}</Label>
          <Textarea
            id="aiInstructions"
            rows={2}
            maxLength={2000}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder={t("Example: replace the tub with a walk-in shower, 5 ft by 3 ft.")}
          />
        </div>

        <input
          ref={picker}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          hidden
          data-testid="estimate-photos"
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = "";
            void add(files);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={!aiReady || busy !== null || photos.length >= MAX_ESTIMATE_PHOTOS} onClick={() => picker.current?.click()}>
            <ImagePlus className="mr-1 h-4 w-4" /> {busy === "photos" ? t("Preparing photos…") : t("Add photos")}
          </Button>
          <Button type="button" disabled={!aiReady || busy !== null || photos.length === 0} onClick={generate}>
            <Sparkles className="mr-1 h-4 w-4" /> {busy === "ai" ? t("Reading photos… this can take a minute") : t("Generate estimate")}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          {t("Up to {n} photos. They are sent to Anthropic’s AI to be read and are not saved with the estimate. Generating replaces the line items, costs and notes below.", { n: MAX_ESTIMATE_PHOTOS })}
        </p>
        {error && <Notice tone="error">{t(error)}</Notice>}
        {draft && !error && (
          <Notice tone="warn">
            <p className="font-semibold">{t("Draft ready. Check every line before you send it.")}</p>
            {draft.data.suggestedPrices.length > 0 && (
              <>
                <p className="mt-2">{t("These prices are AI suggestions, not taken from your photos:")}</p>
                <ul className="list-disc pl-5">{draft.data.suggestedPrices.map((s, i) => <li key={i}>{s}</li>)}</ul>
              </>
            )}
            {draft.data.questions.length > 0 && (
              <>
                <p className="mt-2">{t("Confirm before sending:")}</p>
                <ul className="list-disc pl-5">{draft.data.questions.map((s, i) => <li key={i}>{s}</li>)}</ul>
              </>
            )}
          </Notice>
        )}
      </section>

      <div className="space-y-1.5">
        <Label>{t("Line items")}</Label>
        <LineItemsEditor key={draft?.n ?? 0} initial={draft?.data.lineItems} />
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {NUMBERS.map((f) => (
          <div key={f.id} className="space-y-1.5">
            <Label htmlFor={f.id}>{t(f.label)}</Label>
            <Input id={f.id} name={f.id} type="number" step={f.step} value={v[f.id]} onChange={(e) => setV((s) => ({ ...s, [f.id]: e.target.value }))} />
          </div>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        {t("The total uses the labor, material and equipment costs, plus margin and tax. If you change a line item, update its cost too.")}{" "}
        <strong className="text-foreground" data-testid="estimate-total">
          {t("Total")}: {total.toLocaleString("en-US", { style: "currency", currency: "USD" })}
        </strong>
      </p>

      <div className="space-y-1.5">
        <Label htmlFor="notes">{t("Notes")}</Label>
        <Textarea id="notes" name="notes" rows={4} value={v.notes} onChange={(e) => setV((s) => ({ ...s, notes: e.target.value }))} />
      </div>
    </>
  );
}
