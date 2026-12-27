"use server";

// Educators write home about a kid they teach. It goes to the parent or
// guardian, never to the kid.

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { CONTACT } from "@/lib/lula/contact";
import { sendNoteHome } from "@/lib/lula/parents";
import { orgOf } from "@/lib/lula/school";
import { getLulaPlayer, type LulaPlayer } from "@/lib/lula/server";
import { pairingsOf, tutorMe } from "@/lib/lula/tutoring";
import { getViewer } from "@/lib/network/access";
import { createAdminClient } from "@/lib/supabase/admin";

export interface Student {
  id: string;
  name: string;
  /** Their classes with this educator. */
  classes: string[];
}
const DAILY = 40;

/** Kids in a class this educator made or leads, whose parent has talked with us. */
async function studentsOf(me: LulaPlayer): Promise<Student[]> {
  const { data } = await createAdminClient()
    .from("net_enrollments")
    .select("member_id, member:members!net_enrollments_member_id_fkey!inner(full_name), offering:net_offerings!inner(instructor_id, org:net_orgs!inner(slug), course:net_courses!inner(title, created_by))")
    .in("offering.org.slug", me.teaches.map(orgOf))
    .eq("access", "active")
    .limit(2000);
  const mine = ((data ?? []) as unknown as { member_id: string; member: { full_name: string | null }; offering: { instructor_id: string | null; course: { title: string; created_by: string | null } } }[]).filter((e) => e.offering.instructor_id === me.memberId || e.offering.course.created_by === me.memberId);
  const out = new Map<string, Student>();
  // The kids they tutor count too, in a class or not.
  const tutor = await tutorMe();
  if (tutor?.tutor.status === "approved") for (const p of await pairingsOf(tutor.db, tutor.id, tutor.teaches)) if (p.status === "active") out.set(p.kid, { id: p.kid, name: p.name, classes: ["Tutoring"] });
  const { data: linked } = await createAdminClient().from("lula_kids").select("kid_id, parent:lula_parents!inner(checked_at)").in("kid_id", [...new Set(mine.map((e) => e.member_id))]).not("parent.checked_at", "is", null);
  const ok = new Set((linked ?? []).map((l) => l.kid_id as string));
  for (const e of mine) {
    if (!ok.has(e.member_id)) continue;
    const s = out.get(e.member_id) ?? { id: e.member_id, name: e.member.full_name?.trim().split(/\s+/)[0] || "A student", classes: [] };
    s.classes.push(e.offering.course.title);
    out.set(e.member_id, s);
  }
  return [...out.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export async function myStudents(): Promise<Student[]> {
  const me = await getLulaPlayer();
  return me?.canTeach ? studentsOf(me) : [];
}

const Note = z.object({
  kid: z.string().uuid(),
  body: z.string().trim().min(10, "Write a little more.").max(1000).refine((s) => !CONTACT.test(s), "Leave out links, phone numbers, emails and social accounts. Families reach you through Forever Forward."),
});

export async function writeHome(input: unknown): Promise<{ success: true } | { success: false; error: string }> {
  const me = await getLulaPlayer();
  if (!me?.canTeach) return { success: false, error: "Sign in as an educator to do that." };
  const r = Note.safeParse(input);
  if (!r.success) return { success: false, error: r.error.issues[0].message };
  if (!(await studentsOf(me)).some((s) => s.id === r.data.kid)) return { success: false, error: "They aren't one of your students." };
  const db = createAdminClient();
  const [{ count }, { data: page }, viewer] = await Promise.all([
    db.from("lula_notes").select("id", { count: "exact", head: true }).eq("from_id", me.memberId).gte("created_at", new Date(Date.now() - 86_400_000).toISOString()),
    db.from("lula_tutors").select("display_name").eq("member_id", me.memberId).maybeSingle(),
    getViewer(),
  ]);
  if ((count ?? 0) >= DAILY) return { success: false, error: "That's a lot of notes for one day. Come back tomorrow." };
  const from = page?.display_name ?? viewer?.member.full_name ?? "Their educator";
  const { error } = await db.from("lula_notes").insert({ kid_id: r.data.kid, from_id: me.memberId, from_name: from, body: r.data.body });
  if (error) return { success: false, error: "That didn't send. Try again." };
  after(() => sendNoteHome(r.data.kid, from, r.data.body));
  revalidatePath("/lula/family");
  return { success: true };
}
