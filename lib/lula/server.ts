import "server-only";
// Who's playing, and what they may do. Without an account, kids get a free turn each day (free-time.ts).

import { cookies } from "next/headers";
import { cache } from "react";
import { getViewer } from "@/lib/network/access";
import { ageOn } from "@/lib/network/safety";
import { createAdminClient } from "@/lib/supabase/admin";
import { meetSide, TALK_FIRST_UNDER, type Meet } from "./family";
import { BAND_COOKIE } from "./little/deck/deck";
import { getOpen } from "./open";
import { LULA_ORGS, SCHOOL_COOKIE, SCHOOLS, asSchool, schoolOfOrg, type School } from "./school";
import { SAMPLE, SAMPLE_SIGNED_IN } from "./sample/mode";
import { cleanSave, type LulaSave } from "./save";


export interface LulaPlayer {
  memberId: string;
  save: LulaSave | null;
  /** Elementary, middle or high. Null for staff and educators who aren't in one. */
  school: School | null;
  /** 0 is kindergarten. Null when no parent has set one. */
  grade: number | null;
  /** "ok" when they may meet friends in a room. Otherwise, what's missing. */
  meet: Meet;
  /** Who a room they open is for. Sky Deck and the teens never share one. */
  group: "middle" | "high" | "deck" | null;
  /** And their parent switched messages on, and typing is open on LULA: may type to friends. */
  canType: boolean;
  /** And their parent switched voice on, and voice is open on LULA: may talk out loud with friends. */
  canTalk: boolean;
  /** A kid whose parent set them up, or an active LULA member: may follow and cheer. */
  isMember: boolean;
  /** Their parent said the browser's maker may turn their reading into words (see little/listen.ts). */
  listen: boolean;
  /** May send in games they make. */
  canSend: boolean;
  /** May open their school's class site. */
  inClasses: boolean;
  /** The schools they teach in. All three for Forever Forward staff. */
  teaches: School[];
  canTeach: boolean;
}

interface Link {
  school: School;
  grade: number;
  games: boolean;
  friends: boolean;
  /** Missing until migration 048 has run. */
  messages?: boolean;
  voice: boolean;
  /** Missing until migration 055 has run. */
  listen?: boolean;
  parent: { verified_at: string | null; checked_at: string | null };
}
/** The signed-in LULA member, or null (a guest, a parent, or someone from another part of the site). */
export const getLulaPlayer = cache(async (): Promise<LulaPlayer | null> => {
  const viewer = await getViewer().catch(() => null);
  if (!viewer || !viewer.member.is_active) return null;
  const db = createAdminClient();
  const id = viewer.member.id;
  const [{ data: rows }, { data: kidRow }, open] = await Promise.all([
    db.from("net_org_members").select("role, status, org:net_orgs!inner(slug, status)").eq("member_id", id).in("org.slug", LULA_ORGS),
    db.from("lula_kids").select("*, parent:lula_parents!inner(verified_at, checked_at)").eq("kid_id", id).maybeSingle(),
    getOpen(),
  ]);
  const standings = (rows ?? []) as unknown as { role: string; status: string; org: { slug: string; status: string } }[];
  const active = standings.filter((s) => s.status === "active" && s.org.status === "active");
  const link = kidRow as unknown as Link | null;
  const age = viewer.member.date_of_birth ? ageOn(viewer.member.date_of_birth) : null;
  // Their parent confirmed an email and gave permission. What other people can see takes a talk with us too.
  const talked = !!link?.parent.checked_at;
  const kid = !!link?.parent.verified_at && !standings.some((s) => s.status === "disabled") && age !== null;
  if (link ? !kid : !active.length && !viewer.isStaff) return null;
  const teaches = viewer.isStaff ? SCHOOLS.map((s) => s.id) : active.filter((s) => s.role === "admin" || s.role === "instructor").map((s) => schoolOfOrg(s.org.slug)!);
  const school = link?.school ?? (teaches.length ? null : schoolOfOrg(active[0]?.org.slug ?? ""));
  const inClasses = viewer.isStaff || active.some((s) => !link || schoolOfOrg(s.org.slug) === link.school);
  const { data: row, error: readError } = await db.from("lula_progress").select("save").eq("member_id", id).maybeSingle();
  // A failed read must not look like a first sign-in and import a guest save.
  if (readError) throw new Error("Could not load LULA progress. Try again.");
  const side = link ? meetSide(age, link.grade) : null;
  const teen = side === "teen";
  // The database checks the same things again before a room or voice opens.
  const meet: Meet = !link ? "account" : !side ? (school === "elementary" ? "young" : "age") : side === "deck" && !open.deck ? "closed" : !link.friends ? "off" : !talked || !inClasses ? "talk" : "ok";
  return {
    memberId: id,
    save: row ? cleanSave(row.save) : null,
    school,
    grade: link?.grade ?? null,
    meet,
    group: side === "deck" ? "deck" : teen && link!.school !== "elementary" ? link!.school : null,
    canType: teen && meet === "ok" && open.messages && !!link!.messages,
    canTalk: teen && meet === "ok" && open.voice && link!.voice,
    isMember: true,
    listen: !!link?.listen,
    canSend: school !== "elementary" && (link ? link.games && (talked || (age ?? 0) >= TALK_FIRST_UNDER) : active.length > 0),
    inClasses,
    teaches,
    canTeach: teaches.length > 0,
  };
});

/** Has their own family page (a row in lula_parents), even when they also teach. */
export const hasFamily = cache(async (): Promise<boolean> => {
  const viewer = await getViewer().catch(() => null);
  if (!viewer) return false;
  const { data } = await createAdminClient().from("lula_parents").select("member_id").eq("member_id", viewer.member.id).maybeSingle();
  return !!data;
});

/** Who the header is talking to. */
export const getLulaWho = cache(async (): Promise<"player" | "parent" | "guest"> => {
  if (await getLulaPlayer()) return "player";
  return (await hasFamily()) ? "parent" : "guest";
});

/** An educator or staff member: signed in to teach, not to play. They start in the studio. */
export const isTeacher = cache(async (): Promise<boolean> => {
  const player = await getLulaPlayer();
  return !!player?.canTeach && !player.school;
});

/** Planets, points and progress belong to an account. In test mode the test bar can pretend. */
export const isSignedIn = cache(async (): Promise<boolean> => !!(await getLulaPlayer()) || (SAMPLE && (await cookies()).get(SAMPLE_SIGNED_IN)?.value === "1"));

/** 3rd to 5th grade: what they last picked, or the grade their parent set. */
export const isBigKid = cache(async (): Promise<boolean> => {
  const picked = (await cookies()).get(BAND_COOKIE)?.value;
  if (picked) return picked === "g35";
  const grade = (await getLulaPlayer())?.grade ?? 0;
  return grade >= 3 && grade <= 5;
});

/** A kid's own school, or the one a visitor picked. Null when nobody has said. */
export const getSchool = cache(async (): Promise<School | null> => {
  const player = await getLulaPlayer();
  return player?.school ?? asSchool((await cookies()).get(SCHOOL_COOKIE)?.value);
});
