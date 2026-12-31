"use server";

// Tutoring from the family's side: a parent asks, answers and cancels. A kid
// sees when their next session is and can say thanks with a set phrase.

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { deliver } from "@/lib/email/notify";
import * as mail from "@/lib/email/lula-tutoring";
import { getAuthUser } from "@/lib/auth";
import { BUCKETS, type BucketId } from "@/lib/lula/buckets";
import { CONTACT } from "@/lib/lula/contact";
import type { School } from "@/lib/lula/school";
import { getLulaPlayer } from "@/lib/lula/server";
import { dropFromPlans, emailOf, first, SESSION_COLS, toSession } from "@/lib/lula/tutoring";
import { whenText, type Place } from "@/lib/lula/tutoring-shared";
import { getTutorFeed } from "@/lib/lula/tutors";
import { managedKids } from "@/lib/lula/adults";
import { getViewer } from "@/lib/network/access";
import { createAdminClient } from "@/lib/supabase/admin";

type Result = { success: true } | { success: false; error: string };
const no = (error: string) => ({ success: false as const, error });
const ok = { success: true as const };
const AGAIN = "That didn't save. Try again.";
const refresh = () => revalidatePath("/lula", "layout");

/** The signed-in parent, once their email is confirmed and we've talked. */
async function parent() {
  const [viewer, login] = await Promise.all([getViewer().catch(() => null), getAuthUser().catch(() => null)]);
  if (!viewer?.member.is_active || !login?.email) return null;
  const db = createAdminClient();
  const { data } = await db.from("lula_parents").select("verified_at, verified_email, checked_at, kids:lula_kids(kid_id, school, member:members!inner(full_name))").eq("member_id", viewer.member.id).maybeSingle();
  if (!data?.verified_at || data.verified_email !== login.email.toLowerCase()) return null;
  const also = await managedKids(db, viewer.member.id, !!data.checked_at);
  const { data: more } = also.length ? await db.from("lula_kids").select("kid_id, school, member:members!inner(full_name)").in("kid_id", also) : { data: null };
  const kids = ([...(data.kids ?? []), ...(more ?? [])] as unknown as { kid_id: string; school: School; member: { full_name: string | null } }[]).map((k) => ({ id: k.kid_id, school: k.school, name: first(k.member.full_name, "Your kid") }));
  return { db, email: login.email.toLowerCase(), talked: !!data.checked_at, kids };
}

export interface FamilyTutoring {
  kids: Record<
    string,
    {
      tutors: { id: string; tutor: string; name: string; status: "asked" | "invited" | "active"; goal: string }[];
      ahead: { id: string; when: string; minutes: number; from: string; place: Place; where: string }[];
      past: { when: string; minutes: number; from: string; did: string; went: number | null }[];
    }
  >;
  /** Approved educators a parent can ask, with the schools they teach. */
  /** Educators who invited this family by email. */
  invited: string[];
  choices: { id: string; slug: string; name: string; schools: School[]; subjects: BucketId[] }[];
}
export async function loadFamilyTutoring(): Promise<FamilyTutoring | null> {
  const p = await parent();
  if (!p?.talked || !p.kids.length) return null;
  const ids = p.kids.map((k) => k.id);
  const [{ data: pairs }, { data: mine }, feed] = await Promise.all([
    p.db.from("lula_tutoring").select("id, kid_id, tutor_id, status, goal, tutor:lula_tutors!inner(display_name)").in("kid_id", ids).in("status", ["asked", "invited", "active"]),
    p.db.from("lula_session_kids").select("session_id").in("kid_id", ids).limit(1000),
    getTutorFeed(),
  ]);
  const { data: rows } = mine?.length ? await p.db.from("lula_sessions").select(`${SESSION_COLS}, tutor:lula_tutors!inner(display_name, meet_link, meet_place)`).in("id", [...new Set(mine.map((m) => m.session_id))].slice(-300)).in("status", ["planned", "live", "done"]).order("starts_at", { ascending: false }).limit(200) : { data: [] };
  const now = Date.now();
  const sessions = (rows ?? []).map((r) => ({ s: toSession(r), t: (r as unknown as { tutor: { display_name: string; meet_link: string; meet_place: string } }).tutor }));
  const kids: FamilyTutoring["kids"] = {};
  for (const k of ids)
    kids[k] = {
      tutors: ((pairs ?? []) as unknown as { id: string; kid_id: string; tutor_id: string; status: "asked" | "invited" | "active"; goal: string; tutor: { display_name: string } }[]).filter((x) => x.kid_id === k).map((x) => ({ id: x.id, tutor: x.tutor_id, name: x.tutor.display_name, status: x.status, goal: x.goal })),
      ahead: sessions.filter(({ s }) => s.kids.some((x) => x.id === k) && (s.status === "live" || (s.status === "planned" && Date.parse(s.startsAt) + s.planned * 60_000 > now))).map(({ s, t }) => ({ id: s.id, when: s.startsAt, minutes: s.planned, from: t.display_name, place: s.place, where: s.place === "video" ? t.meet_link : t.meet_place })).reverse(),
      past: sessions.flatMap(({ s, t }) => { const x = s.kids.find((y) => y.id === k); return s.status === "done" && x?.came ? [{ when: s.startsAt, minutes: s.minutes, from: t.display_name, did: x.did, went: x.went }] : []; }).slice(0, 12),
    };
  const { data: invites } = await p.db.from("lula_tutor_invites").select("tutor_id").eq("email", p.email);
  return { kids, invited: (invites ?? []).map((i) => i.tutor_id as string), choices: feed.tutors.map((t) => ({ id: t.member_id, slug: t.slug, name: t.display_name, schools: t.schools ?? [], subjects: t.subjects })) };
}

const Ask = z.object({
  kid: z.uuid(),
  tutor: z.uuid("Pick a tutor."),
  bucket: z.enum(BUCKETS.map((b) => b.id) as [BucketId, ...BucketId[]]),
  note: z.string().trim().max(600).refine((s) => !CONTACT.test(s), "Leave out phone numbers, emails and links. We'll connect you."),
});
export async function askForTutor(input: unknown): Promise<Result> {
  const p = await parent();
  const r = Ask.safeParse(input);
  if (!r.success) return no(r.error.issues[0].message);
  const kid = p?.kids.find((k) => k.id === r.data.kid);
  if (!p || !kid) return no("We couldn't find that kid on your account.");
  if (!p.talked) return no("We need to talk with you once before tutoring starts.");
  const t = (await getTutorFeed(undefined, kid.school)).tutors.find((x) => x.member_id === r.data.tutor);
  if (!t) return no("That tutor doesn't teach their school right now.");
  const { data: had } = await p.db.from("lula_tutoring").select("status").eq("tutor_id", t.member_id).eq("kid_id", kid.id).maybeSingle();
  if (had && ["asked", "active"].includes(had.status)) return no(had.status === "active" ? `${t.display_name} is already their tutor.` : `You've asked ${t.display_name}. We'll email you when they answer.`);
  // The tutor invited this family first, so nobody has to wait for another yes.
  const { data: invited } = await p.db.from("lula_tutor_invites").select("email").eq("tutor_id", t.member_id).eq("email", p.email).maybeSingle();
  const now = !!invited || had?.status === "invited";
  const { error } = await p.db.from("lula_tutoring").upsert({ tutor_id: t.member_id, kid_id: kid.id, status: now ? "active" : "asked", bucket: r.data.bucket, note: r.data.note }, { onConflict: "tutor_id,kid_id" });
  if (error) return no(AGAIN);
  if (invited) await p.db.from("lula_tutor_invites").delete().eq("tutor_id", t.member_id).eq("email", p.email);
  after(async () => {
    const to = await emailOf(p.db, t.member_id);
    if (to) await deliver(to.email, now ? mail.parentAnswered({ name: to.name, kid: kid.name, yes: true }) : mail.parentAsked({ name: to.name, kid: kid.name, note: r.data.note }), { tag: "lula-tutoring" });
  });
  refresh();
  return ok;
}

/** One of this parent's pairings. */
async function pair(id: string) {
  const p = await parent();
  if (!p || !z.uuid().safeParse(id).success) return null;
  const { data } = await p.db.from("lula_tutoring").select("id, tutor_id, kid_id, status").eq("id", id).in("kid_id", p.kids.map((k) => k.id)).maybeSingle();
  return data ? { p, row: data, kid: p.kids.find((k) => k.id === data.kid_id)!.name } : null;
}
export async function answerTutor(id: string, yes: boolean): Promise<Result> {
  const x = await pair(id);
  if (!x || x.row.status !== "invited") return no("We couldn't find that invitation.");
  if (yes === true && !x.p.talked) return no("We need to talk with you once before tutoring starts.");
  const { data } = await x.p.db.from("lula_tutoring").update({ status: yes === true ? "active" : "declined" }).eq("id", id).eq("status", "invited").select("id").maybeSingle();
  if (!data) return no(AGAIN);
  after(async () => {
    const to = await emailOf(x.p.db, x.row.tutor_id);
    if (to) await deliver(to.email, mail.parentAnswered({ name: to.name, kid: x.kid, yes: yes === true }), { tag: "lula-tutoring" });
  });
  refresh();
  return ok;
}
export async function stopTutoring(id: string): Promise<Result> {
  const x = await pair(id);
  if (!x) return no(AGAIN);
  const { error } = await x.p.db.from("lula_tutoring").update({ status: "declined" }).eq("id", id);
  if (error) return no(AGAIN);
  await dropFromPlans(x.p.db, x.row.tutor_id, x.row.kid_id);
  refresh();
  return ok;
}

export async function cantMakeIt(sessionId: string, kidId: string): Promise<Result> {
  const p = await parent();
  const kid = p?.kids.find((k) => k.id === kidId);
  if (!p || !kid || !z.uuid().safeParse(sessionId).success) return no("We couldn't find that session.");
  const { data: s } = await p.db.from("lula_sessions").select("tutor_id, starts_at, kids:lula_session_kids(kid_id)").eq("id", sessionId).eq("status", "planned").maybeSingle();
  const kids = (s?.kids ?? []) as { kid_id: string }[];
  if (!s || !kids.some((k) => k.kid_id === kidId)) return no("That one already started, or was already canceled.");
  const { error } = kids.length === 1 ? await p.db.from("lula_sessions").update({ status: "canceled" }).eq("id", sessionId).eq("status", "planned") : await p.db.from("lula_session_kids").delete().eq("session_id", sessionId).eq("kid_id", kidId);
  if (error) return no(AGAIN);
  after(async () => {
    const to = await emailOf(p.db, s.tutor_id);
    if (to) await deliver(to.email, mail.sessionOff({ name: to.name, kid: kid.name, when: whenText(s.starts_at), by: `${kid.name}'s family`, toTutor: true }), { tag: "lula-tutoring" });
  });
  refresh();
  return ok;
}

/* For the kid */

export interface KidTutoring {
  next: { when: string; from: string; place: Place; where: string } | null;
  last: { id: string; from: string; thanks: number | null } | null;
}
export async function loadKidTutoring(): Promise<KidTutoring | null> {
  const me = await getLulaPlayer();
  if (!me?.school || !me.inClasses) return null;
  const db = createAdminClient();
  const { data } = await db
    .from("lula_session_kids")
    .select("session_id, came, thanks, session:lula_sessions!inner(starts_at, planned_minutes, place, status, tutor:lula_tutors!inner(display_name, meet_link, meet_place, status))")
    .eq("kid_id", me.memberId)
    .in("session.status", ["planned", "live", "done"])
    .gte("session.starts_at", new Date(Date.now() - 14 * 86_400_000).toISOString())
    .limit(100);
  type Row = { session_id: string; came: boolean | null; thanks: number | null; session: { starts_at: string; planned_minutes: number; place: Place; status: string; tutor: { display_name: string; meet_link: string; meet_place: string } } };
  const rows = ((data ?? []) as unknown as Row[]).sort((a, b) => a.session.starts_at.localeCompare(b.session.starts_at));
  const next = rows.find((r) => r.session.status === "live" || (r.session.status === "planned" && Date.parse(r.session.starts_at) + r.session.planned_minutes * 60_000 > Date.now()));
  const last = rows.filter((r) => r.session.status === "done" && r.came).at(-1);
  if (!next && !last) return null;
  return {
    next: next ? { when: next.session.starts_at, from: next.session.tutor.display_name, place: next.session.place, where: next.session.place === "video" ? next.session.tutor.meet_link : next.session.tutor.meet_place } : null,
    last: last ? { id: last.session_id, from: last.session.tutor.display_name, thanks: last.thanks } : null,
  };
}
export async function sayThanks(sessionId: string, phrase: number): Promise<Result> {
  const me = await getLulaPlayer();
  if (!me?.school || !Number.isInteger(phrase) || phrase < 0 || phrase > 3 || !z.uuid().safeParse(sessionId).success) return no(AGAIN);
  const { data } = await createAdminClient().from("lula_session_kids").update({ thanks: phrase }).eq("session_id", sessionId).eq("kid_id", me.memberId).eq("came", true).select("session_id").maybeSingle();
  refresh();
  return data ? ok : no(AGAIN);
}
