"use client";

const MAX_INPUT_BYTES = 30 * 1024 * 1024; // what we accept from the camera before shrinking
const MAX_EDGE = 2000; // px; plenty for a printed invoice
const QUALITY = 0.82;

/** Shrinks a photo in the browser and re-encodes it as JPEG (also strips location metadata). */
export async function compress(file: File, maxEdge = MAX_EDGE): Promise<Blob> {
  if (file.size > MAX_INPUT_BYTES) throw new Error(`${file.name} is larger than 30 MB.`);
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`${file.name} could not be read. Use a JPEG or PNG photo.`);
  }
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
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
