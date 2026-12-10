// One learner's progress record, as a one-page PDF: chapters, hours,
// attendance, tests by objective, labs, missions, the hands-on check, headset
// jobs and the certificate.
//
// Who can download: the learner (their own), the people who run their class
// (its instructor, the offering's instructor), and admins of their org
// (Forever Forward staff are admins everywhere). Anyone else gets "Not
// found". A learner under 18 is named by first name and last initial.
// Reflections and journals are never in it.

import { authorizeOrg, getViewer } from "@/lib/network/access";
import { classAccess } from "@/lib/network/class-access";
import { slugify } from "@/lib/network/constants";
import { renderLearnerRecord } from "@/lib/network/pdf-progress";
import { loadProgress } from "@/lib/network/progress";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(req: Request, { params }: { params: Promise<{ enrollmentId: string }> }) {
  const { enrollmentId } = await params;
  const viewer = await getViewer();
  if (!viewer) return new Response("Sign in to download this record.", { status: 401 });
  if (!UUID_RE.test(enrollmentId)) return new Response("Not found.", { status: 404 });

  const db = createAdminClient();
  const { data: enrollment } = await db
    .from("net_enrollments")
    .select("id, member_id, org_id, offering_id, cohort_id")
    .eq("id", enrollmentId)
    .maybeSingle();
  if (!enrollment) return new Response("Not found.", { status: 404 });
  const orgId = enrollment.org_id as string;

  let org: { id: string; name: string; slug: string; serves_minors?: boolean | null } | null = null;
  if (enrollment.member_id === viewer.member.id) {
    org = (await authorizeOrg(orgId, "member"))?.org ?? null;
  } else {
    // Someone else's: only the people who run their class, or an admin of their org.
    const teaches = enrollment.cohort_id ? await classAccess(orgId, enrollment.cohort_id) : null;
    org = teaches?.access.org ?? (await authorizeOrg(orgId, "admin"))?.org ?? null;
  }
  if (!org) return new Response("Not found.", { status: 404 });

  const { data: offering } = await db
    .from("net_offerings")
    .select("course_id")
    .eq("id", enrollment.offering_id as string)
    .eq("org_id", orgId)
    .maybeSingle();
  if (!offering) return new Response("Not found.", { status: 404 });

  try {
    const bundle = await loadProgress(db, { org, courseId: offering.course_id as string, enrollmentIds: [enrollmentId] });
    const record = bundle?.records.find((r) => r.enrollmentId === enrollmentId);
    if (!bundle || !record) return new Response("Not found.", { status: 404 });
    const pdf = await renderLearnerRecord({
      orgName: bundle.orgName,
      courseTitle: bundle.course.title,
      className: bundle.className,
      generatedAt: bundle.generatedAt,
      hasPretest: bundle.hasPretest,
      hasPosttest: bundle.hasPosttest,
      hasFinal: bundle.hasFinal,
      verifyBase: new URL("/network/verify/", req.url).toString(),
      record,
    });
    const name = slugify(record.name) || "learner";
    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="progress-${name}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new Response("Could not build the record. Try again in a minute.", { status: 500 });
  }
}
