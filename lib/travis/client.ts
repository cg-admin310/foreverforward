import "server-only";
// The client's side: one person, reached either by the private link in an
// email or by their Learning Network account. Everything below acts on that
// person only, whichever way they came in, so both pages and Travis share it.

import { cookies } from "next/headers";
import { getOptionalMember } from "@/lib/auth";
import type { Member } from "@/types/database";
import { createAdminClient, type AdminClient } from "@/lib/supabase/admin";
import { alertStaff, deliver } from "@/lib/email/notify";
import { ADULT_AGE, ageOn } from "@/lib/network/safety";
import { zonedParts } from "@/lib/network/cohorts";
import { appointmentCancelledEmail, appointmentEmail, clientLinkEmail } from "@/lib/travis/emails";
import { cleanAnswers, missingRequired, type IntakeAnswers } from "@/lib/travis/intake";
import { LA, whenLA } from "@/lib/travis/labels";
import { CLIENT_COOKIE, clientUrl, readKey } from "@/lib/travis/links";
import { bookableStaff, getOpenings, isTaken, meetingKinds } from "@/lib/travis/openings";
import type { AppointmentPayload, CaseStep, ClientDesk, Opening } from "@/lib/travis/types";

export type Via = "link" | "account";
export type Result<T = undefined> = { success: true; data: T } | { success: false; error: string };
const no = (error: string) => ({ success: false as const, error });
const ok = { success: true as const, data: undefined };

/** How many upcoming appointments someone can book for themselves. */
const MAX_BOOKED = 2;

export interface ClientCase {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  program: string;
  status: string;
  date_of_birth: string | null;
  assigned_case_worker: string | null;
  travis_escalation_flags: string[] | null;
  reminders_on: boolean;
  cohort: { case_worker: string | null } | null;
}
const CASE = "id, first_name, last_name, email, phone, program, status, date_of_birth, assigned_case_worker, travis_escalation_flags, reminders_on, cohort:cohorts!participants_cohort_id_fkey(case_worker)";

export interface Client {
  via: Via;
  person: ClientCase | null;
  member: Member | null;
}

export const clientName = (c: Client) => (c.person ? `${c.person.first_name} ${c.person.last_name}`.trim() : (c.member?.full_name?.trim() ?? ""));
const clientEmail = (c: Client) => c.person?.email ?? c.member!.email;
const managerOf = (p: ClientCase | null) => p?.assigned_case_worker ?? p?.cohort?.case_worker ?? null;

export function isAdult(member: Pick<Member, "date_of_birth">): boolean {
  const age = member.date_of_birth ? ageOn(member.date_of_birth) : null;
  return age !== null && age >= ADULT_AGE;
}

/** Private pages are for adults: nobody the record says is under 18, and no youth programs. */
export function mayHaveLink(p: { date_of_birth: string | null; program: string }): boolean {
  const age = p.date_of_birth ? ageOn(p.date_of_birth) : null;
  return age !== null ? age >= ADULT_AGE : p.program === "father_forward" || p.program === "making_moments";
}

async function caseById(db: AdminClient, id: string): Promise<ClientCase | null> {
  const { data } = await db.from("participants").select(CASE).eq("id", id).maybeSingle();
  return data as unknown as ClientCase | null;
}

export const likeEmail = (email: string) => email.trim().replace(/[\\%_]/g, "\\$&");

/** The link this browser opened, whether or not they've said they're an adult yet. */
export async function openLink(db: AdminClient): Promise<{ id: string; adult: boolean; person: ClientCase } | null> {
  const id = readKey((await cookies()).get(CLIENT_COOKIE)?.value ?? "");
  if (!id) return null;
  const { data } = await db.from("client_links").select("id, participant_id, adult_at").eq("id", id).is("revoked_at", null).gt("expires_at", new Date().toISOString()).maybeSingle();
  const person = data ? await caseById(db, data.participant_id as string) : null;
  return data && person && mayHaveLink(person) ? { id: data.id as string, adult: !!data.adult_at, person } : null;
}

export async function currentClient(via: Via, db = createAdminClient()): Promise<Client | null> {
  if (via === "link") {
    const link = await openLink(db);
    if (!link?.adult) return null;
    const { data } = await db.from("members").select("*").eq("participant_id", link.person.id).limit(1);
    return { via, person: link.person, member: (data?.[0] as Member | undefined) ?? null };
  }
  const member = await getOptionalMember();
  if (!member || !member.is_active || !isAdult(member)) return null;
  // Only a connected case. Matching on email alone would let anyone who signs
  // up with a client's address read that client's file.
  return { via, member, person: member.participant_id ? await caseById(db, member.participant_id) : null };
}

/** A case under the same email that this account isn't connected to. */
async function unconnectedCase(db: AdminClient, c: Client): Promise<string | null> {
  if (c.person || !c.member) return null;
  const { data } = await db.from("participants").select("id, date_of_birth, program").ilike("email", likeEmail(c.member.email)).order("created_at", { ascending: false }).limit(10);
  // A parent's email can also be on their child's case. That one isn't theirs.
  return (data?.find(mayHaveLink)?.id as string | undefined) ?? null;
}

/* ------------------------------------------------------------------ intake */

export interface IntakeRow {
  id: string | null;
  answers: IntakeAnswers;
  status: "draft" | "submitted";
}

/** Their one intake, whether it was started from the link or the account. */
export async function getIntake(db: AdminClient, c: Client): Promise<IntakeRow> {
  for (const [col, id] of [["participant_id", c.person?.id], ["member_id", c.member?.id]] as const) {
    if (!id) continue;
    const { data, error } = await db.from("path_forward_intakes").select("id, answers, status").eq(col, id).maybeSingle();
    if (error) throw new Error(`intake: ${error.message}`);
    if (data) return data as IntakeRow;
  }
  return { id: null, answers: {}, status: "draft" };
}

/** Adds these answers to what's saved. Returns the whole set. */
export async function saveIntake(db: AdminClient, c: Client, input: unknown): Promise<IntakeAnswers> {
  const before = await getIntake(db, c);
  const answers = { ...before.answers, ...cleanAnswers(input) };
  const { error } = before.id
    ? await db.from("path_forward_intakes").update({ answers }).eq("id", before.id)
    : await db.from("path_forward_intakes").insert({ member_id: c.member?.id ?? null, participant_id: c.person?.id ?? null, answers });
  if (error) throw new Error(`intake: ${error.message}`);
  return answers;
}

/** Sends the intake to the team and puts it on their case, starting one if there isn't one. */
export async function submitIntake(db: AdminClient, c: Client, input: IntakeAnswers): Promise<Result> {
  const all = await saveIntake(db, c, input);
  const left = missingRequired(all);
  if (left.length) return no(`Still needed: ${left.map((q) => q.label).join(" ")}`);
  if (await unconnectedCase(db, c)) return no("We already have a file under your email. Connect it first (the button is at the top of this page), then send this.");

  let p = c.person;
  if (!p) {
    const parts = (c.member!.full_name || all.preferred_name).trim().split(/\s+/);
    const { data, error } = await db
      .from("participants")
      .insert({ first_name: parts[0], last_name: parts.slice(1).join(" "), email: c.member!.email, phone: all.phone, city: all.city || null, date_of_birth: c.member!.date_of_birth, program: "father_forward", status: "applicant" })
      .select(CASE)
      .single();
    if (error) throw new Error(error.message);
    p = data as unknown as ClientCase;
    await db.from("members").update({ participant_id: p.id }).eq("id", c.member!.id);
  }
  // Fills gaps on the case. It never writes over what staff recorded.
  const fill = { phone: all.phone, city: all.city, goals: all.goal, barriers: all.in_the_way, employment_status: all.work, it_experience_level: all.experience };
  await Promise.all(
    Object.entries(fill)
      .filter(([, v]) => v)
      .map(([k, v]) => db.from("participants").update({ [k]: v }).eq("id", p.id).is(k, null))
  );
  const row = await getIntake(db, c);
  const { error } = await db.from("path_forward_intakes").update({ status: "submitted", submitted_at: new Date().toISOString(), participant_id: p.id }).eq("id", row.id!);
  if (error) throw new Error(error.message);
  const again = row.status === "submitted";
  await db.from("activities").insert({ activity_type: "intake", description: again ? "Updated their Path Forward intake" : "Sent in their Path Forward intake", participant_id: p.id, metadata: {} });
  if (!again) {
    const name = clientName({ ...c, person: p }) || all.preferred_name;
    await tellManager(db, p, {
      subject: `Path Forward intake: ${name}`,
      heading: "A new intake came in.",
      summary: `${name} finished their Path Forward intake.`,
      rows: [["Goes by", all.preferred_name], ["Good time to reach them", all.contact_time], ["Class times that work", all.availability]],
      todo: managerOf(p) ? "Read it before you talk, and add a next step." : "Nobody has this case yet. Take it if it's yours, and call them at a good time.",
      tag: "intake",
    });
  }
  return ok;
}

type Note = { subject: string; heading: string; summary: string; rows: [string, string][]; message?: string; todo?: string; tag: string };

/** Their case manager by name if they have one, otherwise the shared inbox. */
async function tellManager(db: AdminClient, p: ClientCase, n: Note): Promise<boolean> {
  const id = managerOf(p);
  const { data: m } = id ? await db.from("users").select("email").eq("id", id).maybeSingle() : { data: null };
  return alertStaff({ ...n, to: (m?.email as string | undefined) ?? undefined, adminPath: `/travis?case=${p.id}`, adminLabel: "Open the case", replyTo: p.email });
}

/* ----------------------------------------------------------------- booking */

export type NamedOpening = Opening & { with: string };

export async function openingsFor(db: AdminClient, c: Client): Promise<{ kinds: AppointmentPayload["kind"][]; openings: NamedOpening[] }> {
  // Someone with an account but no case yet starts with the intake.
  if (!c.person) return { kinds: [], openings: [] };
  const staff = await bookableStaff(db, managerOf(c.person));
  const all = (await Promise.all(staff.map(async (s) => (await getOpenings(db, s.id, s.settings)).map((o) => ({ ...o, with: s.name }))))).flat();
  // When several people are free at once, one is enough.
  const seen = new Set<string>();
  const openings = all.sort((a, b) => a.startsAt.localeCompare(b.startsAt)).filter((o) => !seen.has(o.startsAt) && seen.add(o.startsAt));
  return { kinds: staff.length === 1 ? meetingKinds(staff[0].settings) : staff.length ? ["call"] : [], openings };
}

const upcoming = (db: AdminClient, participantId: string) =>
  db.from("case_appointments").select("id, title, kind, starts_at, minutes, location, status, staff_id, staff:users(full_name, email)").eq("participant_id", participantId).eq("status", "scheduled").gte("starts_at", new Date().toISOString()).order("starts_at").limit(10);
type Appt = { id: string; title: string; kind: AppointmentPayload["kind"]; starts_at: string; minutes: number; location: string | null; status: "scheduled"; staff_id: string | null; staff: { full_name: string | null; email: string } | null };

/** Books an open time, or moves one of their appointments to it. */
export async function bookTime(db: AdminClient, c: Client, input: { startsAt: string; kind: AppointmentPayload["kind"]; about?: string; move?: string }): Promise<Result<string>> {
  const p = c.person;
  if (!p) return no("Send your intake first, so we know who we're talking to.");
  const { data } = await upcoming(db, p.id);
  const mine = (data ?? []) as unknown as Appt[];
  const old = input.move ? mine.find((a) => a.id === input.move) : undefined;
  if (input.move && !old) return no("That appointment has already changed. Refresh to see it.");
  if (!old && mine.length >= MAX_BOOKED) return no("You already have two appointments coming up. Move or cancel one first.");

  const [staff, { openings }] = await Promise.all([bookableStaff(db, managerOf(p)), openingsFor(db, c)]);
  const want = new Date(input.startsAt).getTime();
  const slot = openings.find((o) => Date.parse(o.startsAt) === want);
  const who = slot && staff.find((s) => s.id === slot.staffId);
  if (!slot || !who) return no("That time was just taken. Pick another.");
  const kind = meetingKinds(who.settings).includes(input.kind) ? input.kind : "call";
  const location = kind === "video" ? who.settings.videoLink : kind === "in_person" ? who.settings.address : null;
  const about = input.about?.trim().slice(0, 300) ?? "";

  // Moving keeps the same row, so there's never a moment with two or none.
  const { error, data: saved } = old
    ? await db.from("case_appointments").update({ starts_at: slot.startsAt, minutes: slot.minutes, staff_id: who.id, kind, location, reminded_day_at: null, reminded_soon_at: null }).eq("id", old.id).eq("status", "scheduled").select("id")
    : await db.from("case_appointments").insert({ participant_id: p.id, staff_id: who.id, title: `Talk with ${who.name}`, kind, starts_at: slot.startsAt, minutes: slot.minutes, location, booked_by: "client" }).select("id");
  if (isTaken(error)) return no("That time was just taken. Pick another.");
  if (error) throw new Error(error.message);
  if (!saved?.length) return no("That appointment has already changed. Refresh to see it.");
  // Whoever takes a first call from a new person takes the case.
  if (!managerOf(p)) await db.from("participants").update({ assigned_case_worker: who.id }).eq("id", p.id).is("assigned_case_worker", null);

  const url = await clientUrl(db, p.id);
  const sent = await deliver(
    p.email,
    appointmentEmail({ firstName: p.first_name, staffName: who.name, title: old?.title ?? `Talk with ${who.name}`, kind, startsAt: slot.startsAt, minutes: slot.minutes, location: location ?? "", message: old ? `Your appointment moved. It was ${whenLA(old.starts_at)}.` : "", url }),
    { tag: "case-appointment", replyTo: who.email }
  );
  await db.from("activities").insert({ activity_type: "appointment", description: `${old ? "Moved" : "Booked"} their own appointment: ${whenLA(slot.startsAt)}`, participant_id: p.id, metadata: { starts_at: slot.startsAt, confirmation_sent: sent } });
  await tellManager(db, { ...p, assigned_case_worker: who.id }, {
    subject: `${old ? "Moved" : "Booked"}: ${clientName(c)}, ${whenLA(slot.startsAt)}`,
    heading: old ? "An appointment moved." : "Someone booked time with you.",
    summary: `${clientName(c)} ${old ? "moved their appointment" : "booked an appointment"}.`,
    rows: [["When", whenLA(slot.startsAt)], ["Was", old ? whenLA(old.starts_at) : ""], ["How", kind === "call" ? "Phone call" : kind === "video" ? "Video call" : "In person"], ["Phone", p.phone ?? "None on file"]],
    message: about,
    tag: "booking",
  });
  return { success: true, data: `${old ? "Moved to" : "Booked for"} ${whenLA(slot.startsAt)}.${sent ? " Check your email for the details." : ""}` };
}

export async function cancelTime(db: AdminClient, c: Client, id: string): Promise<Result<string>> {
  const p = c.person;
  if (!p) return no("That appointment isn't there anymore.");
  const { data } = await upcoming(db, p.id);
  const a = ((data ?? []) as unknown as Appt[]).find((x) => x.id === id);
  const { data: changed } = a ? await db.from("case_appointments").update({ status: "cancelled" }).eq("id", a.id).eq("status", "scheduled").select("id") : { data: null };
  if (!a || !changed?.length) return no("That appointment isn't there anymore.");
  await db.from("activities").insert({ activity_type: "appointment", description: `Cancelled their appointment: ${whenLA(a.starts_at)}`, participant_id: p.id, metadata: {} });
  await tellManager(db, p, { subject: `Cancelled: ${clientName(c)}, ${whenLA(a.starts_at)}`, heading: "An appointment was cancelled.", summary: `${clientName(c)} cancelled their appointment.`, rows: [["When it was", whenLA(a.starts_at)], ["Phone", p.phone ?? "None on file"]], todo: "Check in and offer another time.", tag: "booking" });
  await deliver(p.email, appointmentCancelledEmail({ firstName: p.first_name, staffName: a.staff?.full_name ?? "your case manager", title: a.title, startsAt: a.starts_at, url: await clientUrl(db, p.id) }), { tag: "case-appointment", replyTo: a.staff?.email });
  return { success: true, data: "Cancelled." };
}

/* ------------------------------------------------------------- steps, desk */

export const toStep = (s: Record<string, unknown>): CaseStep => ({ id: s.id as string, text: s.text as string, dueOn: (s.due_on as string | null) ?? null, doneAt: (s.done_at as string | null) ?? null, doneBy: (s.done_by as CaseStep["doneBy"]) ?? null });

export async function getSteps(db: AdminClient, participantId: string): Promise<CaseStep[]> {
  const { data } = await db.from("case_steps").select("id, text, due_on, done_at, done_by").eq("participant_id", participantId).order("created_at").limit(60);
  return (data ?? []).map(toStep);
}

export async function tickStep(db: AdminClient, c: Client, id: string, done: boolean): Promise<Result> {
  if (!c.person) return no("That step isn't there anymore.");
  const { data } = await db.from("case_steps").update({ done_at: done ? new Date().toISOString() : null, done_by: done ? "client" : null }).eq("id", id).eq("participant_id", c.person.id).select("text");
  if (!data?.length) return no("That step isn't there anymore.");
  if (done) await db.from("activities").insert({ activity_type: "step_done", description: `Finished a step: ${data[0].text}`, participant_id: c.person.id, metadata: {} });
  return ok;
}

export async function loadDesk(db: AdminClient, c: Client): Promise<ClientDesk> {
  const p = c.person;
  const [intake, appts, steps, booking, other, manager] = await Promise.all([
    getIntake(db, c),
    p ? upcoming(db, p.id) : null,
    p ? getSteps(db, p.id) : [],
    openingsFor(db, c),
    unconnectedCase(db, c),
    managerOf(p) ? db.from("users").select("full_name").eq("id", managerOf(p)!).maybeSingle() : null,
  ]);
  // A sent intake stays closed on the emailed link: the email may be forwarded
  // or read by someone else at home. Their account can still open it.
  const hide = intake.status === "submitted" && c.via === "link";
  return {
    firstName: (c.via === "link" ? p?.first_name : c.member?.full_name?.trim().split(/\s+/)[0]) || "there",
    caseManager: (manager?.data?.full_name as string | null | undefined) ?? null,
    intake: { answers: hide ? {} : intake.answers, sent: intake.status === "submitted" },
    appointments: ((appts?.data ?? []) as unknown as Appt[]).map((a) => ({ id: a.id, title: a.title, kind: a.kind, startsAt: a.starts_at, minutes: a.minutes, location: a.location, status: a.status, with: a.staff?.full_name ?? "your case manager" })),
    steps,
    remindersOn: p ? p.reminders_on : null,
    booking,
    unconnected: !!other,
  };
}

/* ------------------------------------------------------------ private links */

/** Emails someone their private page. At most three a day, however it's asked for. */
export async function sendLink(
  db: AdminClient,
  p: { id: string; first_name: string; email: string; date_of_birth: string | null; program: string },
  opts: { ask: "intake" | "book"; note?: string; staff?: { id: string; name: string; email: string } }
): Promise<Result<string>> {
  if (!mayHaveLink(p)) return no("Private pages are for adults. For someone under 18, work with their parent or guardian.");
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count, error } = await db.from("activities").select("id", { count: "exact", head: true }).eq("participant_id", p.id).eq("activity_type", "client_link").gte("created_at", since);
  if (error) return no("That didn't send. Try again.");
  if ((count ?? 0) >= 3) return no("They've had three of these today. Try again tomorrow, or call them.");
  const url = await clientUrl(db, p.id, opts.staff?.id ?? null);
  const sent = await deliver(p.email, clientLinkEmail({ firstName: p.first_name, staffName: opts.staff?.name ?? null, ask: opts.ask, note: opts.note ?? "", url }), { tag: "client-link", replyTo: opts.staff?.email });
  if (!sent) return no("The email didn't go out. Check the address on the case, or that email is set up, and try again.");
  await db.from("activities").insert({ activity_type: "client_link", description: opts.ask === "intake" ? "Sent them the intake" : "Sent them a link to book a time", participant_id: p.id, metadata: {}, performed_by: opts.staff?.id ?? null });
  if (opts.ask === "intake") await db.from("participants").update({ intake_requested_at: new Date().toISOString(), intake_nudges: 0 }).eq("id", p.id);
  return { success: true, data: `Sent to ${p.email}.` };
}

/** Connects a signed-in account to the case under the same email, by proving they get that email. */
export async function askToConnect(db: AdminClient, c: Client): Promise<Result<string>> {
  const id = await unconnectedCase(db, c);
  const p = id ? await caseById(db, id) : null;
  if (!p) return no("There's nothing to connect.");
  return sendLink(db, p, { ask: "intake" });
}

/** Someone new from the website becomes a case and gets their private page by email. Never says whether we knew them. */
export async function welcomeAdult(db: AdminClient, who: { name: string; email: string; phone?: string | null; note?: string; say?: string }): Promise<boolean> {
  const email = who.email.trim().toLowerCase();
  const { data: found } = await db.from("participants").select(CASE).ilike("email", likeEmail(email)).order("created_at", { ascending: false }).limit(10);
  let p = ((found ?? []) as unknown as ClientCase[]).find(mayHaveLink);
  if (!p) {
    const parts = who.name.trim().split(/\s+/);
    const { data, error } = await db
      .from("participants")
      .insert({ first_name: parts[0], last_name: parts.slice(1).join(" "), email, phone: who.phone || null, program: "father_forward", status: "applicant", notes: who.note || null })
      .select(CASE)
      .single();
    if (error) throw new Error(error.message);
    p = data as unknown as ClientCase;
    await db.from("activities").insert({ activity_type: "participant_created", description: "Came in from the website", participant_id: p.id, metadata: {} });
  }
  // With nobody to book, the intake is the thing to do.
  const staff = await bookableStaff(db, managerOf(p));
  return (await sendLink(db, p, { ask: staff.length ? "book" : "intake", note: who.say })).success;
}

/** The person needs a human: goes on the case and to the team by email. */
export async function tellAPerson(db: AdminClient, c: Client, reason: "safety" | "asked_for_a_person", summary: string): Promise<boolean> {
  const p = c.person;
  const name = clientName(c) || clientEmail(c);
  const safety = reason === "safety";
  let onCase = false;
  if (p) {
    const day = zonedParts(new Date().toISOString(), LA).date;
    const flag = `${day}: ${safety ? "Safety" : "Wants to talk to a person"}. ${summary}`;
    const { data: now } = await db.from("participants").select("travis_escalation_flags").eq("id", p.id).maybeSingle();
    const { error } = await db.from("participants").update({ travis_escalation_flags: [...((now?.travis_escalation_flags as string[] | null) ?? []), flag].slice(-10) }).eq("id", p.id);
    onCase = !error;
  }
  const note = {
    subject: safety ? `Safety: please reach out to ${name} today` : `${name} asked to talk to a person`,
    heading: safety ? "Someone may need help today." : "Someone wants to talk to a person.",
    summary: `${name} was talking with Travis.`,
    rows: [["Name", name], ["Email", clientEmail(c)], ["Phone", p?.phone ?? c.member?.phone ?? ""]] as [string, string][],
    message: summary,
    todo: safety ? "Call them today and follow the safety steps. If anyone is in danger now, call 911." : "Call or email them back.",
    tag: "travis-person",
  };
  // Safety goes to the shared inbox as well, in case their case manager is out.
  const sends = [p && managerOf(p) ? tellManager(db, p, note) : null, !p || !managerOf(p) || safety ? alertStaff({ ...note, adminPath: p ? `/travis?case=${p.id}` : undefined, adminLabel: "Open the case", replyTo: clientEmail(c) }) : null];
  const emailed = (await Promise.all(sends)).some(Boolean);
  return onCase || emailed;
}
