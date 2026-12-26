"use server";

// Photos and videos. Educators only: there is no way for a player to upload.
// The browser sends the file straight to private storage with a one-time link,
// then we look at the file before it goes to staff.

import { logActivity } from "@/lib/lula/activity";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { alertStaff } from "@/lib/email/notify";
import { BUCKETS, type BucketId } from "@/lib/lula/buckets";
import { CONTACT } from "@/lib/lula/contact";
import { getLulaReviewer } from "@/lib/lula/reviewer";
import { getLulaPlayer } from "@/lib/lula/server";
import { MAX_PHOTO, MAX_VIDEO, PHOTO_TYPES, VIDEO_TYPES } from "@/lib/lula/tutor-style";
import { MEDIA } from "@/lib/lula/tutors";
import { createAdminClient } from "@/lib/supabase/admin";

type Result<T = null> = { success: true; data: T } | { success: false; error: string };
const no = (error: string) => ({ success: false as const, error });
const ok = { success: true as const, data: null };
export interface Drop {
  path: string;
  url: string;
}
const Id = z.uuid();

async function teacher() {
  const player = await getLulaPlayer();
  return player?.canTeach ? player : null;
}
async function drop(path: string): Promise<Drop | null> {
  const { data } = await createAdminClient().storage.from(MEDIA).createSignedUploadUrl(path);
  return data ? { path, url: data.signedUrl } : null;
}
/** Reads the first bytes, so a renamed file can't pass as a video or a photo. */
async function looksLike(path: string, kind: "video" | "photo", max: number): Promise<boolean> {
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

export async function startPhoto(type: string): Promise<Result<Drop>> {
  const me = await teacher();
  if (!me) return no("Only Lula educators can do that.");
  const ext = PHOTO_TYPES[type];
  if (!ext) return no("Use a JPG, PNG or WebP photo.");
  const d = await drop(`${me.memberId}/photo-${randomUUID()}.${ext}`);
  return d ? { success: true, data: d } : no("Uploads aren't on yet.");
}
export async function finishPhoto(path: string): Promise<Result> {
  const me = await teacher();
  if (!me) return no("Only Lula educators can do that.");
  if (typeof path !== "string" || !path.startsWith(`${me.memberId}/photo-`) || path.includes("..")) return no("That photo didn't upload.");
  const db = createAdminClient();
  if (!(await looksLike(path, "photo", MAX_PHOTO))) {
    await db.storage.from(MEDIA).remove([path]);
    return no("That file isn't a photo we can use. Try a JPG or PNG under 5 MB.");
  }
  const { data: old } = await db.from("lula_tutors").select("photo_path").eq("member_id", me.memberId).maybeSingle();
  if (!old) return no("Save your profile first, then add your photo.");
  const { error } = await db.from("lula_tutors").update({ photo_path: path, status: "review", approved_by: null, approved_at: null }).eq("member_id", me.memberId);
  if (error) return no("That didn't save. Try again.");
  if (old.photo_path) await db.storage.from(MEDIA).remove([old.photo_path]);
  revalidatePath("/lula", "layout");
  return ok;
}

const clean = (max: number, min: number, need: string) => z.string().trim().min(min, need).max(max).refine((s) => !CONTACT.test(s), "Leave out links, phone numbers, emails and social accounts.");
const Video = z.object({
  bucket: z.enum(BUCKETS.map((b) => b.id) as [BucketId, ...BucketId[]]),
  title: clean(70, 3, "Give your video a title."),
  line: clean(200, 0, ""),
  words: clean(8000, 10, "Type out what you say, so kids who can't hear it get it too."),
  is_intro: z.boolean(),
  type: z.string(),
  size: z.number().positive(),
  seconds: z.number().min(0).max(3600),
});
export async function startVideo(input: unknown): Promise<Result<{ id: string; video: Drop; poster: Drop }>> {
  const me = await teacher();
  if (!me) return no("Only Lula educators can do that.");
  const r = Video.safeParse(input);
  if (!r.success) return no(r.error.issues[0]?.message ?? "Check the form and try again.");
  const { type, size, seconds, ...rest } = r.data;
  const ext = VIDEO_TYPES[type];
  if (!ext) return no("Use an MP4, MOV or WebM video.");
  if (size > MAX_VIDEO) return no("That video is over 50 MB. Trim it, or save it at 720p, and try again.");
  const id = randomUUID();
  const [video, poster] = await Promise.all([drop(`${me.memberId}/${id}.${ext}`), drop(`${me.memberId}/${id}.jpg`)]);
  if (!video || !poster) return no("Uploads aren't on yet.");
  const { error } = await createAdminClient().from("lula_videos").insert({ ...rest, id, tutor_id: me.memberId, path: video.path, seconds: Math.round(seconds) });
  if (error) return no("Save your profile first, then add a video.");
  return { success: true, data: { id, video, poster } };
}
export async function finishVideo(id: string): Promise<Result> {
  const me = await teacher();
  if (!me || !Id.safeParse(id).success) return no("That video didn't upload.");
  const db = createAdminClient();
  const { data: v } = await db.from("lula_videos").select("id, path, title, is_intro, tutor:lula_tutors(display_name)").eq("id", id).eq("tutor_id", me.memberId).eq("status", "uploading").maybeSingle();
  if (!v) return no("That video didn't upload.");
  const poster = `${me.memberId}/${id}.jpg`;
  const [good, still] = await Promise.all([looksLike(v.path, "video", MAX_VIDEO), looksLike(poster, "photo", MAX_PHOTO)]);
  if (!good) {
    await db.storage.from(MEDIA).remove([v.path, poster]);
    await db.from("lula_videos").delete().eq("id", id);
    return no("That file isn't a video we can play. Save it as an MP4 and try again.");
  }
  const { error } = await db.from("lula_videos").update({ status: "review", poster_path: still ? poster : null }).eq("id", id);
  if (error) return no("That didn't save. Try again.");
  const who = (v.tutor as unknown as { display_name: string } | null)?.display_name ?? "A tutor";
  after(() => alertStaff({ tag: "lula-video", subject: `Lula video to watch: ${v.title}`, heading: "An educator uploaded a video.", summary: `${who} sent in "${v.title}". Kids can't see it until you say so.`, rows: [], adminPath: "/learning-network/lula", adminLabel: "Watch it", todo: "Watch all of it before you approve it." }));
  revalidatePath("/lula/studio");
  return ok;
}
/** The file goes too, not just the listing. */
export async function removeVideo(id: string): Promise<Result> {
  const me = await teacher();
  if (!me || !Id.safeParse(id).success) return no("Only Lula educators can do that.");
  const db = createAdminClient();
  const { data: v } = await db.from("lula_videos").select("path, poster_path").eq("id", id).eq("tutor_id", me.memberId).maybeSingle();
  if (!v) return no("That video is already gone.");
  await db.storage.from(MEDIA).remove([v.path, v.poster_path].filter(Boolean) as string[]);
  await db.from("lula_videos").delete().eq("id", id);
  revalidatePath("/lula", "layout");
  return ok;
}
export async function reviewVideo(id: string, status: "approved" | "removed"): Promise<Result> {
  if (!(await getLulaReviewer())) return no("Only Forever Forward staff can do that.");
  if (!Id.safeParse(id).success || !["approved", "removed"].includes(status)) return no("That didn't save.");
  const db = createAdminClient();
  const { data: v, error } = await db.from("lula_videos").update({ status }).eq("id", id).in("status", ["review", "approved"]).select("tutor_id, is_intro").maybeSingle();
  if (error || !v) return no("That didn't save.");
  // One intro at a time: the newest approved one opens the page.
  if (status === "approved" && v.is_intro) await db.from("lula_videos").update({ is_intro: false }).eq("tutor_id", v.tutor_id).eq("status", "approved").neq("id", id);
  revalidatePath("/lula", "layout");
  revalidatePath("/learning-network/lula");
  return ok;
}

/* Players: follow and cheer. Nothing else goes from a player to an educator. */

export async function follow(tutorId: string, on: boolean): Promise<Result> {
  const player = await getLulaPlayer();
  if (!player?.isMember || !Id.safeParse(tutorId).success) return no("You need a Lula account to follow someone.");
  const t = createAdminClient().from("lula_follows");
  const { error } = on ? await t.upsert({ member_id: player.memberId, tutor_id: tutorId }) : await t.delete().eq("member_id", player.memberId).eq("tutor_id", tutorId);
  if (on && !error)
    after(async () => {
      const { data } = await createAdminClient().from("lula_tutors").select("display_name").eq("member_id", tutorId).maybeSingle();
      if (data) await logActivity(player.memberId, [{ kind: "educator", line: `Followed ${data.display_name}` }]);
    });
  revalidatePath("/lula/tutors", "layout");
  return error ? no("That didn't save.") : ok;
}
export async function cheer(videoId: string, on: boolean): Promise<Result> {
  const player = await getLulaPlayer();
  if (!player?.isMember || !Id.safeParse(videoId).success) return no("You need a Lula account to cheer.");
  const t = createAdminClient().from("lula_cheers");
  const { error } = on ? await t.upsert({ member_id: player.memberId, video_id: videoId }) : await t.delete().eq("member_id", player.memberId).eq("video_id", videoId);
  return error ? no("That didn't save.") : ok;
}
