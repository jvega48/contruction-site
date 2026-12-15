import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { supabaseAdmin } from "@/lib/supabase/admin";

/**
 * Where invoice photos and branch logos are stored.
 *
 * - Production: a PRIVATE Supabase Storage bucket (`invoice-files`). Files are
 *   never public; the app reads them with the service-role key on the server
 *   and streams them only to signed-in staff (or into a PDF).
 * - `next dev` without Supabase: a local folder (`.data/invoice-files`,
 *   git-ignored) so the feature can be exercised on a developer machine.
 * - Anything else: not configured; uploads are refused with a clear message.
 */
export const BUCKET = "invoice-files";
const LOCAL_ROOT = path.join(process.cwd(), ".data", BUCKET);

type Driver = "supabase" | "local" | null;

export function storageDriver(): Driver {
  if (supabaseAdmin) return "supabase";
  if (process.env.NODE_ENV === "development" && !process.env.VERCEL) return "local";
  return null;
}

export const STORAGE_NOT_CONFIGURED =
  "Photo storage is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel to enable uploads.";

let bucketReady: Promise<void> | null = null;
async function ensureBucket() {
  if (!supabaseAdmin) return;
  bucketReady ??= (async () => {
    const { data } = await supabaseAdmin.storage.getBucket(BUCKET);
    if (data) {
      if (data.public) throw new Error(`Storage bucket ${BUCKET} is public; it must be private.`);
      return;
    }
    const { error } = await supabaseAdmin.storage.createBucket(BUCKET, { public: false });
    if (error && !/already exists/i.test(error.message)) throw error;
  })().catch((e) => {
    bucketReady = null;
    throw e;
  });
  return bucketReady;
}

/** Only our own generated paths: `invoices/<uuid>/<uuid>.jpg` or `branches/<uuid>/<uuid>.png`. */
function assertSafePath(p: string) {
  if (!/^(invoices|branches)\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png)$/.test(p)) {
    throw new Error("Invalid storage path.");
  }
}

export async function putFile(storagePath: string, bytes: Uint8Array, contentType: string) {
  assertSafePath(storagePath);
  const driver = storageDriver();
  if (driver === "supabase") {
    await ensureBucket();
    const { error } = await supabaseAdmin!.storage
      .from(BUCKET)
      .upload(storagePath, bytes, { contentType, upsert: false });
    if (error) throw new Error(`Upload failed: ${error.message}`);
    return;
  }
  if (driver === "local") {
    const full = path.join(LOCAL_ROOT, storagePath);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, bytes, { flag: "wx" });
    return;
  }
  throw new Error(STORAGE_NOT_CONFIGURED);
}

export async function getFile(storagePath: string): Promise<Uint8Array> {
  assertSafePath(storagePath);
  const driver = storageDriver();
  if (driver === "supabase") {
    const { data, error } = await supabaseAdmin!.storage.from(BUCKET).download(storagePath);
    if (error || !data) throw new Error(`Could not read file: ${error?.message ?? "missing"}`);
    return new Uint8Array(await data.arrayBuffer());
  }
  if (driver === "local") {
    return new Uint8Array(await readFile(path.join(LOCAL_ROOT, storagePath)));
  }
  throw new Error(STORAGE_NOT_CONFIGURED);
}

export async function removeFile(storagePath: string) {
  assertSafePath(storagePath);
  const driver = storageDriver();
  if (driver === "supabase") {
    const { error } = await supabaseAdmin!.storage.from(BUCKET).remove([storagePath]);
    if (error) throw new Error(`Could not delete file: ${error.message}`);
  } else if (driver === "local") {
    await rm(path.join(LOCAL_ROOT, storagePath), { force: true });
  }
}

/**
 * Checks the actual bytes (not the browser's claimed type): only JPEG and
 * PNG are accepted, because those are what the PDF renderer can embed.
 * Returns the type and pixel size, or null if the file isn't a valid image.
 */
export function sniffImage(bytes: Uint8Array): { type: "image/jpeg" | "image/png"; ext: "jpg" | "png"; width?: number; height?: number } | null {
  if (bytes.length > 24 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return { type: "image/png", ext: "png", width: dv.getUint32(16), height: dv.getUint32(20) };
  }
  if (bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    // Walk JPEG segments to the start-of-frame marker for the dimensions.
    let i = 2;
    while (i + 9 < bytes.length) {
      if (bytes[i] !== 0xff) { i++; continue; }
      const marker = bytes[i + 1];
      const len = (bytes[i + 2] << 8) | bytes[i + 3];
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { type: "image/jpeg", ext: "jpg", height: (bytes[i + 5] << 8) | bytes[i + 6], width: (bytes[i + 7] << 8) | bytes[i + 8] };
      }
      i += 2 + len;
    }
    return { type: "image/jpeg", ext: "jpg" };
  }
  return null;
}

/** Vercel functions accept request bodies up to 4.5 MB; photos are shrunk in the browser well below this. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
