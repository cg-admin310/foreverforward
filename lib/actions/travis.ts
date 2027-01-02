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
import { canUseTravis, getCaseFile, getCaseParticipant, getCaseload, getStaffDay } from "@/lib/travis/cases";
import { likeEmail, mayHaveLink, sendLink } from "@/lib/travis/client";
import { clientUrl, closeLinks } from "@/lib/travis/links";
import { getBooking, isTaken } from "@/lib/travis/openings";
import { appointmentCancelledEmail, appointmentEmail, caseEmail } from "@/lib/travis/emails";
import { LA, whenLA } from "@/lib/travis/labels";
import type { BookingSettings, CaseFile, CaseRow, ChatMessage, StaffDay, TravisAction } from "@/lib/travis/types";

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

export async function loadCaseload(): Promise<Result<{ cases: CaseRow[]; day: StaffDay; messages: ChatMessage[]; actions: TravisAction[] }>> {
  const s = await staffAndDb();
  if (!s) return no("Only case managers can open this.");
  const [cases, day, messages, actions] = await Promise.all([getCaseload(s.db, s.staff), getStaffDay(s.db, s.staff), chatHistory(s.db, s.staff, null), openActions(s.db, s.staff, null)]);
  return { success: true, data: { cases, day, messages, actions } };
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
  const { error } = await q;
  return error ? no("The chat didn't clear. Try again.") : ok;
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
  // Only write "resolved" in the record once the flag is really cleared.
  const { data, error } = await s.db.from("participants").update({ travis_escalation_flags: null }).eq("id", id).select("id");
  if (error || !data?.length) return no("That didn't save, so the flag is still up. Try again.");
  await log(s.db, s.staff, id, "flag_resolved", `Followed up on a flag: ${said}`, { flags: p.travis_escalation_flags });
  revalidatePath("/travis");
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

const Link = z.object({ ask: z.enum(["intake", "book"]), note: z.string().trim().max(1000) });
const Reminder = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date."),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Pick a time."),
  subject: z.string().trim().min(2, "Add a subject.").max(150),
  body: z.string().trim().min(5, "Write the reminder.").max(3000),
});
const Steps = z.object({
  steps: z.array(z.object({ text: z.string().trim().min(2, "Write the step.").max(200, "Keep each step under 200 characters."), due_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable() })).min(1, "Add at least one step.").max(12),
});

async function perform(
  db: AdminClient,
  staff: StaffUser,
  p: { id: string; first_name: string; last_name: string; email: string; date_of_birth: string | null; program: string; reminders_on: boolean },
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

  if (kind === "link") {
    const r = Link.safeParse(payload);
    if (!r.success) return issue(r.error);
    if (r.data.ask === "book" && !(await getBooking(db, staff.id)).isOn) return no("Online booking is off, so there would be no times to pick. Turn it on under Booking hours first.");
    return sendLink(db, p, { ...r.data, staff: { id: staff.id, name: staffName(staff), email: staff.email } });
  }

  if (kind === "reminder") {
    const r = Reminder.safeParse(payload);
    if (!r.success) return issue(r.error);
    const sendAt = zonedToUtcIso(r.data.date, r.data.time, LA);
    if (!sendAt || new Date(sendAt) < new Date()) return no("Pick a date and time that's still ahead.");
    if (!p.reminders_on) return no(`${p.first_name} turned reminders off. Send an email or call instead.`);
    const { error } = await db.from("client_reminders").insert({ participant_id: p.id, staff_id: staff.id, send_at: sendAt, subject: r.data.subject, body: r.data.body });
    if (error) return no("That didn't save. Try again.");
    await log(db, staff, p.id, "reminder", `Set a reminder: ${r.data.subject}`, { ...meta, send_at: sendAt });
    return { success: true, data: `Set for ${whenLA(sendAt)}.` };
  }

  if (kind === "steps") {
    const r = Steps.safeParse(payload);
    if (!r.success) return issue(r.error);
    const { error } = await db.from("case_steps").insert(r.data.steps.map((x) => ({ participant_id: p.id, text: x.text, due_on: x.due_on, created_by: staff.id })));
    if (error) return no("That didn't save. Try again.");
    await log(db, staff, p.id, "steps", `Added ${r.data.steps.length} next ${r.data.steps.length === 1 ? "step" : "steps"}`, meta);
    return { success: true, data: `Added to ${p.first_name}'s list.` };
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
    if (isTaken(error)) return no("You already have something at that time. Pick another.");
    if (error) return no("That didn't save. Try again.");
    const url = mayHaveLink(p) ? await clientUrl(db, p.id, staff.id) : undefined;
    const sent = await deliver(p.email, appointmentEmail({ ...a, firstName: p.first_name, staffName: staffName(staff), startsAt, url }), { tag: "case-appointment", replyTo: staff.email });
    await log(db, staff, p.id, "appointment", `Booked: ${a.title}`, { starts_at: startsAt, confirmation_sent: sent });
    return { success: true, data: sent ? `Booked, and ${p.first_name} has a confirmation email.` : `Booked, but the confirmation email didn't go out. Let ${p.first_name} know yourself.` };
  }

  if (kind !== "checkin") return no("That kind of draft isn't supported.");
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
export async function doCaseAction(participantId: string, kind: TravisAction["kind"], payload: unknown): Promise<Result<string>> {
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
  const sent = await deliver(p.email, appointmentCancelledEmail({ firstName: p.first_name, staffName: staffName(s.staff), title: appt.title as string, startsAt: appt.starts_at as string, url: mayHaveLink(p) ? await clientUrl(s.db, p.id, s.staff.id) : undefined }), {
    tag: "case-appointment",
    replyTo: s.staff.email,
  });
  return { success: true, data: sent ? `Cancelled, and ${p.first_name} was told by email.` : `Cancelled, but the email didn't go out. Let ${p.first_name} know yourself.` };
}

/* --------------------------------------------------------------------------
 * People, steps, reminders and booking hours
 * ------------------------------------------------------------------------ */

const Person = z.object({
  name: z.string().trim().min(2, "Enter their name.").max(120),
  email: z.email("Enter a full email address.").max(200),
  phone: z.string().trim().max(40),
  program: z.enum(["father_forward", "tech_ready_youth", "making_moments", "stories_from_my_future"]),
  note: z.string().trim().max(1000),
  sendIntake: z.boolean(),
});

/** Starts a case, assigned to whoever adds it, and can send the intake right away. */
export async function addPerson(input: z.infer<typeof Person>): Promise<Result<{ id: string; said: string }>> {
  const s = await staffAndDb();
  if (!s) return no("Only case managers can do that.");
  const r = Person.safeParse(input);
  if (!r.success) return no(r.error.issues[0]?.message ?? "Check the form and try again.");
  const d = r.data;
  const { data: same } = await s.db.from("participants").select("id, first_name, last_name").ilike("email", likeEmail(d.email)).eq("program", d.program).limit(1);
  if (same?.length) {
    const seen = await getCaseParticipant(s.db, s.staff, same[0].id as string);
    return no(seen ? `${same[0].first_name} ${same[0].last_name} already has a case with that email. Find them in your list.` : "Someone else is already working with a person at that email.");
  }
  const parts = d.name.split(/\s+/);
  const { data, error } = await s.db
    .from("participants")
    .insert({ first_name: parts[0], last_name: parts.slice(1).join(" "), email: d.email.toLowerCase(), phone: d.phone || null, program: d.program, status: "applicant", assigned_case_worker: s.staff.id })
    .select("id, first_name, email, date_of_birth, program")
    .single();
  if (error) return no("That didn't save. Try again.");
  await log(s.db, s.staff, data.id as string, "participant_created", `${staffName(s.staff)} started this case`);
  revalidatePath("/travis");
  let said = `${parts[0]}'s case is started.`;
  if (d.sendIntake && mayHaveLink(data)) {
    const sent = await sendLink(s.db, data, { ask: "intake", note: d.note, staff: { id: s.staff.id, name: staffName(s.staff), email: s.staff.email } });
    said = sent.success ? `${said} The intake is on its way.` : `${said} But the intake didn't go out: ${sent.error}`;
  }
  return { success: true, data: { id: data.id as string, said } };
}

/** The case manager ticks, unticks or removes a step. */
export async function changeStep(participantId: string, stepId: string, change: "done" | "open" | "remove"): Promise<Result> {
  const s = await staffAndDb();
  if (!s) return no("Only case managers can do that.");
  const p = await getCaseParticipant(s.db, s.staff, participantId);
  if (!p) return NOT_YOURS;
  const row = s.db.from("case_steps");
  const { error } = await (change === "remove" ? row.delete() : row.update(change === "done" ? { done_at: new Date().toISOString(), done_by: "staff" } : { done_at: null, done_by: null })).eq("id", stepId).eq("participant_id", p.id);
  return error ? no("That didn't save. Try again.") : ok;
}

export async function cancelReminder(participantId: string, id: string): Promise<Result<string>> {
  const s = await staffAndDb();
  if (!s) return no("Only case managers can do that.");
  const p = await getCaseParticipant(s.db, s.staff, participantId);
  if (!p) return NOT_YOURS;
  const { data } = await s.db.from("client_reminders").update({ status: "cancelled" }).eq("id", id).eq("participant_id", p.id).eq("status", "scheduled").select("id");
  return data?.length ? { success: true, data: "Reminder cancelled." } : no("That reminder already went out.");
}

/** For when an email went to the wrong address. */
export async function closePrivatePage(participantId: string): Promise<Result<string>> {
  const s = await staffAndDb();
  if (!s) return no("Only case managers can do that.");
  const p = await getCaseParticipant(s.db, s.staff, participantId);
  if (!p) return NOT_YOURS;
  await closeLinks(s.db, p.id);
  await log(s.db, s.staff, p.id, "client_link_closed", "Closed their private page links");
  return { success: true, data: "Closed. Old links no longer open anything." };
}

export async function loadBooking(): Promise<Result<BookingSettings>> {
  const s = await staffAndDb();
  return s ? { success: true, data: await getBooking(s.db, s.staff.id) } : no("Only case managers can open this.");
}

const DateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date.");
const Clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Pick a time.");
const Booking = z.object({
  isOn: z.boolean(),
  takesNew: z.boolean(),
  minutes: z.union([z.literal(15), z.literal(20), z.literal(30), z.literal(45), z.literal(60)]),
  noticeHours: z.number().int().min(1).max(168),
  daysAhead: z.number().int().min(1).max(60),
  videoLink: z.string().trim().max(300).refine((v) => !v || /^https:\/\/\S+$/.test(v), "The video link should start with https://"),
  address: z.string().trim().max(300),
  morningNote: z.boolean(),
  hours: z.array(z.object({ weekday: z.number().int().min(0).max(6), opens: Clock, closes: Clock }).refine((h) => h.closes > h.opens, "Each day needs to end after it starts.")).max(21),
  timeOff: z.array(z.object({ from: DateOnly, to: DateOnly }).refine((t) => t.to >= t.from, "Time off needs to end on or after the day it starts.")).max(30),
});

export async function saveBooking(input: BookingSettings): Promise<Result<string>> {
  const s = await staffAndDb();
  if (!s) return no("Only case managers can do that.");
  const r = Booking.safeParse(input);
  if (!r.success) return no(r.error.issues[0]?.message ?? "Check the hours and try again.");
  const b = r.data;
  if (b.isOn && !b.hours.length) return no("Add at least one day before you turn on booking.");
  const id = s.staff.id;
  const { error } = await s.db.from("staff_booking").upsert({ staff_id: id, is_on: b.isOn, takes_new: b.takesNew, minutes: b.minutes, notice_hours: b.noticeHours, days_ahead: b.daysAhead, video_link: b.videoLink || null, address: b.address || null, morning_note: b.morningNote, updated_at: new Date().toISOString() });
  if (error) return no("That didn't save. Try again.");
  // New rows go in before the old ones leave, so a failure never empties the calendar.
  for (const [table, rows] of [
    ["staff_hours", b.hours.map((h) => ({ staff_id: id, ...h }))],
    ["staff_time_off", b.timeOff.map((t) => ({ staff_id: id, starts_on: t.from, ends_on: t.to }))],
  ] as const) {
    const { data: fresh, error: failed } = rows.length ? await s.db.from(table).insert(rows).select("id") : { data: [], error: null };
    if (failed) return no("That didn't save. Try again.");
    let old = s.db.from(table).delete().eq("staff_id", id);
    if (fresh?.length) old = old.not("id", "in", `(${fresh.map((f) => f.id).join(",")})`);
    const { error: stuck } = await old;
    if (stuck) return no("Your old hours are still there too. Save again to clear them.");
  }
  return { success: true, data: b.isOn ? "Saved. People can book you." : "Saved. Online booking is off." };
}
