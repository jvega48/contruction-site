import { getAdminSession } from "@/lib/admin-auth";
import { draftEstimate, type DraftImage } from "@/lib/estimate-ai";
import { MAX_ESTIMATE_BYTES, MAX_ESTIMATE_PHOTOS } from "@/lib/estimate-photos";
import { sniffImage } from "@/lib/invoicing/storage";

export const maxDuration = 180;

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Drafts an estimate from photos ("photo", up to 6) and optional "instructions". The photos are not stored. */
export async function POST(request: Request) {
  await getAdminSession();
  const tooLarge = "Those photos are too large together. Remove one and try again.";
  if (Number(request.headers.get("content-length") ?? 0) > MAX_ESTIMATE_BYTES + 64 * 1024) return json({ error: tooLarge }, 413);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "The upload could not be read. Try again." }, 400);
  }
  const files = form.getAll("photo").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return json({ error: "Add at least one photo or screenshot." }, 400);
  if (files.length > MAX_ESTIMATE_PHOTOS) return json({ error: `Use at most ${MAX_ESTIMATE_PHOTOS} photos.` }, 400);
  if (files.reduce((n, f) => n + f.size, 0) > MAX_ESTIMATE_BYTES) return json({ error: tooLarge }, 413);

  const images: DraftImage[] = [];
  for (const file of files) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const kind = sniffImage(bytes);
    if (!kind) return json({ error: "Only JPEG, PNG or WebP photos can be uploaded." }, 415);
    images.push({ type: kind.type as DraftImage["type"], bytes });
  }
  const result = await draftEstimate(images, String(form.get("instructions") ?? "").trim().slice(0, 2000));
  return json(result, "error" in result ? 502 : 200);
}
