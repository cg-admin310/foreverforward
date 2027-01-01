import "server-only";
// Looks at a file in private storage before anybody sees it.

import { createAdminClient } from "@/lib/supabase/admin";
import { checkUpload, redraw } from "@/lib/uploads";
import { MEDIA } from "./tutors";

/** Reads the first bytes, so a renamed file can't pass as a video or a photo. */
export async function looksLike(path: string, kind: "video" | "photo", max: number): Promise<boolean> {
  const store = createAdminClient().storage.from(MEDIA);
  const { data: info } = await store.info(path);
  if (!info?.size || info.size < 100 || info.size > max) return false;
  const { data } = await store.createSignedUrl(path, 60);
  if (!data) return false;
  // Storage answers 206 with just these bytes. Don't cancel a stream here:
  // Next wraps fetch, and cancelling its copy never finishes.
  const b = await fetch(data.signedUrl, { headers: { Range: "bytes=0-15" }, cache: "no-store", signal: AbortSignal.timeout(10_000) })
    .then(async (r) => (r.status === 206 ? new Uint8Array(await r.arrayBuffer()) : null))
    .catch(() => null);
  if (!b || b.length < 12) return false;
  const text = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (kind === "video") return ["ftyp", "moov", "mdat", "wide"].includes(text(4, 8)) || (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3);
  return (b[0] === 0xff && b[1] === 0xd8) || text(1, 4) === "PNG" || (text(0, 4) === "RIFF" && text(8, 12) === "WEBP");
}

/** Checks a photo, then swaps it for a fresh drawing of it, with no location or anything else tucked inside. */
export async function cleanPhoto(path: string, max: number): Promise<boolean> {
  if (!(await looksLike(path, "photo", max))) return false;
  const store = createAdminClient().storage.from(MEDIA);
  const { data } = await store.download(path);
  if (!data) return false;
  const bytes = Buffer.from(await data.arrayBuffer());
  const file = checkUpload(bytes);
  const fresh = file.ok ? await redraw(bytes, file.type) : null;
  if (!file.ok || !fresh) return false;
  const { error } = await store.upload(path, fresh, { contentType: file.type, upsert: true });
  return !error;
}
