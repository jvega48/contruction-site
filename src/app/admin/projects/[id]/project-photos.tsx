"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Camera, ImagePlus, RefreshCw, Star, Trash2 } from "lucide-react";
import { Btn, inputCls, Notice } from "@/components/invoicing/ui";
import { compress } from "@/components/invoicing/compress-image";
import { deleteProjectPhoto, reorderProjectPhotos, setCoverPhoto, updateProjectPhoto } from "../gallery-actions";

export type ManagedPhoto = {
  id: string;
  fileName: string;
  caption: string | null;
  description: string | null;
  isCover: boolean;
  showOnSite: boolean;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  version: number;
};

function kb(n: number) {
  return n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`;
}

type Pending = { key: string; name: string; preview: string; state: "uploading" | "error"; error?: string };

export function ProjectPhotos({
  projectId,
  initial,
  canEdit,
  maxPhotos,
}: {
  projectId: string;
  initial: ManagedPhoto[];
  canEdit: boolean;
  maxPhotos: number;
}) {
  const router = useRouter();
  const [photos, setPhotos] = useState(initial);
  const [pending, setPending] = useState<Pending[]>([]);
  const [message, setMessage] = useState<{ tone: "error" | "ok"; text: string } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const replaceTarget = useRef<string | null>(null);

  async function send(file: File, replaceId?: string): Promise<ManagedPhoto> {
    const blob = await compress(file);
    const form = new FormData();
    form.append("file", blob, file.name.replace(/\.[^.]+$/, "") + ".jpg");
    if (replaceId) form.append("replace", replaceId);
    const res = await fetch(`/admin/projects/${projectId}/photos`, { method: "POST", body: form });
    const body = await res.json().catch(() => ({ error: `Upload failed (${res.status}).` }));
    if (!res.ok) throw new Error(body.error ?? `Upload failed (${res.status}).`);
    return body.photo as ManagedPhoto;
  }

  async function upload(list: FileList | File[]) {
    setMessage(null);
    const files = Array.from(list).filter((f) => f.size > 0);
    if (!files.length) return;
    const room = maxPhotos - photos.length;
    if (files.length > room) {
      setMessage({ tone: "error", text: `A project can have at most ${maxPhotos} photos; ${room} more can be added.` });
      files.splice(Math.max(0, room));
    }
    let failed = 0;
    for (const file of files) {
      const key = `${file.name}-${file.size}-${Math.random()}`;
      const preview = URL.createObjectURL(file);
      setPending((p) => [...p, { key, name: file.name, preview, state: "uploading" }]);
      try {
        const photo = await send(file);
        setPhotos((p) => [...p, photo]);
        setPending((p) => p.filter((x) => x.key !== key));
        URL.revokeObjectURL(preview);
      } catch (e) {
        failed++;
        setPending((p) => p.map((x) => (x.key === key ? { ...x, state: "error", error: e instanceof Error ? e.message : "Upload failed." } : x)));
      }
    }
    if (!failed) setMessage({ tone: "ok", text: files.length === 1 ? "Photo uploaded." : `${files.length} photos uploaded.` });
    router.refresh();
  }

  async function replace(file: File, id: string) {
    setMessage(null);
    try {
      const photo = await send(file, id);
      setPhotos((p) => p.map((x) => (x.id === id ? { ...x, ...photo } : x)));
      setMessage({ tone: "ok", text: "Photo replaced." });
      router.refresh();
    } catch (e) {
      setMessage({ tone: "error", text: e instanceof Error ? e.message : "Replace failed." });
    }
  }

  function run(fn: () => Promise<{ error: string } | { ok: true }>, after?: () => void) {
    start(async () => {
      setMessage(null);
      const r = await fn();
      if ("error" in r) setMessage({ tone: "error", text: r.error });
      else {
        after?.();
        router.refresh();
      }
    });
  }

  function patch(id: string, change: Partial<ManagedPhoto>) {
    setPhotos((p) => p.map((x) => (x.id === id ? { ...x, ...change } : x)));
  }

  function saveDetails(ph: ManagedPhoto, change: Partial<ManagedPhoto> = {}) {
    const next = { ...ph, ...change };
    run(
      () => updateProjectPhoto(ph.id, { caption: next.caption ?? "", description: next.description ?? "", showOnSite: next.showOnSite }),
      () => patch(ph.id, change),
    );
  }

  function move(idx: number, dir: -1 | 1) {
    const j = idx + dir;
    if (j < 0 || j >= photos.length) return;
    const next = [...photos];
    [next[idx], next[j]] = [next[j], next[idx]];
    setPhotos(next);
    run(() => reorderProjectPhotos(projectId, next.map((p) => p.id)));
  }

  return (
    <div className="space-y-4">
      {message && <Notice tone={message.tone}>{message.text}</Notice>}

      {canEdit && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            void upload(e.dataTransfer.files);
          }}
          className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors ${dragOver ? "border-secondary bg-secondary/5" : "border-border"}`}
        >
          <p className="text-sm text-muted-foreground">Drag photos here, or</p>
          <div className="mt-3 flex flex-wrap justify-center gap-3">
            <Btn variant="dark" onClick={() => fileRef.current?.click()}>
              <ImagePlus /> Choose photos
            </Btn>
            <Btn onClick={() => cameraRef.current?.click()}>
              <Camera /> Take photo
            </Btn>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            JPEG or PNG, up to {maxPhotos} per project. Large photos are resized before upload and location data is removed.
          </p>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/*" multiple hidden onChange={(e) => { if (e.target.files) void upload(e.target.files); e.target.value = ""; }} />
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { if (e.target.files) void upload(e.target.files); e.target.value = ""; }} />
          <input
            ref={replaceRef}
            type="file"
            accept="image/jpeg,image/png,image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              const id = replaceTarget.current;
              e.target.value = "";
              if (f && id) void replace(f, id);
            }}
          />
        </div>
      )}

      {pending.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pending.map((p) => (
            <li key={p.key} className="overflow-hidden rounded-xl border bg-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.preview} alt="" className={`aspect-[4/3] w-full object-cover ${p.state === "uploading" ? "opacity-60" : ""}`} />
              <div className="space-y-2 p-3 text-sm">
                <p className="truncate">{p.name}</p>
                {p.state === "uploading" ? (
                  <p className="text-muted-foreground">Uploading…</p>
                ) : (
                  <>
                    <p role="alert" className="text-destructive">{p.error}</p>
                    <Btn onClick={() => setPending((x) => x.filter((y) => y.key !== p.key))}>Dismiss</Btn>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {photos.length === 0 && pending.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">No photos yet.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((ph, idx) => (
            <li key={ph.id} className={`overflow-hidden rounded-xl border bg-card ${ph.isCover ? "ring-2 ring-secondary" : ""}`}>
              <div className="relative">
                <a href={`/admin/projects/photos/${ph.id}?v=${ph.version}`} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/admin/projects/photos/${ph.id}?v=${ph.version}`}
                    alt={ph.caption ?? ph.fileName}
                    loading="lazy"
                    className={`aspect-[4/3] w-full bg-muted object-cover ${ph.showOnSite ? "" : "opacity-60"}`}
                  />
                </a>
                {ph.isCover && (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold text-secondary-foreground">
                    <Star className="size-3" /> Cover
                  </span>
                )}
                {!ph.showOnSite && (
                  <span className="absolute right-2 top-2 rounded-full bg-background/90 px-2 py-0.5 text-xs font-semibold">Private</span>
                )}
              </div>
              <div className="space-y-2 p-3">
                <p className="truncate text-xs text-muted-foreground">
                  {ph.fileName} · {kb(ph.sizeBytes)}
                  {ph.width && ph.height ? ` · ${ph.width}×${ph.height}` : ""}
                </p>
                {canEdit ? (
                  <>
                    <input
                      aria-label="Caption"
                      placeholder="Caption"
                      className={inputCls}
                      defaultValue={ph.caption ?? ""}
                      maxLength={300}
                      onBlur={(e) => {
                        if ((e.target.value || null) !== ph.caption) saveDetails(ph, { caption: e.target.value || null });
                      }}
                    />
                    <textarea
                      aria-label="Description"
                      placeholder="Description (optional)"
                      rows={2}
                      className={inputCls}
                      defaultValue={ph.description ?? ""}
                      maxLength={1000}
                      onBlur={(e) => {
                        if ((e.target.value || null) !== ph.description) saveDetails(ph, { description: e.target.value || null });
                      }}
                    />
                    <label className="flex min-h-11 items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="size-5"
                        checked={ph.showOnSite}
                        disabled={busy}
                        onChange={(e) => saveDetails(ph, { showOnSite: e.target.checked })}
                      />
                      Show on the website
                    </label>
                    <div className="flex flex-wrap gap-1">
                      <Btn variant="ghost" aria-label="Move earlier" disabled={busy || idx === 0} onClick={() => move(idx, -1)}>
                        <ArrowUp />
                      </Btn>
                      <Btn variant="ghost" aria-label="Move later" disabled={busy || idx === photos.length - 1} onClick={() => move(idx, 1)}>
                        <ArrowDown />
                      </Btn>
                      {!ph.isCover && (
                        <Btn
                          variant="ghost"
                          disabled={busy}
                          onClick={() => run(() => setCoverPhoto(ph.id), () => setPhotos((p) => p.map((x) => ({ ...x, isCover: x.id === ph.id, showOnSite: x.id === ph.id ? true : x.showOnSite }))))}
                        >
                          <Star /> Make cover
                        </Btn>
                      )}
                      <Btn
                        variant="ghost"
                        disabled={busy}
                        onClick={() => {
                          replaceTarget.current = ph.id;
                          replaceRef.current?.click();
                        }}
                      >
                        <RefreshCw /> Replace
                      </Btn>
                      {confirmRemove === ph.id ? (
                        <>
                          <Btn
                            variant="danger"
                            disabled={busy}
                            onClick={() => run(() => deleteProjectPhoto(ph.id), () => setPhotos((p) => p.filter((x) => x.id !== ph.id)))}
                          >
                            <Trash2 /> Confirm remove
                          </Btn>
                          <Btn variant="ghost" onClick={() => setConfirmRemove(null)}>Keep</Btn>
                        </>
                      ) : (
                        <Btn variant="ghost" className="text-destructive" aria-label="Remove photo" disabled={busy} onClick={() => setConfirmRemove(ph.id)}>
                          <Trash2 />
                        </Btn>
                      )}
                    </div>
                  </>
                ) : (
                  ph.caption && <p className="text-sm">{ph.caption}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
