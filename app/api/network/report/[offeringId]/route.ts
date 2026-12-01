// The roster for one offering as a CSV that opens cleanly in Excel: one row
// per enrollment with class, progress, attendance, time on task, tests and
// certificate.
//
// Query:
//   ?class=<cohort id>          only that class
//   ?from=YYYY-MM-DD&to=...     only learners active in that period (enrolled
//                               by `to`, not finished before `from`), with
//                               attended hours and time on task counted
//                               inside the period only
//
// Who can download: admins of the offering's org and Forever Forward staff
// (any class, or the whole course), the offering's instructor (any class of
// it), and a class's instructor (their own class only, with ?class=).

import { authorizeOrg, getViewer } from "@/lib/network/access";
import { slugify } from "@/lib/network/constants";
import { csvDocument, fetchAll, fetchIn, isoDay, testPercent } from "@/lib/network/reporting";
import { createAdminClient } from "@/lib/supabase/admin";

interface EnrollmentRow {
  id: string;
  member_id: string;
  access: "active" | "awaiting_payment";
  status: "in_progress" | "completed";
  percent: number;
  created_at: string;
  completed_at: string | null;
  last_activity_at: string | null;
  cohort_id: string | null;
}

interface AttemptRow {
  enrollment_id: string;
  kind: "pretest" | "posttest" | "final";
  score: number;
  total: number;
  passed: boolean;
  seconds: number | null;
  created_at: string;
}

const HEADER = [
  "Name",
  "Email",
  "Class",
  "Enrolled",
  "Status",
  "Progress (%)",
  "Completed on",
  "Attended hours",
  "Time on task (minutes)",
  "Pre-test",
  "Post-test",
  "Gain (percentage points)",
  "Final exam (best)",
  "Final exam passed",
  "Final attempts",
  "Certificate code",
  "Last activity",
];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

const scoreText = (a: AttemptRow | undefined) => (a ? `${a.score} of ${a.total}` : "");

function realDay(value: string | null): string | null {
  if (!value || !DAY_RE.test(value)) return null;
  const t = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(t.getTime()) || t.toISOString().slice(0, 10) !== value ? null : value;
}

export async function GET(req: Request, { params }: { params: Promise<{ offeringId: string }> }) {
  const { offeringId } = await params;
  const url = new URL(req.url);
  const viewer = await getViewer();
  if (!viewer) return new Response("Sign in to download this report.", { status: 401 });
  if (!UUID_RE.test(offeringId)) return new Response("Not found.", { status: 404 });

  const classParam = url.searchParams.get("class");
  if (classParam && !UUID_RE.test(classParam)) return new Response("Not found.", { status: 404 });
  const fromParam = url.searchParams.get("from");
  const toParam = url.searchParams.get("to");
  const from = realDay(fromParam);
  const to = realDay(toParam);
  if ((fromParam && !from) || (toParam && !to)) {
    return new Response("Use dates like 2026-12-01 for from and to.", { status: 400 });
  }
  if (from && to && to < from) return new Response("The end date has to be on or after the start date.", { status: 400 });

  const db = createAdminClient();
  const { data: offering } = await db
    .from("net_offerings")
    .select("id, org_id, course_id, instructor_id")
    .eq("id", offeringId)
    .maybeSingle();
  if (!offering) return new Response("Not found.", { status: 404 });

  const access = await authorizeOrg(offering.org_id as string, "teacher");
  if (!access) return new Response("Only an admin or instructor of this organization can download its reports.", { status: 403 });
  const me = access.viewer.member.id;
  const leads = access.isAdmin || offering.instructor_id === me;

  let cohort: { id: string; name: string; instructor_id: string | null } | null = null;
  if (classParam) {
    const { data } = await db
      .from("net_cohorts")
      .select("id, name, instructor_id")
      .eq("id", classParam)
      .eq("offering_id", offeringId)
      .eq("org_id", offering.org_id)
      .maybeSingle();
    if (!data) return new Response("Not found.", { status: 404 });
    cohort = data as { id: string; name: string; instructor_id: string | null };
    if (!leads && cohort.instructor_id !== me) {
      return new Response("You can download the report for your own class only.", { status: 403 });
    }
  } else if (!leads) {
    return new Response("Only an admin can download the whole course. Download your own class from its page.", { status: 403 });
  }

  // Period bounds as instants: from the start of `from` to the end of `to` (UTC, like the dates in the file).
  const fromIso = from ? `${from}T00:00:00.000Z` : null;
  const toEndIso = to ? new Date(Date.parse(`${to}T00:00:00Z`) + 86_400_000).toISOString() : null;
  const inPeriod = (iso: string | null | undefined) => {
    if (!fromIso && !toEndIso) return true;
    if (!iso) return false;
    return (!fromIso || iso >= fromIso) && (!toEndIso || iso < toEndIso);
  };

  try {
    const [{ data: course }, { data: cohorts }] = await Promise.all([
      db.from("net_courses").select("slug").eq("id", offering.course_id).maybeSingle(),
      db.from("net_cohorts").select("id, name").eq("offering_id", offeringId),
    ]);
    const className = new Map(((cohorts ?? []) as { id: string; name: string }[]).map((c) => [c.id, c.name]));

    const enrollments = await fetchAll<EnrollmentRow>((rangeFrom, rangeTo) => {
      let q = db
        .from("net_enrollments")
        .select("id, member_id, access, status, percent, created_at, completed_at, last_activity_at, cohort_id")
        .eq("offering_id", offeringId)
        .eq("org_id", offering.org_id);
      if (cohort) q = q.eq("cohort_id", cohort.id);
      if (toEndIso) q = q.lt("created_at", toEndIso);
      if (fromIso) q = q.or(`completed_at.is.null,completed_at.gte.${fromIso}`);
      return q.order("created_at").order("id").range(rangeFrom, rangeTo);
    });
    const ids = enrollments.map((e) => e.id);

    const [members, attempts, certificates, completions, marks] = await Promise.all([
      fetchIn<{ id: string; full_name: string | null; email: string | null }>(
        enrollments.map((e) => e.member_id),
        (chunk, f, t) => db.from("members").select("id, full_name, email").in("id", chunk).order("id").range(f, t)
      ),
      fetchIn<AttemptRow>(ids, (chunk, f, t) =>
        db
          .from("net_attempts")
          .select("enrollment_id, kind, score, total, passed, seconds, created_at")
          .in("enrollment_id", chunk)
          .in("kind", ["pretest", "posttest", "final"])
          .order("created_at")
          .order("id")
          .range(f, t)
      ),
      fetchIn<{ enrollment_id: string; code: string }>(ids, (chunk, f, t) =>
        db.from("net_certificates").select("enrollment_id, code").in("enrollment_id", chunk).order("id").range(f, t)
      ),
      fetchIn<{ enrollment_id: string; seconds: number | null; completed_at: string | null }>(ids, (chunk, f, t) =>
        db
          .from("net_item_completions")
          .select("enrollment_id, seconds, completed_at")
          .in("enrollment_id", chunk)
          .order("id")
          .range(f, t)
      ),
      fetchIn<{ event_id: string; enrollment_id: string; status: string; minutes: number | null }>(ids, (chunk, f, t) =>
        db
          .from("net_attendance")
          .select("event_id, enrollment_id, status, minutes")
          .in("enrollment_id", chunk)
          .order("id")
          .range(f, t)
      ),
    ]);
    const sessions = await fetchIn<{ id: string; starts_at: string; contact_minutes: number | null }>(
      marks.map((m) => m.event_id),
      (chunk, f, t) => db.from("net_events").select("id, starts_at, contact_minutes").in("id", chunk).order("id").range(f, t)
    );
    const sessionById = new Map(sessions.map((s) => [s.id, s]));

    const memberById = new Map(members.map((m) => [m.id, m]));
    const certByEnrollment = new Map(certificates.map((c) => [c.enrollment_id, c.code]));

    const attended = new Map<string, number>();
    for (const m of marks) {
      if (m.status !== "present" && m.status !== "late") continue;
      const s = sessionById.get(m.event_id);
      if (!s || !inPeriod(s.starts_at)) continue;
      attended.set(m.enrollment_id, (attended.get(m.enrollment_id) ?? 0) + (m.minutes ?? s.contact_minutes ?? 0));
    }
    const seconds = new Map<string, number>();
    for (const c of completions) {
      if (!c.seconds || !inPeriod(c.completed_at)) continue;
      seconds.set(c.enrollment_id, (seconds.get(c.enrollment_id) ?? 0) + c.seconds);
    }

    // Attempts arrive oldest first: the first pre-test, the latest post-test, the best final.
    const firstPre = new Map<string, AttemptRow>();
    const lastPost = new Map<string, AttemptRow>();
    const bestFinal = new Map<string, AttemptRow>();
    const passedFinal = new Set<string>();
    const finalCount = new Map<string, number>();
    for (const a of attempts) {
      if (a.seconds && inPeriod(a.created_at)) seconds.set(a.enrollment_id, (seconds.get(a.enrollment_id) ?? 0) + a.seconds);
      if (a.kind === "pretest") {
        if (!firstPre.has(a.enrollment_id)) firstPre.set(a.enrollment_id, a);
      } else if (a.kind === "posttest") {
        lastPost.set(a.enrollment_id, a);
      } else {
        const best = bestFinal.get(a.enrollment_id);
        if (!best || (testPercent(a) ?? 0) >= (testPercent(best) ?? 0)) bestFinal.set(a.enrollment_id, a);
        if (a.passed) passedFinal.add(a.enrollment_id);
        finalCount.set(a.enrollment_id, (finalCount.get(a.enrollment_id) ?? 0) + 1);
      }
    }

    const rows = enrollments.map((e) => {
      const m = memberById.get(e.member_id);
      const final = bestFinal.get(e.id);
      const pre = firstPre.get(e.id);
      const post = lastPost.get(e.id);
      const prePct = pre ? testPercent(pre) : null;
      const postPct = post ? testPercent(post) : null;
      return [
        m?.full_name ?? "",
        m?.email ?? "",
        e.cohort_id ? className.get(e.cohort_id) ?? "" : "Self-paced",
        isoDay(e.created_at),
        e.status === "completed" ? "Completed" : e.access === "awaiting_payment" ? "Waiting for payment" : "In progress",
        e.percent,
        isoDay(e.completed_at),
        Math.round(((attended.get(e.id) ?? 0) / 60) * 10) / 10,
        Math.round((seconds.get(e.id) ?? 0) / 60),
        scoreText(pre),
        scoreText(post),
        prePct !== null && postPct !== null ? Math.round(postPct - prePct) : "",
        scoreText(final),
        final ? (passedFinal.has(e.id) ? "yes" : "no") : "",
        finalCount.get(e.id) ?? 0,
        certByEnrollment.get(e.id) ?? "",
        isoDay(e.last_activity_at),
      ];
    });

    const parts = [
      (course?.slug as string | undefined) ?? "course",
      access.org.slug,
      cohort ? slugify(cohort.name) || "class" : null,
      from ? `from-${from}` : null,
      to ? `to-${to}` : null,
      "roster",
    ].filter(Boolean);
    const filename = `${parts.join("-")}.csv`;
    return new Response(csvDocument(HEADER, rows), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new Response("Could not build the report. Try again in a minute.", { status: 500 });
  }
}
