"use server";

// The case manager's side of Travis. Every action checks who is asking and
// whether the case is theirs. This is the only place a draft becomes real:
// decideAction() sends the email, books the call or saves the note, once.

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getOptionalStaffUser, type StaffUser } from "@/lib/auth";
import { createAdminClient, type AdminClient } from "@/lib/supabase/admin";
import { deliver } from "@/lib/email/notify";
import { zonedToUtcIso } from "@/lib/network/cohorts";
import { canUseTravis, getCaseFile, getCaseParticipant, getCaseload } from "@/lib/travis/cases";
import { appointmentCancelledEmail, appointmentEmail, caseEmail } from "@/lib/travis/emails";
import { LA } from "@/lib/travis/labels";
import type { CaseFile, CaseRow, ChatMessage, TravisAction } from "@/lib/travis/types";

type Result<T = undefined> = { success: true; data: T } | { success: false; error: string };
const no = (error: string) => ({ success: false as const, error });
const ok = { success: true as const, data: undefined };
const NOT_YOURS = no("That case isn't assigned to you.");

async function staffAndDb(): Promise<{ staff: StaffUser; db: AdminClient } | null> {
  const staff = await getOptionalStaffUser();
  return staff && canUseTravis(staff) ? { staff, db: createAdminClient() } : null;
}

const staffName = (s: StaffUser) => s.full_name?.trim() || "Your case manager";

async function log(db: AdminClient, staff: StaffUser, participantId: string, type: string, description: string, metadata: object = {}) {
  await db.from("activities").insert({ activity_type: type, description, participant_id: participantId, metadata, performed_by: staff.id });
}

async function openActions(db: AdminClient, staff: StaffUser, participantId: string | null): Promise<TravisAction[]> {
  let q = db
    .from("travis_actions")
    .select("id, kind, payload, created_at, participant_id, participant:participants(first_name, last_name)")
    .eq("staff_id", staff.id)
    .eq("status", "proposed");
  if (participantId) q = q.eq("participant_id", participantId);
  const { data } = await q.order("created_at").limit(30);
  return ((data ?? []) as unknown as {
    id: string;
    kind: string;
    payload: unknown;
    created_at: string;
    participant_id: string;
    participant: { first_name: string; last_name: string } | null;
  }[]).map(
    (a) =>
      ({
        id: a.id,
        kind: a.kind,
        payload: a.payload,
        createdAt: a.created_at,
        participantId: a.participant_id,
        participantName: a.participant ? `${a.participant.first_name} ${a.participant.last_name}` : "Participant",
      }) as TravisAction
  );
}

async function chatHistory(db: AdminClient, staff: StaffUser, participantId: string | null): Promise<ChatMessage[]> {
  let q = db.from("travis_staff_messages").select("role, content").eq("staff_id", staff.id);
  q = participantId ? q.eq("participant_id", participantId) : q.is("participant_id", null);
  const { data } = await q.order("created_at", { ascending: false }).limit(40);
  return ((data ?? []) as ChatMessage[]).reverse();
}

export async function loadCaseload(): Promise<Result<{ cases: CaseRow[]; messages: ChatMessage[]; actions: TravisAction[] }>> {
  const s = await staffAndDb();
  if (!s) return no("Only case managers can open this.");
  const [cases, messages, actions] = await Promise.all([getCaseload(s.db, s.staff), chatHistory(s.db, s.staff, null), openActions(s.db, s.staff, null)]);
  return { success: true, data: { cases, messages, actions } };
}

export async function loadCase(id: string): Promise<Result<{ file: CaseFile; messages: ChatMessage[]; actions: TravisAction[] }>> {
  const s = await staffAndDb();
  if (!s) return no("Only case managers can open this.");
  const file = await getCaseFile(s.db, s.staff, id);
  if (!file) return NOT_YOURS;
  const [messages, actions] = await Promise.all([chatHistory(s.db, s.staff, id), openActions(s.db, s.staff, id)]);
  return { success: true, data: { file, messages, actions } };
}

export async function clearChat(participantId: string | null): Promise<Result> {
  const s = await staffAndDb();
  if (!s) return no("Only case managers can do that.");
  let q = s.db.from("travis_staff_messages").delete().eq("staff_id", s.staff.id);
  q = participantId ? q.eq("participant_id", participantId) : q.is("participant_id", null);
  await q;
  return ok;
}

export async function takeCase(id: string): Promise<Result> {
  const s = await staffAndDb();
  if (!s) return no("Only case managers can do that.");
  const p = await getCaseParticipant(s.db, s.staff, id);
  if (!p) return NOT_YOURS;
  // Only if nobody took it in the meantime.
  const { data } = await s.db.from("participants").update({ assigned_case_worker: s.staff.id }).eq("id", id).is("assigned_case_worker", null).select("id");
  if (!data?.length) return no("Someone already took this case. Refresh to see who.");
  await log(s.db, s.staff, id, "case_assigned", `${staffName(s.staff)} took this case`);
  revalidatePath("/travis");
  return ok;
}

/** The person was contacted about what they told Travis; the note says what was done. */
export async function resolveFlags(id: string, note: string): Promise<Result> {
  const s = await staffAndDb();
  if (!s) return no("Only case managers can do that.");
  const p = await getCaseParticipant(s.db, s.staff, id);
  if (!p) return NOT_YOURS;
  const said = note.trim().slice(0, 1000);
  if (said.length < 5) return no("Write a line about how you followed up.");
  await s.db.from("participants").update({ travis_escalation_flags: null }).eq("id", id);
  await log(s.db, s.staff, id, "flag_resolved", `Followed up on a flag: ${said}`, { flags: p.travis_escalation_flags });
  return ok;
}

/* --------------------------------------------------------------------------
 * Approving a draft
 * ------------------------------------------------------------------------ */

const Email = z.object({ subject: z.string().trim().min(2, "Add a subject.").max(150), body: z.string().trim().min(5, "The email is empty.").max(6000) });
const Appointment = z.object({
  title: z.string().trim().min(2, "Say what it's about.").max(120),
  kind: z.enum(["call", "video", "in_person"]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date."),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Pick a time."),
  minutes: z.coerce.number().int().min(5, "At least 5 minutes.").max(480),
  location: z.string().trim().max(300),
  message: z.string().trim().max(1000),
});
const Checkin = z.object({
  checkin_type: z.enum(["weekly", "milestone", "concern", "celebration"]),
  notes: z.string().trim().min(3, "The note is empty.").max(5000),
  action_items: z.array(z.string().trim().max(300)).max(12),
  follow_up_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
});

async function perform(
  db: AdminClient,
  staff: StaffUser,
  p: { id: string; first_name: string; last_name: string; email: string },
  kind: string,
  payload: unknown,
  byTravis: boolean
): Promise<Result<string>> {
  const meta = byTravis ? { drafted_by: "travis" } : {};
  const issue = (e: z.ZodError) => no(e.issues[0]?.message ?? "Check the draft and try again.");

  if (kind === "email") {
    const r = Email.safeParse(payload);
    if (!r.success) return issue(r.error);
    const sent = await deliver(p.email, caseEmail(r.data), { tag: "case-email", replyTo: staff.email });
    if (!sent) return no("The email didn't go out. Check the address on the case, or that email is set up, and try again.");
    await db.from("emails").insert({
      recipient_email: p.email,
      recipient_name: `${p.first_name} ${p.last_name}`,
      recipient_type: "participant",
      recipient_id: p.id,
      subject: r.data.subject,
      body: r.data.body,
      status: "sent",
      ai_generated: byTravis,
      sent_at: new Date().toISOString(),
      created_by: staff.id,
    });
    await log(db, staff, p.id, "email", `Emailed ${p.first_name}: ${r.data.subject}`, meta);
    return { success: true, data: `Sent to ${p.email}. Replies go to you.` };
  }

  if (kind === "appointment") {
    const r = Appointment.safeParse(payload);
    if (!r.success) return issue(r.error);
    const a = r.data;
    const startsAt = zonedToUtcIso(a.date, a.time, LA);
    if (!startsAt || new Date(startsAt) < new Date()) return no("Pick a date and time that's still ahead.");
    if (a.kind !== "call" && !a.location) return no(a.kind === "video" ? "Add the video link." : "Add the address.");
    // One person, one place at a time.
    const from = new Date(new Date(startsAt).getTime() - 480 * 60_000).toISOString();
    const end = new Date(startsAt).getTime() + a.minutes * 60_000;
    const { data: near } = await db.from("case_appointments").select("title, starts_at, minutes").eq("staff_id", staff.id).eq("status", "scheduled").gte("starts_at", from).lt("starts_at", new Date(end).toISOString());
    const clash = (near ?? []).find((n) => new Date(n.starts_at).getTime() + n.minutes * 60_000 > new Date(startsAt).getTime());
    if (clash) return no(`You already have "${clash.title}" at that time. Pick another.`);
    const { error } = await db.from("case_appointments").insert({
      participant_id: p.id,
      staff_id: staff.id,
      title: a.title,
      kind: a.kind,
      starts_at: startsAt,
      minutes: a.minutes,
      location: a.location || null,
      message: a.message || null,
    });
    if (error) return no("That didn't save. Try again.");
    const sent = await deliver(p.email, appointmentEmail({ ...a, firstName: p.first_name, staffName: staffName(staff), startsAt }), { tag: "case-appointment", replyTo: staff.email });
    await log(db, staff, p.id, "appointment", `Booked: ${a.title}`, { starts_at: startsAt, confirmation_sent: sent });
    return { success: true, data: sent ? `Booked, and ${p.first_name} has a confirmation email.` : `Booked, but the confirmation email didn't go out. Let ${p.first_name} know yourself.` };
  }

  const r = Checkin.safeParse(payload);
  if (!r.success) return issue(r.error);
  const c = r.data;
  const { error } = await db.from("checkins").insert({
    participant_id: p.id,
    case_worker_id: staff.id,
    checkin_type: c.checkin_type,
    notes: c.notes,
    action_items: c.action_items.filter(Boolean),
    follow_up_needed: !!c.follow_up_date,
    follow_up_date: c.follow_up_date,
  });
  if (error) return no("That didn't save. Try again.");
  await log(db, staff, p.id, "check_in", `${c.checkin_type} check-in recorded`, meta);
  return { success: true, data: "Saved to the case." };
}

/** Approve (with the case manager's edits) or dismiss one draft. */
export async function decideAction(id: string, decision: "approve" | "dismiss", payload?: unknown): Promise<Result<string>> {
  const s = await staffAndDb();
  if (!s) return no("Only case managers can do that.");
  const { db, staff } = s;
  // Claim it first, so a double click can't send twice.
  const { data: row } = await db
    .from("travis_actions")
    .update({ status: decision === "approve" ? "working" : "dismissed", decided_at: new Date().toISOString() })
    .eq("id", id)
    .eq("staff_id", staff.id)
    .eq("status", "proposed")
    .select("id, kind, participant_id, payload")
    .maybeSingle();
  if (!row) return no("That draft was already handled.");
  if (decision === "dismiss") return { success: true, data: "Dismissed." };

  const release = () => db.from("travis_actions").update({ status: "proposed", decided_at: null }).eq("id", id);
  try {
    const p = await getCaseParticipant(db, staff, row.participant_id as string);
    if (!p) {
      await release();
      return NOT_YOURS;
    }
    const final = payload ?? row.payload;
    const done = await perform(db, staff, p, row.kind as string, final, true);
    if (!done.success) {
      await release();
      return done;
    }
    await db.from("travis_actions").update({ status: "done", payload: final, result: done.data }).eq("id", id);
    revalidatePath("/travis");
    return done;
  } catch (err) {
    // Not released: it may have gone out before the failure, so don't offer to send it again.
    console.error("Travis action failed:", err);
    return no("Something went wrong partway through. Check the case before trying again.");
  }
}

/** The same email, call and note, started by hand instead of by Travis. */
export async function doCaseAction(participantId: string, kind: "email" | "appointment" | "checkin", payload: unknown): Promise<Result<string>> {
  const s = await staffAndDb();
  if (!s) return no("Only case managers can do that.");
  const p = await getCaseParticipant(s.db, s.staff, participantId);
  if (!p) return NOT_YOURS;
  const done = await perform(s.db, s.staff, p, kind, payload, false);
  revalidatePath("/travis");
  return done;
}

export async function setAppointmentStatus(id: string, status: "done" | "missed" | "cancelled"): Promise<Result<string>> {
  const s = await staffAndDb();
  if (!s) return no("Only case managers can do that.");
  const { data: appt } = await s.db.from("case_appointments").select("*").eq("id", id).maybeSingle();
  const p = appt ? await getCaseParticipant(s.db, s.staff, appt.participant_id as string) : null;
  if (!appt || !p) return NOT_YOURS;
  const { data: changed } = await s.db.from("case_appointments").update({ status }).eq("id", id).eq("status", "scheduled").select("id");
  if (!changed?.length) return no("That appointment was already updated.");
  await log(s.db, s.staff, p.id, "appointment", `${appt.title}: ${status}`);
  if (status !== "cancelled" || new Date(appt.starts_at as string) < new Date()) return { success: true, data: "Updated." };
  const sent = await deliver(p.email, appointmentCancelledEmail({ firstName: p.first_name, staffName: staffName(s.staff), title: appt.title as string, startsAt: appt.starts_at as string }), {
    tag: "case-appointment",
    replyTo: s.staff.email,
  });
  return { success: true, data: sent ? `Cancelled, and ${p.first_name} was told by email.` : `Cancelled, but the email didn't go out. Let ${p.first_name} know yourself.` };
}
