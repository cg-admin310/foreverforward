// Emails that go out on their own: appointment reminders the day before and
// about an hour before, reminders a case manager set, a nudge for an
// unfinished intake (twice at most), next steps coming due, and each case
// manager's day on weekday mornings. Called every half hour by the schedule in
// vercel.json, with `Authorization: Bearer <CRON_SECRET>`.
//
// GET /api/travis/reminders         send
// GET /api/travis/reminders?dry=1   count what would go out, send nothing
//
// Each one is claimed in the database before it's sent, so two runs at once
// can't send it twice, and let go again if the send fails.

import { deliver } from "@/lib/email/notify";
import { emailUrl } from "@/lib/site";
import { createAdminClient, type AdminClient } from "@/lib/supabase/admin";
import type { StaffUser } from "@/lib/auth";
import { zonedParts } from "@/lib/network/cohorts";
import { getCaseload, getStaffDay, OPEN_STATUSES } from "@/lib/travis/cases";
import { mayHaveLink } from "@/lib/travis/client";
import { appointmentReminderEmail, caseEmail, clientLinkEmail, morningEmail, stepsDueEmail } from "@/lib/travis/emails";
import { LA } from "@/lib/travis/labels";
import { clientUrl } from "@/lib/travis/links";
import type { AppointmentPayload } from "@/lib/travis/types";

export const maxDuration = 300;

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const PER_RUN = 100;

type Person = { id: string; first_name: string; last_name: string; email: string; status: string; program: string; date_of_birth: string | null; reminders_on: boolean };
const PERSON = "id, first_name, last_name, email, status, program, date_of_birth, reminders_on";
const at = (ms: number) => new Date(ms).toISOString();
const wants = (p: Person | null): p is Person => !!p && p.reminders_on && OPEN_STATUSES.includes(p.status);
const page = async (db: AdminClient, p: Person) => (mayHaveLink(p) ? clientUrl(db, p.id) : undefined);

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Not allowed.", { status: 401 });
  const dry = new URL(req.url).searchParams.get("dry") === "1";
  const db = createAdminClient();
  const now = Date.now();
  const { date: today, time } = zonedParts(at(now), LA);
  const hour = Number(time.slice(0, 2));
  // Nobody needs a nudge in the middle of the night.
  const daytime = hour >= 8 && hour < 20;

  const jobs: Record<string, () => Promise<number>> = {
    soon: () => appointments(db, now, true, dry),
    set_by_staff: () => custom(db, now, dry),
    ...(daytime ? { day_before: () => appointments(db, now, false, dry), intake: () => intakes(db, now, dry), steps: () => steps(db, today, now, dry) } : {}),
    ...(hour >= 7 && hour < 11 && ![0, 6].includes(new Date(`${today}T12:00:00Z`).getUTCDay()) ? { mornings: () => mornings(db, today, dry) } : {}),
  };
  const sent: Record<string, number | string> = {};
  let failed = false;
  for (const [name, run] of Object.entries(jobs)) {
    // One kind failing doesn't hold up the rest.
    try {
      sent[name] = await run();
    } catch (err) {
      console.error(`Reminders (${name}) failed:`, err);
      sent[name] = "failed";
      failed = true;
    }
  }
  return Response.json(dry ? { would_send: sent } : { sent }, { status: failed ? 500 : 200 });
}

async function appointments(db: AdminClient, now: number, soon: boolean, dry: boolean): Promise<number> {
  const stamp = soon ? "reminded_soon_at" : "reminded_day_at";
  const { data, error } = await db
    .from("case_appointments")
    .select(`id, title, kind, starts_at, minutes, location, staff:users(full_name, email), person:participants(${PERSON})`)
    .eq("status", "scheduled")
    .is(stamp, null)
    .gt("starts_at", at(now + (soon ? HOUR / 6 : 3 * HOUR)))
    .lte("starts_at", at(now + (soon ? 1.5 * HOUR : 25 * HOUR)))
    // They just got the confirmation.
    .lt("created_at", at(now - 3 * HOUR))
    .order("starts_at")
    .limit(PER_RUN);
  if (error) throw new Error(error.message);
  let n = 0;
  for (const a of data ?? []) {
    const p = a.person as unknown as Person | null;
    const staff = a.staff as unknown as { full_name: string | null; email: string } | null;
    if (!wants(p)) continue;
    if (dry) {
      n++;
      continue;
    }
    const { data: mine } = await db.from("case_appointments").update({ [stamp]: at(now) }).eq("id", a.id).eq("status", "scheduled").eq("starts_at", a.starts_at).is(stamp, null).select("id");
    if (!mine?.length) continue;
    const ok = await deliver(
      p.email,
      appointmentReminderEmail({ firstName: p.first_name, staffName: staff?.full_name?.trim() || "your case manager", title: a.title as string, kind: a.kind as AppointmentPayload["kind"], startsAt: a.starts_at as string, minutes: a.minutes as number, location: (a.location as string | null) ?? "", soon, url: await page(db, p) }),
      { tag: "case-reminder", replyTo: staff?.email }
    );
    if (ok) n++;
    else await db.from("case_appointments").update({ [stamp]: null }).eq("id", a.id);
  }
  return n;
}

async function custom(db: AdminClient, now: number, dry: boolean): Promise<number> {
  const { data, error } = await db
    .from("client_reminders")
    .select(`id, subject, body, send_at, staff:users(full_name, email), person:participants(${PERSON})`)
    .eq("status", "scheduled")
    .lte("send_at", at(now))
    .order("send_at")
    .limit(PER_RUN);
  if (error) throw new Error(error.message);
  let n = 0;
  for (const r of data ?? []) {
    const p = r.person as unknown as Person | null;
    const staff = r.staff as unknown as { full_name: string | null; email: string } | null;
    const late = Date.parse(r.send_at as string) < now - DAY;
    const go = wants(p) && !late;
    if (dry) {
      if (go) n++;
      continue;
    }
    const { data: mine } = await db.from("client_reminders").update({ status: go ? "sending" : late ? "failed" : "cancelled" }).eq("id", r.id).eq("status", "scheduled").select("id");
    if (!mine?.length || !go) continue;
    const ok = await deliver(p.email, caseEmail({ subject: r.subject as string, body: r.body as string }), { tag: "case-reminder", replyTo: staff?.email });
    // Tried again on the next run, for up to a day.
    await db.from("client_reminders").update({ status: ok ? "sent" : "scheduled" }).eq("id", r.id);
    if (ok) n++;
  }
  return n;
}

/** Three days after asking, then seven. After that it's the case manager's call. */
async function intakes(db: AdminClient, now: number, dry: boolean): Promise<number> {
  const { data, error } = await db
    .from("participants")
    .select(`${PERSON}, intake_requested_at, intake_nudges`)
    .in("status", OPEN_STATUSES)
    .eq("reminders_on", true)
    .lt("intake_nudges", 2)
    .lte("intake_requested_at", at(now - 3 * DAY))
    .gte("intake_requested_at", at(now - 14 * DAY))
    .limit(PER_RUN);
  if (error) throw new Error(error.message);
  const people = ((data ?? []) as unknown as (Person & { intake_requested_at: string; intake_nudges: number })[]).filter((p) => mayHaveLink(p) && (p.intake_nudges === 0 || Date.parse(p.intake_requested_at) <= now - 7 * DAY));
  if (!people.length) return 0;
  const { data: done, error: e2 } = await db.from("path_forward_intakes").select("participant_id").eq("status", "submitted").in("participant_id", people.map((p) => p.id));
  if (e2) throw new Error(e2.message);
  const sentIn = new Set((done ?? []).map((d) => d.participant_id as string));
  let n = 0;
  for (const p of people.filter((x) => !sentIn.has(x.id))) {
    if (dry) {
      n++;
      continue;
    }
    const { data: mine } = await db.from("participants").update({ intake_nudges: p.intake_nudges + 1 }).eq("id", p.id).eq("intake_nudges", p.intake_nudges).select("id");
    if (!mine?.length) continue;
    const ok = await deliver(p.email, clientLinkEmail({ firstName: p.first_name, staffName: null, ask: "intake", note: "", url: await clientUrl(db, p.id), nudge: true }), { tag: "intake-nudge" });
    if (ok) n++;
    else await db.from("participants").update({ intake_nudges: p.intake_nudges }).eq("id", p.id);
  }
  return n;
}

async function steps(db: AdminClient, today: string, now: number, dry: boolean): Promise<number> {
  const tomorrow = at(Date.parse(`${today}T12:00:00Z`) + DAY).slice(0, 10);
  const { data, error } = await db
    .from("case_steps")
    .select(`id, text, due_on, person:participants(${PERSON})`)
    .is("done_at", null)
    .is("reminded_at", null)
    .gte("due_on", today)
    .lte("due_on", tomorrow)
    .limit(PER_RUN * 3);
  if (error) throw new Error(error.message);
  const byPerson = new Map<string, { p: Person; steps: { id: string; text: string; when: string }[] }>();
  for (const s of data ?? []) {
    const p = s.person as unknown as Person | null;
    // Steps show on the private page, which is for adults.
    if (!wants(p) || !mayHaveLink(p)) continue;
    const one = byPerson.get(p.id) ?? { p, steps: [] };
    one.steps.push({ id: s.id as string, text: s.text as string, when: s.due_on === today ? "today" : "tomorrow" });
    byPerson.set(p.id, one);
  }
  let n = 0;
  for (const { p, steps: due } of byPerson.values()) {
    if (dry) {
      n++;
      continue;
    }
    const { data: mine } = await db.from("case_steps").update({ reminded_at: at(now) }).in("id", due.map((d) => d.id)).is("reminded_at", null).select("id");
    const got = due.filter((d) => mine?.some((m) => m.id === d.id));
    if (!got.length) continue;
    const ok = await deliver(p.email, stepsDueEmail({ firstName: p.first_name, steps: got, url: await clientUrl(db, p.id) }), { tag: "steps-due" });
    if (ok) n++;
    else await db.from("case_steps").update({ reminded_at: null }).in("id", got.map((d) => d.id));
  }
  return n;
}

async function mornings(db: AdminClient, today: string, dry: boolean): Promise<number> {
  const { data, error } = await db
    .from("staff_booking")
    .select("staff_id, morning_sent_on, staff:users!inner(id, email, full_name, role, is_active)")
    .eq("morning_note", true)
    .or(`morning_sent_on.is.null,morning_sent_on.lt.${today}`)
    .limit(PER_RUN);
  if (error) throw new Error(error.message);
  let n = 0;
  for (const b of data ?? []) {
    const s = b.staff as unknown as StaffUser & { is_active: boolean | null };
    if (s.is_active === false || !["super_admin", "case_worker"].includes(s.role)) continue;
    const [day, cases] = await Promise.all([getStaffDay(db, s), getCaseload(db, s)]);
    const pick = (level: "urgent" | "soon") => cases.filter((c) => c.attention[0]?.level === level).map((c) => ({ name: c.name, why: c.attention[0].text }));
    const [urgent, soon] = [pick("urgent"), pick("soon")];
    // An empty day doesn't need an email.
    if (!day.today.length && !day.newIntakes.length && !urgent.length && !soon.length) continue;
    if (dry) {
      n++;
      continue;
    }
    const { data: mine } = await db.from("staff_booking").update({ morning_sent_on: today }).eq("staff_id", b.staff_id).or(`morning_sent_on.is.null,morning_sent_on.lt.${today}`).select("staff_id");
    if (!mine?.length) continue;
    const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { timeZone: LA, hour: "numeric", minute: "2-digit" });
    const ok = await deliver(
      s.email,
      morningEmail({ firstName: s.full_name?.trim().split(/\s+/)[0] || "there", today: day.today.map((a) => ({ when: clock(a.startsAt), name: a.name, title: a.title })), urgent, soon, intakes: day.newIntakes.map((i) => i.name), url: emailUrl("/travis") }),
      { tag: "case-morning" }
    );
    if (ok) n++;
    else await db.from("staff_booking").update({ morning_sent_on: b.morning_sent_on }).eq("staff_id", b.staff_id);
  }
  return n;
}
