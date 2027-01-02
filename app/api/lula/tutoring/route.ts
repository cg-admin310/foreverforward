// Runs every hour from vercel.json, with `Authorization: Bearer <CRON_SECRET>`:
//  - adds up last month's hours for each tutor, once, and emails them
//  - reminds the family and the tutor the day before a session
//  - asks a tutor about a clock left running, or a session never started
// Each email is claimed in the database first, so two runs can't both send it.
//  - lets go of messages between friends after 30 days
//  - lets go of the messages kept with a report, 90 days after staff marked it done
// ?dry=1 counts and sends nothing.

import * as mail from "@/lib/email/lula-tutoring";
import { deliver } from "@/lib/email/notify";
import type { RenderedEmail } from "@/lib/email/layout";
import { emailOf, parentOf, SESSION_COLS, toSession } from "@/lib/lula/tutoring";
import { LA, whenText } from "@/lib/lula/tutoring-shared";
import { zonedParts } from "@/lib/network/cohorts";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 300;
const HOUR = 3_600_000;
/** How long a finished report keeps its copy of the messages. */
const REPORT_WORDS_DAYS = 90;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Not allowed.", { status: 401 });
  const dry = new URL(req.url).searchParams.get("dry") === "1";
  const db = createAdminClient();
  const now = Date.now();
  const iso = (ms: number) => new Date(ms).toISOString();
  const [y, m] = zonedParts(iso(now), LA).date.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 10);
  const out = { closed: 0, months: 0, soon: 0, stuck: 0, failed: 0 };
  const send = async (to: string, email: RenderedEmail) => {
    const sent = await deliver(to, email, { tag: "lula-tutoring" });
    if (!sent) out.failed++;
    return sent;
  };

  if (!dry) {
    const { data, error } = await db.rpc("lula_close_month", { p_month: last });
    if (error) console.error("Closing the month failed:", error.message);
    out.closed = (data as number | null) ?? 0;
    const swept = await db.rpc("lula_messages_sweep");
    if (swept.error) console.error("Clearing old messages failed:", swept.error.message);
    // The report stays: who, when and why. Only its copy of what was typed goes.
    const let_go = await db.from("lula_reports").update({ words: [] }).lt("handled_at", iso(now - REPORT_WORDS_DAYS * 24 * HOUR)).neq("words", "[]");
    if (let_go.error) console.error("Clearing old report messages failed:", let_go.error.message);
  }
  const { data: months } = await db.from("lula_pay").select("id, tutor_id, month, minutes, cents").is("emailed_at", null).is("settled_at", null).limit(100);
  for (const p of months ?? []) {
    out.months++;
    if (dry || !p.tutor_id) continue;
    const { data: mine } = await db.from("lula_pay").update({ emailed_at: iso(now) }).eq("id", p.id).is("emailed_at", null).select("id").maybeSingle();
    const to = mine && (await emailOf(db, p.tutor_id));
    if (to && !(await send(to.email, mail.monthReady({ name: to.name, month: p.month, minutes: p.minutes, cents: p.cents })))) await db.from("lula_pay").update({ emailed_at: null }).eq("id", p.id);
  }

  const { data: soon } = await db.from("lula_sessions").select(`${SESSION_COLS}, tutor:lula_tutors!inner(display_name, meet_place)`).eq("status", "planned").is("reminded_at", null).gt("starts_at", iso(now + HOUR / 2)).lte("starts_at", iso(now + 24 * HOUR)).limit(200);
  for (const row of soon ?? []) {
    out.soon++;
    if (dry) continue;
    const { data: mine } = await db.from("lula_sessions").update({ reminded_at: iso(now) }).eq("id", row.id).eq("status", "planned").is("reminded_at", null).select("id").maybeSingle();
    if (!mine) continue;
    const s = toSession(row);
    const t = (row as unknown as { tutor: { display_name: string; meet_place: string } }).tutor;
    const when = whenText(s.startsAt);
    const where = (page: string) => (s.place === "video" ? `It's on video. The link is on your ${page}.` : `It's in person, at ${t.meet_place}.`);
    for (const k of s.kids) {
      const p = await parentOf(db, k.id);
      if (p) await send(p.email, mail.sessionSoon({ name: p.name, who: `${t.display_name}, for ${p.kid}`, when, where: where("family page"), toTutor: false }));
    }
    const me = await emailOf(db, s.tutorId);
    if (me) await send(me.email, mail.sessionSoon({ name: me.name, who: s.kids.map((k) => k.name).join(", "), when, where: where("studio"), toTutor: true }));
  }

  const { data: open } = await db.from("lula_sessions").select(SESSION_COLS).in("status", ["planned", "live"]).is("nudged_at", null).lt("starts_at", iso(now - 2 * HOUR)).gt("starts_at", iso(now - 14 * 24 * HOUR)).limit(200);
  for (const s of (open ?? []).map(toSession)) {
    if (Date.parse(s.beganAt ?? s.startsAt) + (s.planned + 60) * 60_000 > now) continue;
    out.stuck++;
    if (dry) continue;
    const { data: mine } = await db.from("lula_sessions").update({ nudged_at: iso(now) }).eq("id", s.id).in("status", ["planned", "live"]).is("nudged_at", null).select("id").maybeSingle();
    const to = mine && (await emailOf(db, s.tutorId));
    if (to) await send(to.email, mail.sessionStuck({ name: to.name, kids: s.kids.map((k) => k.name).join(", "), when: whenText(s.beganAt ?? s.startsAt), live: s.status === "live" }));
  }
  return Response.json(out);
}
