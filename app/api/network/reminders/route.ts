// Weekly "pick up where you left off" emails for adult learners who asked for
// them (members.learning_reminders) and haven't been back in a week. Call it
// once a week from a scheduler with `Authorization: Bearer <CRON_SECRET>`.
// Never emails anyone under 18: their instructor can nudge them instead.
//
// GET /api/network/reminders            send (at most 200 per run)
// GET /api/network/reminders?dry=1      list who would get one, send nothing

import { createAdminClient } from "@/lib/supabase/admin";
import { ageOn } from "@/lib/network/safety";
import { orgPath } from "@/lib/network/constants";
import { sendEmail } from "@/lib/resend";
import { renderEmail } from "@/lib/email/layout";
import { emailUrl } from "@/lib/site";
import { unsubscribeHeaders, unsubscribeUrl } from "@/lib/email/notify";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_PER_RUN = 200;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Not allowed.", { status: 401 });
  }
  const dry = new URL(req.url).searchParams.get("dry") === "1";
  const db = createAdminClient();
  const cutoff = new Date(Date.now() - WEEK_MS).toISOString();

  const { data: rows, error } = await db
    .from("net_enrollments")
    .select(
      "id, org_id, percent, last_activity_at, last_reminded_at, members!inner(id, email, full_name, date_of_birth, learning_reminders), net_offerings!inner(course_id, net_courses!inner(title)), net_orgs!inner(slug, name, status)"
    )
    .eq("status", "in_progress")
    .eq("access", "active")
    .eq("members.learning_reminders", true)
    .lt("last_activity_at", cutoff)
    .or(`last_reminded_at.is.null,last_reminded_at.lt.${cutoff}`)
    .limit(MAX_PER_RUN * 2);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const sent: string[] = [];
  const skipped: { enrollment: string; why: string }[] = [];

  for (const row of rows ?? []) {
    if (sent.length >= MAX_PER_RUN) break;
    const member = row.members as unknown as { email: string | null; full_name: string | null; date_of_birth: string | null };
    const org = row.net_orgs as unknown as { slug: string; name: string; status: string };
    const course = (row.net_offerings as unknown as { net_courses: { title: string } }).net_courses;
    const age = member.date_of_birth ? ageOn(member.date_of_birth) : null;
    if (age === null || age < 18) {
      skipped.push({ enrollment: row.id as string, why: "not known to be 18 or older" });
      continue;
    }
    if (!member.email || org.status !== "active") {
      skipped.push({ enrollment: row.id as string, why: "no email or organization paused" });
      continue;
    }
    if (dry) {
      sent.push(row.id as string);
      continue;
    }
    const first = (member.full_name ?? "").split(/\s+/)[0] || "there";
    const link = emailUrl(orgPath(org.slug, `learn/${row.id}`));
    const percent = Math.max(0, Math.min(100, Math.round(Number(row.percent ?? 0))));
    const email = renderEmail({
      subject: `Pick up ${course.title} where you left off`,
      preview: `You're ${percent}% of the way there. Your next step is waiting.`,
      eyebrow: org.name,
      heading: `Ready for the next step, ${first}?`,
      blocks: [
        {
          kind: "p",
          text: `You're **${percent}%** of the way through **${course.title}** with ${org.name}. Your next step is right where you left it.`,
        },
        { kind: "callout", text: "Even 15 minutes counts. Small steps, taken often, are how people finish." },
      ],
      button: { label: "Pick up where you left off", href: link },
      after: [{ kind: "p", text: "Stuck on something? Ask in your class discussion, or reply to this email." }],
      reason: "You're getting this because you turned on weekly reminders in your Learning Network profile.",
      unsubscribeUrl: unsubscribeUrl(member.email, "reminders"),
    });
    const result = await sendEmail({
      to: member.email,
      subject: email.subject,
      html: email.html,
      text: email.text,
      headers: unsubscribeHeaders(member.email, "reminders"),
      tags: [{ name: "kind", value: "course-reminder" }],
    });
    if (result.success) {
      sent.push(row.id as string);
      await db.from("net_enrollments").update({ last_reminded_at: new Date().toISOString() }).eq("id", row.id);
    } else {
      skipped.push({ enrollment: row.id as string, why: "email didn't send" });
    }
  }

  return Response.json({ dry, sent: sent.length, skipped: skipped.length, details: dry ? { sent, skipped } : undefined });
}
