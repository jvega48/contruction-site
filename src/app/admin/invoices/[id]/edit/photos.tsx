"use client";

import { useRef, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Camera, ImagePlus, Trash2 } from "lucide-react";
import { Btn, inputCls, Notice, Panel } from "@/components/invoicing/ui";
import { deleteAttachment, reorderAttachments, updateAttachment } from "../../attachment-actions";

export type EditorPhoto = {
  id: string;
  fileName: string;
  caption: string | null;
  showOnInvoice: boolean;
  lineItemId: string | null;
  sizeBytes: number;
  width: number | null;
  height: number | null;
};

const MAX_INPUT_BYTES = 30 * 1024 * 1024; // what we accept from the camera before shrinking
const MAX_EDGE = 2000; // px; plenty for a printed invoice
const QUALITY = 0.82;

/** Shrinks a photo in the browser and re-encodes it as JPEG (also strips location metadata). */
async function compress(file: File): Promise<Blob> {
  if (file.size > MAX_INPUT_BYTES) throw new Error(`${file.name} is larger than 30 MB.`);
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`${file.name} could not be read. Use a JPEG or PNG photo.`);
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser can’t process photos.");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", QUALITY));
  if (!blob) throw new Error(`${file.name} could not be converted.`);
  return blob;
}

function kb(n: number) {
  return n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`;
}

export function PhotoManager({
  invoiceId,
  initial,
  lines,
  storageReady,
  ensureSaved,
  editablePdfFlag,
  canEdit = true,
}: {
  invoiceId: string;
  initial: EditorPhoto[];
  lines: { id: string; label: string }[];
  storageReady: boolean;
  ensureSaved?: () => Promise<boolean>;
  /** False once the invoice is finalised: which photos print can no longer change. */
  editablePdfFlag: boolean;
  canEdit?: boolean;
}) {
  const [photos, setPhotos] = useState(initial);
  const [progress, setProgress] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [drag, setDrag] = useState(false);
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  async function upload(files: FileList | File[]) {
    const list = Array.from(files).filter((f) => f.type.startsWith("image/") || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name));
    if (!list.length) {
      setErrors(["Choose photo files (JPEG or PNG)."]);
      return;
    }
    const errs: string[] = [];
    for (const [i, file] of list.entries()) {
      setProgress(`Uploading ${i + 1} of ${list.length}…`);
      try {
        const blob = await compress(file);
        const form = new FormData();
        form.append("file", blob, file.name.replace(/\.[^.]+$/, "") + ".jpg");
        const res = await fetch(`/admin/invoices/${invoiceId}/attachments`, { method: "POST", body: form });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error ?? `Upload failed (${res.status}).`);
        setPhotos((p) => [...p, body.attachment as EditorPhoto]);
      } catch (e) {
        errs.push(e instanceof Error ? e.message : `${file.name} failed to upload.`);
      }
    }
    setProgress(null);
    setErrors(errs);
  }

  function patch(id: string, change: Partial<EditorPhoto>) {
    const photo = photos.find((p) => p.id === id);
    if (!photo) return;
    const next = { ...photo, ...change };
    setPhotos((p) => p.map((x) => (x.id === id ? next : x)));
    start(async () => {
      if (change.lineItemId && ensureSaved && !(await ensureSaved())) {
        setPhotos((p) => p.map((x) => (x.id === id ? photo : x)));
        return;
      }
      const r = await updateAttachment(id, { caption: next.caption, showOnInvoice: next.showOnInvoice, lineItemId: next.lineItemId });
      if (r.error) {
        setErrors([r.error]);
        setPhotos((p) => p.map((x) => (x.id === id ? photo : x)));
      }
    });
  }

  function move(idx: number, dir: -1 | 1) {
    const j = idx + dir;
    if (j < 0 || j >= photos.length) return;
    const next = [...photos];
    [next[idx], next[j]] = [next[j], next[idx]];
    setPhotos(next);
    start(async () => {
      const r = await reorderAttachments(invoiceId, next.map((p) => p.id));
      if (r.error) setErrors([r.error]);
    });
  }

  const onPdf = photos.filter((p) => p.showOnInvoice).length;

  return (
    <Panel
      id="photos"
      title="Photos"
      description={
        editablePdfFlag
          ? `Photos are internal by default. Turn on “Show on invoice PDF” for photos the customer should see. ${onPdf} of ${photos.length} on the PDF.`
          : "This invoice is finalised: the photos on its PDF are fixed. You can still add internal photos."
      }
    >
      {!storageReady ? (
        <Notice tone="warn">Photo storage is not configured yet, so photos can’t be uploaded. An administrator needs to connect Supabase Storage.</Notice>
      ) : (
        canEdit && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              void upload(e.dataTransfer.files);
            }}
            className={`mb-4 flex flex-col items-center gap-3 rounded-xl border-2 border-dashed p-6 text-center transition-colors ${drag ? "border-secondary bg-secondary/5" : ""}`}
          >
            <p className="text-sm text-muted-foreground">Drag photos here, or</p>
            <div className="flex flex-wrap justify-center gap-2">
              <Btn variant="dark" onClick={() => fileRef.current?.click()} disabled={!!progress}><ImagePlus /> Choose photos</Btn>
              <Btn onClick={() => cameraRef.current?.click()} disabled={!!progress} className="sm:hidden"><Camera /> Take photo</Btn>
            </div>
            <p className="text-xs text-muted-foreground">JPEG or PNG. Large photos are resized automatically before upload.</p>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { if (e.target.files) void upload(e.target.files); e.target.value = ""; }} />
            <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { if (e.target.files) void upload(e.target.files); e.target.value = ""; }} />
            {progress && <p role="status" className="text-sm font-medium">{progress}</p>}
          </div>
        )
      )}
      {errors.length > 0 && (
        <div className="mb-4">
          <Notice tone="error">{errors.map((e, i) => <p key={i}>{e}</p>)}</Notice>
        </div>
      )}
      {photos.length === 0 ? (
        <p className="text-sm text-muted-foreground">No photos attached.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {photos.map((p, idx) => (
            <li key={p.id} className="overflow-hidden rounded-lg border bg-background">
              <a href={`/admin/invoices/files/${p.id}`} target="_blank" rel="noreferrer" className="block bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element -- private, auth-checked image route */}
                <img src={`/admin/invoices/files/${p.id}`} alt={p.caption || p.fileName} className="h-48 w-full object-contain" loading="lazy" />
              </a>
              <div className="space-y-2 p-3">
                <p className="truncate text-xs text-muted-foreground">{p.fileName} · {kb(p.sizeBytes)}{p.width ? ` · ${p.width}×${p.height}` : ""}</p>
                <input
                  className={inputCls}
                  placeholder="Caption"
                  aria-label="Photo caption"
                  defaultValue={p.caption ?? ""}
                  disabled={!canEdit}
                  onBlur={(e) => e.target.value !== (p.caption ?? "") && patch(p.id, { caption: e.target.value || null })}
                />
                <select
                  className={inputCls}
                  aria-label="Linked line"
                  value={p.lineItemId ?? ""}
                  disabled={!canEdit}
                  onChange={(e) => patch(p.id, { lineItemId: e.target.value || null })}
                >
                  <option value="">Not linked to a line</option>
                  {lines.map((l) => (
                    <option key={l.id} value={l.id}>{l.label}</option>
                  ))}
                </select>
                <label className={`flex min-h-11 items-center gap-2 text-sm font-medium ${editablePdfFlag && canEdit ? "cursor-pointer" : "opacity-70"}`}>
                  <input
                    type="checkbox"
                    className="size-5"
                    checked={p.showOnInvoice}
                    disabled={!editablePdfFlag || !canEdit}
                    onChange={(e) => patch(p.id, { showOnInvoice: e.target.checked })}
                  />
                  {p.showOnInvoice ? "Shown on invoice PDF" : "Internal only"}
                </label>
                {canEdit && (
                  <div className="flex justify-between gap-1">
                    <span className="flex gap-1">
                      <Btn variant="ghost" className="min-h-9 px-2" aria-label="Move photo earlier" disabled={idx === 0 || pending} onClick={() => move(idx, -1)}><ArrowUp /></Btn>
                      <Btn variant="ghost" className="min-h-9 px-2" aria-label="Move photo later" disabled={idx === photos.length - 1 || pending} onClick={() => move(idx, 1)}><ArrowDown /></Btn>
                    </span>
                    {(editablePdfFlag || !p.showOnInvoice) && (
                      <Btn
                        variant="dangerOutline"
                        className="min-h-9"
                        disabled={pending}
                        onClick={() =>
                          start(async () => {
                            const r = await deleteAttachment(p.id);
                            if (r.error) setErrors([r.error]);
                            else setPhotos((x) => x.filter((y) => y.id !== p.id));
                          })
                        }
                      >
                        <Trash2 /> Remove
                      </Btn>
                    )}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
