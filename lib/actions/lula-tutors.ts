"use server";

// Tutors edit their own profile and posts; Forever Forward staff approve them;
// grown-ups (never kids) ask for a tutor.

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { alertStaff } from "@/lib/email/notify";
import { slugify } from "@/lib/network/constants";
import { routeFormSubmission } from "@/lib/actions/lead-routing";
import { CONTACT } from "@/lib/lula/contact";
import { getLulaReviewer } from "@/lib/lula/reviewer";
import type { School } from "@/lib/lula/school";
import { getLulaPlayer } from "@/lib/lula/server";
import { BUCKETS, type BucketId } from "@/lib/lula/buckets";
import { PATTERNS, TUTOR_BACKS, TUTOR_COLORS } from "@/lib/lula/tutor-style";
import { POST_COLS, TUTOR_COLS, VIDEO_COLS, withLinks, type Tutor, type TutorPost, type TutorVideo } from "@/lib/lula/tutors";

type Result = { success: true } | { success: false; error: string };
const no = (error: string) => ({ success: false as const, error });
const issue = (e: z.ZodError) => no(e.issues[0]?.message ?? "Check the form and try again.");
const ids = BUCKETS.map((b) => b.id) as [BucketId, ...BucketId[]];

// Kids shouldn't be sent off the site or handed a way to reach a tutor alone.
const clean = (max: number, min = 0, need = "Fill in every box.") =>
  z.string().trim().min(min, need).max(max).refine((s) => !CONTACT.test(s), "Leave out links, phone numbers, emails and social accounts. Families reach you through Forever Forward.");

const Profile = z.object({
  display_name: clean(40, 2, "Add the name kids will see, like Ms. Dana or Coach Lee."),
  headline: clean(90, 5, "Add a one-line intro."),
  subjects: z.array(z.enum(ids)).min(1, "Pick at least one subject."),
  how_i_teach: clean(600, 20, "Say a little more about how you teach."),
  interests: z.array(clean(30)).max(6),
  ask_me: clean(120),
  color: z.enum(TUTOR_COLORS as [string, ...string[]]),
  color2: z.enum(TUTOR_BACKS as [string, ...string[]]),
  pattern: z.enum(PATTERNS),
  bio: clean(1200),
  credentials: z.array(clean(120)).max(8),
  hours: z.array(z.object({ day: z.number().int().min(0).max(6), from: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), to: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), kind: z.enum(["one", "group"]) }).refine((h) => h.to > h.from, "Each time needs to end after it starts.")).max(14),
});
/** Changing only these can't put anything new in front of kids, so the page stays up. */
const SAFE = new Set(["color", "color2", "pattern", "hours"]);
const Post = z.object({
  bucket: z.enum(ids),
  kind: z.enum(["tip", "challenge", "behind"]),
  title: clean(70, 3, "Add a title."),
  body: clean(500, 10, "Write a little more."),
  answer: clean(300),
});

async function teacher() {
  const player = await getLulaPlayer();
  return player?.canTeach ? player : null;
}

export async function loadStudio(): Promise<{ tutor: Tutor | null; posts: TutorPost[]; videos: TutorVideo[]; teaches: School[] } | null> {
  const me = await teacher();
  if (!me) return null;
  const db = createAdminClient();
  const [{ data: row }, { data: posts }, { data: clips }] = await Promise.all([
    db.from("lula_tutors").select(TUTOR_COLS).eq("member_id", me.memberId).maybeSingle(),
    db.from("lula_tutor_posts").select(POST_COLS).eq("tutor_id", me.memberId).neq("status", "removed").order("created_at", { ascending: false }).limit(60),
    db.from("lula_videos").select(VIDEO_COLS).eq("tutor_id", me.memberId).in("status", ["review", "approved"]).order("created_at", { ascending: false }).limit(60),
  ]);
  const tutor = row as unknown as Tutor | null;
  const videos = (clips ?? []) as unknown as TutorVideo[];
  await withLinks(tutor ? [tutor] : [], videos);
  return { tutor, posts: (posts ?? []) as TutorPost[], videos, teaches: me.teaches };
}

export async function saveTutorProfile(input: unknown): Promise<Result> {
  const me = await teacher();
  if (!me) return no("Only Lula educators can do that.");
  const r = Profile.safeParse(input);
  if (!r.success) return issue(r.error);
  const db = createAdminClient();
  const { data: mine } = await db.from("lula_tutors").select(TUTOR_COLS).eq("member_id", me.memberId).maybeSingle();
  const profile = { ...r.data, interests: r.data.interests.filter(Boolean), credentials: r.data.credentials.filter(Boolean) };
  const was = mine as unknown as Record<string, unknown> | null;
  const calm = was?.status === "approved" && Object.entries(profile).every(([k, v]) => SAFE.has(k) || JSON.stringify(v) === JSON.stringify(was[k]));
  const row = calm ? profile : { ...profile, status: "review", approved_by: null, approved_at: null };
  let error;
  if (mine) ({ error } = await db.from("lula_tutors").update(row).eq("member_id", me.memberId));
  else {
    const base = slugify(r.data.display_name).slice(0, 40) || "tutor";
    const taken = await db.from("lula_tutors").select("slug").eq("slug", base).maybeSingle();
    const slug = taken.data || base.length < 2 ? `${base}-${me.memberId.slice(0, 5)}` : base;
    ({ error } = await db.from("lula_tutors").insert({ ...row, member_id: me.memberId, slug }));
  }
  if (error) return no("That didn't save. Try again.");
  if (!calm)
    after(() =>
    alertStaff({ tag: "lula-tutor", subject: `Lula tutor to review: ${r.data.display_name}`, heading: "A tutor profile is ready to review.", summary: `${r.data.display_name} sent in their Lula profile.`, rows: [["Subjects", r.data.subjects.join(", ")]], adminPath: "/learning-network/lula", adminLabel: "Review it", todo: "Check that their Live Scan is done before you approve." })
  );
  revalidatePath("/lula", "layout");
  return { success: true };
}

export async function addTutorPost(input: unknown): Promise<Result> {
  const me = await teacher();
  if (!me) return no("Only Lula educators can do that.");
  const r = Post.safeParse(input);
  if (!r.success) return issue(r.error);
  if (r.data.kind === "challenge" && !r.data.answer) return no("Add the answer to your challenge.");
  const { error } = await createAdminClient().from("lula_tutor_posts").insert({ ...r.data, answer: r.data.answer || null, tutor_id: me.memberId });
  if (error) return no("Save your profile first, then post.");
  revalidatePath("/lula/studio");
  return { success: true };
}

export async function removeTutorPost(id: string): Promise<Result> {
  const me = await teacher();
  if (!me) return no("Only Lula educators can do that.");
  await createAdminClient().from("lula_tutor_posts").update({ status: "removed" }).eq("id", id).eq("tutor_id", me.memberId);
  revalidatePath("/lula", "layout");
  return { success: true };
}

/* Staff review */

export type ReviewPost = TutorPost & { tutor: { display_name: string } | null };
export type ReviewVideo = TutorVideo & { tutor: { display_name: string } | null };

export async function loadReview(): Promise<{ tutors: Tutor[]; posts: ReviewPost[]; videos: ReviewVideo[]; ready: boolean } | null> {
  if (!(await getLulaReviewer())) return null;
  const db = createAdminClient();
  const [t, p, v] = await Promise.all([
    db.from("lula_tutors").select(TUTOR_COLS).order("updated_at", { ascending: false }).limit(200),
    db.from("lula_tutor_posts").select(`${POST_COLS}, tutor:lula_tutors(display_name)`).neq("status", "removed").order("created_at", { ascending: false }).limit(200),
    db.from("lula_videos").select(`${VIDEO_COLS}, tutor:lula_tutors(display_name)`).in("status", ["review", "approved"]).order("created_at", { ascending: false }).limit(100),
  ]);
  const tutors = (t.data ?? []) as unknown as Tutor[];
  const videos = (v.data ?? []) as unknown as ReviewVideo[];
  await withLinks(tutors, videos);
  return { tutors, posts: (p.data ?? []) as unknown as ReviewPost[], videos, ready: !t.error };
}

export async function reviewTutor(memberId: string, status: "approved" | "paused"): Promise<Result> {
  const staff = await getLulaReviewer();
  if (!staff) return no("Only Forever Forward staff can do that.");
  const { error } = await createAdminClient()
    .from("lula_tutors")
    .update(status === "approved" ? { status, approved_by: staff.id, approved_at: new Date().toISOString() } : { status })
    .eq("member_id", memberId);
  revalidatePath("/lula", "layout");
  revalidatePath("/learning-network/lula");
  return error ? no("That didn't save.") : { success: true };
}

export async function reviewPost(id: string, status: "approved" | "removed"): Promise<Result> {
  if (!(await getLulaReviewer())) return no("Only Forever Forward staff can do that.");
  const { error } = await createAdminClient().from("lula_tutor_posts").update({ status }).eq("id", id);
  revalidatePath("/lula", "layout");
  revalidatePath("/learning-network/lula");
  return error ? no("That didn't save.") : { success: true };
}

/* Asking for a tutor, or to teach */

const Ask = z.object({
  about: z.enum(["tutor", "teach"]),
  /** The tutor they asked for, from that tutor's page. */
  tutor: z.string().trim().max(60).default(""),
  time: z.string().trim().max(80).default(""),
  name: z.string().trim().min(2, "Your name, please.").max(120),
  email: z.email("An email we can reach you at, please.").max(200),
  phone: z.string().trim().max(40),
  grade: z.string().trim().max(20),
  subject: z.string().trim().max(60),
  note: z.string().trim().max(1000),
  adult: z.literal(true, "This form is for a parent, guardian or another adult."),
  /** Hidden from people. Anything here means a bot. */
  website: z.string(),
});
const ABOUT = { tutor: "a tutor for their kid", teach: "teaching on Lula" } as const;

export async function askLula(input: unknown): Promise<Result> {
  const r = Ask.safeParse(input);
  if (!r.success) return issue(r.error);
  const a = r.data;
  if (a.website) return { success: true };
  const [firstName, ...rest] = a.name.split(/\s+/);
  const lines = [a.tutor && `Tutor: ${a.tutor}`, a.time && `Time: ${a.time}`, a.grade && `Grade: ${a.grade}`, a.subject && `Subject: ${a.subject}`, a.note].filter(Boolean).join("\n");
  const saved = await routeFormSubmission({
    formType: "contact",
    formData: { firstName, lastName: rest.join(" "), email: a.email, phone: a.phone || undefined, topic: "Lula", subject: `Asking about ${ABOUT[a.about]}`, message: lines },
  });
  if (!saved.success) return no("That didn't go through. Try again, or email hello@4everforward.net.");
  after(() =>
    alertStaff({ tag: "lula", subject: `Lula: ${a.name} is asking about ${ABOUT[a.about]}`, heading: "Someone wrote in about Lula.", summary: `${a.name} is asking about ${ABOUT[a.about]}.`, rows: [["Tutor", a.tutor], ["Time", a.time], ["Email", a.email], ["Phone", a.phone], ["Grade", a.grade], ["Subject", a.subject]], message: a.note, adminPath: saved.data ? `/leads/${saved.data.leadId}` : undefined, adminLabel: "Open the lead", replyTo: a.email })
  );
  return { success: true };
}
