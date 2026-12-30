import "server-only";
// Tutor profiles and posts. Kids only ever see what Forever Forward approved.

import { createAdminClient } from "@/lib/supabase/admin";
import type { BucketId } from "./buckets";
import { SAMPLE } from "./sample/mode";
import { sampleFeed } from "./sample/educators";
import { inSide, LULA_ORGS, SCHOOLS, type School, type Side } from "./school";
import type { Pattern, Slot } from "./tutor-style";

export interface Tutor {
  member_id: string;
  slug: string;
  display_name: string;
  headline: string;
  subjects: BucketId[];
  how_i_teach: string;
  interests: string[];
  ask_me: string;
  color: string;
  color2: string;
  pattern: Pattern;
  photo_path: string | null;
  bio: string;
  credentials: string[];
  hours: Slot[];
  status: "draft" | "review" | "approved" | "paused";
  /** Filled in when we load them: a link that works for a few hours. */
  photo?: string;
  schools?: School[];
  /** The grade they mostly teach. 0 is kindergarten. Only the made-up ones have it so far. */
  grade?: number;
  /** Made up, for test mode. The page says so. */
  sample?: boolean;
}
export interface TutorVideo {
  id: string;
  tutor_id: string;
  bucket: BucketId;
  title: string;
  line: string;
  words: string;
  is_intro: boolean;
  path: string;
  poster_path: string | null;
  seconds: number;
  status: "uploading" | "review" | "approved" | "removed";
  created_at: string;
  src?: string;
  poster?: string;
  cheers?: number;
}
export interface TutorPost {
  id: string;
  tutor_id: string;
  bucket: BucketId;
  kind: "tip" | "challenge" | "behind";
  title: string;
  body: string;
  answer: string | null;
  /** Only the samples have pictures so far. Real ones need a place in the database first. */
  image?: { src: string; alt: string };
  status: "review" | "approved" | "removed";
  created_at: string;
}
export const TUTOR_COLS = "member_id, slug, display_name, headline, subjects, how_i_teach, interests, ask_me, color, color2, pattern, photo_path, bio, credentials, hours, status";
export const POST_COLS = "id, tutor_id, bucket, kind, title, body, answer, status, created_at";

export const VIDEO_COLS = "id, tutor_id, bucket, title, line, words, is_intro, path, poster_path, seconds, status, created_at";
export const MEDIA = "lula-media";
const LINK_SECS = 4 * 3600;

/** Adds short-lived links to whatever has a file. The files themselves are private. */
export async function withLinks(tutors: Tutor[], videos: TutorVideo[]): Promise<void> {
  const paths = [...tutors.map((t) => t.photo_path), ...videos.flatMap((v) => [v.path, v.poster_path])].filter((p): p is string => !!p);
  if (!paths.length) return;
  const { data } = await createAdminClient().storage.from(MEDIA).createSignedUrls(paths, LINK_SECS);
  const link = new Map((data ?? []).flatMap((d) => (d.path && d.signedUrl ? [[d.path, d.signedUrl] as const] : [])));
  for (const t of tutors) t.photo = link.get(t.photo_path ?? "");
  for (const v of videos) [v.src, v.poster] = [link.get(v.path), link.get(v.poster_path ?? "")];
}

async function teachesIn(ids: string[]): Promise<Map<string, School[]>> {
  const out = new Map<string, School[]>();
  if (!ids.length) return out;
  const { data } = await createAdminClient().from("net_org_members").select("member_id, org:net_orgs!inner(slug)").in("member_id", ids).in("role", ["admin", "instructor"]).eq("status", "active").in("org.slug", LULA_ORGS);
  for (const s of SCHOOLS)
    for (const r of data ?? []) if ((r.org as unknown as { slug: string }).slug === s.org) out.set(r.member_id, [...(out.get(r.member_id) ?? []), s.id]);
  return out;
}

export interface TutorFeedData {
  tutors: Tutor[];
  posts: TutorPost[];
  videos: TutorVideo[];
}
/** Newest first, and it ends. Empty (not an error) before the migrations are applied. */
export async function getTutorFeed(slug?: string, school?: School | Side | null): Promise<TutorFeedData> {
  if (SAMPLE) return sampleFeed(slug, school);
  const db = createAdminClient();
  let q = db.from("lula_tutors").select(TUTOR_COLS).eq("status", "approved");
  if (slug) q = q.eq("slug", slug);
  const { data: tutors } = await q.order("approved_at", { ascending: false }).limit(100);
  let list = (tutors ?? []) as unknown as Tutor[];
  // Which schools they teach in is up to Forever Forward: it's where we've made them an instructor.
  const where = await teachesIn(list.map((t) => t.member_id));
  for (const t of list) t.schools = where.get(t.member_id) ?? [];
  if (school) list = list.filter((t) => (school === "teen" || school === "little" ? inSide(t.schools!, school) : t.schools!.includes(school)));
  if (!list.length) return { tutors: [], posts: [], videos: [] };
  const ids = list.map((t) => t.member_id);
  const [p, v] = await Promise.all([
    db.from("lula_tutor_posts").select(POST_COLS).eq("status", "approved").in("tutor_id", ids).order("created_at", { ascending: false }).limit(60),
    db.from("lula_videos").select(`${VIDEO_COLS}, cheers:lula_cheers(count)`).eq("status", "approved").in("tutor_id", ids).order("created_at", { ascending: false }).limit(60),
  ]);
  const videos = ((v.data ?? []) as unknown as (Omit<TutorVideo, "cheers"> & { cheers: { count: number }[] })[]).map((x): TutorVideo => ({ ...x, cheers: x.cheers[0]?.count ?? 0 }));
  await withLinks(list, videos);
  return { tutors: list, posts: (p.data ?? []) as TutorPost[], videos };
}

/** The educators this player follows. */
export async function getFollowing(memberId: string): Promise<string[]> {
  if (SAMPLE) return [];
  const { data } = await createAdminClient().from("lula_follows").select("tutor_id").eq("member_id", memberId).limit(200);
  return (data ?? []).map((r) => r.tutor_id as string);
}

/** How many players follow them, and what this player follows and cheered. */
export async function getFans(tutorId: string, memberId: string | null) {
  if (SAMPLE) return { followers: 0, following: false, cheered: [] as string[] };
  const db = createAdminClient();
  const [all, mine, cheers] = await Promise.all([
    db.from("lula_follows").select("member_id", { count: "exact", head: true }).eq("tutor_id", tutorId),
    memberId ? db.from("lula_follows").select("tutor_id").eq("tutor_id", tutorId).eq("member_id", memberId).maybeSingle() : null,
    memberId ? db.from("lula_cheers").select("video_id").eq("member_id", memberId).limit(500) : null,
  ]);
  return { followers: all.count ?? 0, following: !!mine?.data, cheered: (cheers?.data ?? []).map((c) => c.video_id as string) };
}
