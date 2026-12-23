"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Camera, ImagePlus, RefreshCw, RotateCcw, Star, Trash2, Upload, X } from "lucide-react";
import { Btn, inputCls, Notice } from "@/components/invoicing/ui";
import { compress } from "@/components/invoicing/compress-image";
import {
  PHOTO_CATEGORIES,
  PHOTO_CATEGORY_LABEL,
  photoFileProblem,
  type PhotoCategoryValue,
} from "@/lib/projects/photo-categories";
import { useT } from "@/lib/admin-i18n/client";
import { deleteProjectPhoto, reorderProjectPhotos, setCoverPhoto, updateProjectPhoto } from "../gallery-actions";

export type ManagedPhoto = {
  id: string;
  fileName: string;
  caption: string | null;
  description: string | null;
  category: PhotoCategoryValue;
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

const BADGE: Record<PhotoCategoryValue, string> = {
  BEFORE: "bg-amber-500 text-white",
  AFTER: "bg-emerald-600 text-white",
  DURING: "bg-sky-600 text-white",
  OTHER: "bg-slate-600 text-white",
};

export function CategoryBadge({ category, className = "" }: { category: PhotoCategoryValue; className?: string }) {
  const { t } = useT();
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${BADGE[category]} ${className}`}>
      {t(PHOTO_CATEGORY_LABEL[category])}
    </span>
  );
}

/** A photo picked but not uploaded yet: previewed, labelled, then uploaded on request. */
type Staged = {
  key: string;
  file: File;
  preview: string;
  category: PhotoCategoryValue | "";
  state: "ready" | "uploading" | "error";
  error?: string;
};

/** `text` is English; it is translated when shown. `reasons` are separate messages placed at {reasons}. */
type Message = { tone: "error" | "ok"; text: string; reasons?: string[] };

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
  const { t } = useT();
  const [photos, setPhotos] = useState(initial);
  const [staged, setStaged] = useState<Staged[]>([]);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [filter, setFilter] = useState<PhotoCategoryValue | "ALL">("ALL");
  const [busy, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const replaceTarget = useRef<string | null>(null);
  const stagedRef = useRef(staged);
  useEffect(() => {
    stagedRef.current = staged;
  }, [staged]);

  // Free preview memory when the component goes away.
  useEffect(() => () => stagedRef.current.forEach((s) => URL.revokeObjectURL(s.preview)), []);

  const uploading = progress !== null;

  async function send(file: File, opts: { replaceId?: string; category?: PhotoCategoryValue }): Promise<ManagedPhoto> {
    let blob: Blob;
    try {
      blob = await compress(file);
    } catch (e) {
      // The shared compressor (also used by invoices) says "JPEG or PNG"; projects also take WebP.
      const msg = e instanceof Error ? e.message : "";
      throw new Error(/could not be read/.test(msg) ? `${file.name} could not be read. It may be damaged or not a real JPEG, PNG or WebP image.` : msg || "This photo could not be processed.");
    }
    const form = new FormData();
    form.append("file", blob, file.name.replace(/\.[^.]+$/, "") + ".jpg");
    if (opts.replaceId) form.append("replace", opts.replaceId);
    if (opts.category) form.append("category", opts.category);
    let res: Response;
    try {
      res = await fetch(`/admin/projects/${projectId}/photos`, { method: "POST", body: form });
    } catch {
      throw new Error("Network error: the photo was not uploaded. Check the connection and retry.");
    }
    const body = await res.json().catch(() => ({ error: `Upload failed (${res.status}).` }));
    if (!res.ok) throw new Error(body.error ?? `Upload failed (${res.status}).`);
    return body.photo as ManagedPhoto;
  }

  /** Check picked files and add the good ones to the preview list. */
  function stage(list: FileList | File[]) {
    setMessage(null);
    const files = Array.from(list);
    if (!files.length) return;
    const rejected: string[] = [];
    const room = maxPhotos - photos.length - staged.length;
    const accepted: Staged[] = [];
    for (const file of files) {
      const problem = photoFileProblem(file);
      if (problem) {
        rejected.push(problem);
        continue;
      }
      if (accepted.length >= room) {
        rejected.push(`${file.name}: a project can have at most ${maxPhotos} photos.`);
        continue;
      }
      accepted.push({
        key: `${file.name}-${file.size}-${Math.random()}`,
        file,
        preview: URL.createObjectURL(file),
        category: "",
        state: "ready",
      });
    }
    if (accepted.length) setStaged((s) => [...s, ...accepted]);
    if (rejected.length) {
      setMessage({ tone: "error", text: "Not added: {reasons} Accepted: JPEG, PNG or WebP, up to 30 MB each.", reasons: rejected });
    }
  }

  function unstage(key: string) {
    setStaged((s) => {
      const item = s.find((x) => x.key === key);
      if (item) URL.revokeObjectURL(item.preview);
      return s.filter((x) => x.key !== key);
    });
  }

  function setStagedCategory(key: string, category: PhotoCategoryValue | "") {
    setStaged((s) => s.map((x) => (x.key === key ? { ...x, category } : x)));
  }

  function setAllCategories(category: PhotoCategoryValue) {
    setStaged((s) => s.map((x) => (x.state === "uploading" ? x : { ...x, category })));
  }

  const toUpload = staged.filter((s) => s.state !== "uploading");
  const unlabelled = toUpload.filter((s) => !s.category).length;

  async function uploadStaged() {
    setMessage(null);
    const queue = stagedRef.current.filter((s) => s.state !== "uploading");
    if (!queue.length) return;
    if (queue.some((s) => !s.category)) {
      setMessage({ tone: "error", text: "Choose Before, After, During construction or Other for every photo before uploading." });
      return;
    }
    setProgress({ done: 0, total: queue.length });
    let ok = 0;
    let failed = 0;
    for (const item of queue) {
      setStaged((s) => s.map((x) => (x.key === item.key ? { ...x, state: "uploading", error: undefined } : x)));
      try {
        const photo = await send(item.file, { category: item.category as PhotoCategoryValue });
        ok++;
        setPhotos((p) => [...p, photo]);
        URL.revokeObjectURL(item.preview);
        setStaged((s) => s.filter((x) => x.key !== item.key));
      } catch (e) {
        failed++;
        const error = e instanceof Error ? e.message : "Upload failed.";
        setStaged((s) => s.map((x) => (x.key === item.key ? { ...x, state: "error", error } : x)));
      }
      setProgress((p) => (p ? { ...p, done: p.done + 1 } : p));
    }
    setProgress(null);
    if (failed === 0) setMessage({ tone: "ok", text: ok === 1 ? "1 photo uploaded and saved." : `${ok} photos uploaded and saved.` });
    else
      setMessage({
        tone: "error",
        text: `${ok} uploaded, ${failed} failed. The failed photos are still listed below with the reason. Fix or remove them, then upload again.`,
      });
    router.refresh();
  }

  async function replace(file: File, id: string) {
    setMessage(null);
    const problem = photoFileProblem(file);
    if (problem) {
      setMessage({ tone: "error", text: "{reasons} Accepted: JPEG, PNG or WebP, up to 30 MB.", reasons: [problem] });
      return;
    }
    try {
      const photo = await send(file, { replaceId: id });
      setPhotos((p) => p.map((x) => (x.id === id ? { ...x, ...photo } : x)));
      setMessage({ tone: "ok", text: "Photo replaced. Its label, caption and settings were kept." });
      router.refresh();
    } catch (e) {
      setMessage({ tone: "error", text: e instanceof Error ? e.message : "Replace failed." });
    }
  }

  function run(fn: () => Promise<{ error: string } | { ok: true }>, after?: () => void, okText?: string) {
    start(async () => {
      setMessage(null);
      const r = await fn();
      if ("error" in r) setMessage({ tone: "error", text: r.error });
      else {
        after?.();
        if (okText) setMessage({ tone: "ok", text: okText });
        router.refresh();
      }
    });
  }

  function patch(id: string, change: Partial<ManagedPhoto>) {
    setPhotos((p) => p.map((x) => (x.id === id ? { ...x, ...change } : x)));
  }

  function saveDetails(ph: ManagedPhoto, change: Partial<ManagedPhoto> = {}, okText?: string) {
    const next = { ...ph, ...change };
    run(
      () =>
        updateProjectPhoto(ph.id, {
          caption: next.caption ?? "",
          description: next.description ?? "",
          showOnSite: next.showOnSite,
          category: next.category,
        }),
      () => patch(ph.id, change),
      okText,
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

  const counts = PHOTO_CATEGORIES.reduce(
    (acc, c) => ({ ...acc, [c]: photos.filter((p) => p.category === c).length }),
    {} as Record<PhotoCategoryValue, number>,
  );
  const shown = filter === "ALL" ? photos : photos.filter((p) => p.category === filter);

  return (
    <div className="space-y-4">
      {message && <Notice tone={message.tone}>{t(message.text, message.reasons && { reasons: message.reasons.map((r) => t(r)).join(" ") })}</Notice>}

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
            stage(e.dataTransfer.files);
          }}
          className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors ${dragOver ? "border-secondary bg-secondary/5" : "border-border"}`}
        >
          <p className="text-sm text-muted-foreground">{t("Drag photos here, or")}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-3">
            <Btn variant="dark" disabled={uploading} onClick={() => fileRef.current?.click()}>
              <ImagePlus /> {t("Choose photos")}
            </Btn>
            <Btn disabled={uploading} onClick={() => cameraRef.current?.click()}>
              <Camera /> {t("Take photo")}
            </Btn>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            {t("JPEG, PNG or WebP, up to 30 MB each and {n} per project. You’ll see a preview and label each photo before it is uploaded. Photos are resized and location data is removed.", { n: maxPhotos })}
          </p>
          <input
            ref={fileRef}
            data-testid="photo-input"
            type="file"
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files) stage(e.target.files);
              e.target.value = "";
            }}
          />
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => {
              if (e.target.files) stage(e.target.files);
              e.target.value = "";
            }}
          />
          <input
            ref={replaceRef}
            data-testid="replace-input"
            type="file"
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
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

      {staged.length > 0 && (
        <section aria-label={t("Photos ready to upload")} className="space-y-3 rounded-xl border bg-muted/30 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold">{t("Ready to upload ({n})", { n: staged.length })}</h3>
              <p className="text-xs text-muted-foreground">
                {t("Not saved yet. Label every photo, then upload.")}
                {unlabelled > 0 && <span className="text-destructive"> {t("{n} still need a label.", { n: unlabelled })}</span>}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-sm">
                <span>{t("Label all as")}</span>
                <select
                  aria-label={t("Label all photos as")}
                  className={`${inputCls} w-auto`}
                  value=""
                  disabled={uploading}
                  onChange={(e) => {
                    if (e.target.value) setAllCategories(e.target.value as PhotoCategoryValue);
                  }}
                >
                  <option value="">{t("Choose…")}</option>
                  {PHOTO_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{t(PHOTO_CATEGORY_LABEL[c])}</option>
                  ))}
                </select>
              </label>
              <Btn variant="primary" disabled={uploading || toUpload.length === 0} onClick={() => void uploadStaged()}>
                <Upload /> {progress ? t("Uploading {n} of {total}…", { n: Math.min(progress.done + 1, progress.total), total: progress.total }) : toUpload.length === 1 ? t("Upload {n} photo", { n: 1 }) : t("Upload {n} photos", { n: toUpload.length })}
              </Btn>
            </div>
          </div>
          {progress && (
            <div role="progressbar" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.done} className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full bg-secondary transition-all" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
            </div>
          )}
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {staged.map((s) => (
              <li key={s.key} data-testid="staged-photo" className={`overflow-hidden rounded-xl border bg-card ${s.state === "error" ? "border-destructive" : ""}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- local preview of a file not uploaded yet */}
                <img src={s.preview} alt={t("Preview of {name}", { name: s.file.name })} className={`aspect-[4/3] w-full object-cover ${s.state === "uploading" ? "opacity-50" : ""}`} />
                <div className="space-y-2 p-3 text-sm">
                  <p className="truncate text-xs text-muted-foreground">
                    {s.file.name} · {kb(s.file.size)}
                  </p>
                  <select
                    aria-label={t("Label for {name}", { name: s.file.name })}
                    className={`${inputCls} ${!s.category ? "border-destructive" : ""}`}
                    value={s.category}
                    disabled={s.state === "uploading"}
                    onChange={(e) => setStagedCategory(s.key, e.target.value as PhotoCategoryValue | "")}
                  >
                    <option value="">{t("Choose a label…")}</option>
                    {PHOTO_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{t(PHOTO_CATEGORY_LABEL[c])}</option>
                    ))}
                  </select>
                  {s.state === "uploading" && <p className="text-muted-foreground">{t("Uploading…")}</p>}
                  {s.state === "error" && <p role="alert" className="text-destructive">{s.error && t(s.error)}</p>}
                  {s.state !== "uploading" && (
                    <Btn variant="ghost" className="text-destructive" onClick={() => unstage(s.key)}>
                      <X /> {t("Remove")}
                    </Btn>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {photos.length > 0 && (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("Show photos by label")}>
          {(["ALL", ...PHOTO_CATEGORIES] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setFilter(c)}
              aria-pressed={filter === c}
              className={`min-h-9 rounded-full border px-3 text-sm ${filter === c ? "border-foreground bg-foreground text-background" : "hover:bg-muted"}`}
            >
              {c === "ALL" ? t("All ({n})##photos", { n: photos.length }) : `${t(PHOTO_CATEGORY_LABEL[c])} (${counts[c]})`}
            </button>
          ))}
          {filter !== "ALL" && <span className="text-xs text-muted-foreground">{t("Show all photos to change their order.")}</span>}
        </div>
      )}

      {photos.length === 0 && staged.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("No photos yet.")}</p>
      ) : shown.length === 0 && photos.length > 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("No photos with this label.")}</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((ph) => {
            const idx = photos.indexOf(ph);
            return (
              <li key={ph.id} data-testid="saved-photo" data-category={ph.category} className={`overflow-hidden rounded-xl border bg-card ${ph.isCover ? "ring-2 ring-secondary" : ""}`}>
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
                      <Star className="size-3" /> {t("Cover")}
                    </span>
                  )}
                  {!ph.showOnSite && (
                    <span className="absolute right-2 top-2 rounded-full bg-background/90 px-2 py-0.5 text-xs font-semibold">{t("Private##photo")}</span>
                  )}
                  <CategoryBadge category={ph.category} className="absolute bottom-2 left-2 shadow" />
                </div>
                <div className="space-y-2 p-3">
                  <p className="truncate text-xs text-muted-foreground">
                    {ph.fileName} · {kb(ph.sizeBytes)}
                    {ph.width && ph.height ? ` · ${ph.width}×${ph.height}` : ""}
                  </p>
                  {canEdit ? (
                    <>
                      <label className="block text-xs font-medium">
                        {t("Label")}
                        <select
                          aria-label={t("Label for {name}", { name: ph.fileName })}
                          className={`${inputCls} mt-1`}
                          value={ph.category}
                          disabled={busy}
                          onChange={(e) =>
                            saveDetails(ph, { category: e.target.value as PhotoCategoryValue }, `Label changed to ${PHOTO_CATEGORY_LABEL[e.target.value as PhotoCategoryValue]}.`)
                          }
                        >
                          {PHOTO_CATEGORIES.map((c) => (
                            <option key={c} value={c}>{t(PHOTO_CATEGORY_LABEL[c])}</option>
                          ))}
                        </select>
                      </label>
                      <input
                        aria-label={t("Caption##project photo")}
                        placeholder={t("Caption##project photo")}
                        className={inputCls}
                        defaultValue={ph.caption ?? ""}
                        maxLength={300}
                        onBlur={(e) => {
                          if ((e.target.value || null) !== ph.caption) saveDetails(ph, { caption: e.target.value || null });
                        }}
                      />
                      <textarea
                        aria-label={t("Description")}
                        placeholder={t("Description (optional)")}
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
                        {t("Show on the website")}
                      </label>
                      <div className="flex flex-wrap gap-1">
                        <Btn variant="ghost" aria-label={t("Move earlier")} disabled={busy || filter !== "ALL" || idx === 0} onClick={() => move(idx, -1)}>
                          <ArrowUp />
                        </Btn>
                        <Btn variant="ghost" aria-label={t("Move later")} disabled={busy || filter !== "ALL" || idx === photos.length - 1} onClick={() => move(idx, 1)}>
                          <ArrowDown />
                        </Btn>
                        {!ph.isCover && (
                          <Btn
                            variant="ghost"
                            disabled={busy}
                            onClick={() => run(() => setCoverPhoto(ph.id), () => setPhotos((p) => p.map((x) => ({ ...x, isCover: x.id === ph.id, showOnSite: x.id === ph.id ? true : x.showOnSite }))))}
                          >
                            <Star /> {t("Make cover")}
                          </Btn>
                        )}
                        <Btn
                          variant="ghost"
                          disabled={busy || uploading}
                          onClick={() => {
                            replaceTarget.current = ph.id;
                            replaceRef.current?.click();
                          }}
                        >
                          <RefreshCw /> {t("Replace")}
                        </Btn>
                        {confirmRemove === ph.id ? (
                          <>
                            <Btn
                              variant="danger"
                              disabled={busy}
                              onClick={() =>
                                run(
                                  () => deleteProjectPhoto(ph.id),
                                  () => {
                                    setConfirmRemove(null);
                                    setPhotos((p) => p.filter((x) => x.id !== ph.id));
                                  },
                                  "Photo removed.",
                                )
                              }
                            >
                              <Trash2 /> {t("Confirm remove")}
                            </Btn>
                            <Btn variant="ghost" onClick={() => setConfirmRemove(null)}>
                              <RotateCcw /> {t("Keep")}
                            </Btn>
                          </>
                        ) : (
                          <Btn variant="ghost" className="text-destructive" aria-label={t("Remove photo")} disabled={busy} onClick={() => setConfirmRemove(ph.id)}>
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
            );
          })}
        </ul>
      )}
    </div>
  );
}
