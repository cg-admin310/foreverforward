// A completion certificate, as a PDF. The member who earned it can download
// it, and so can that class's instructors and the org's admins (to print them
// for a graduation night). Anyone can check it at /network/verify/<code>.

import { authorizeOrg, getViewer } from "@/lib/network/access";
import { classAccess } from "@/lib/network/class-access";
import { renderCertificate } from "@/lib/network/pdf";
import { learnerEvidence } from "@/lib/network/evidence";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(req: Request, { params }: { params: Promise<{ enrollmentId: string }> }) {
  const { enrollmentId } = await params;
  const viewer = await getViewer();
  if (!viewer) return new Response("Sign in to download your certificate.", { status: 401 });

  const db = createAdminClient();
  const { data: enrollment } = await db
    .from("net_enrollments")
    .select("id, member_id, org_id, offering_id, cohort_id, completed_item_ids")
    .eq("id", enrollmentId)
    .maybeSingle();
  if (!enrollment) return new Response("Not found.", { status: 404 });
  if (enrollment.member_id !== viewer.member.id) {
    // Someone else's: only their class's instructor, or an admin of their org.
    const teaches = enrollment.cohort_id ? !!(await classAccess(enrollment.org_id, enrollment.cohort_id)) : false;
    const admin = teaches ? null : await authorizeOrg(enrollment.org_id as string, "admin");
    if (!teaches && !admin) return new Response("Not found.", { status: 404 });
  }

  const { data: cert } = await db.from("net_certificates").select("*").eq("enrollment_id", enrollmentId).maybeSingle();
  if (!cert) {
    const mine = enrollment.member_id === viewer.member.id;
    return new Response(mine ? "Finish the course to get your certificate." : "No certificate yet: they haven't finished the course.", { status: 404 });
  }

  const { data: offering } = await db.from("net_offerings").select("course_id").eq("id", enrollment.offering_id).maybeSingle();
  const { data: course } = offering
    ? await db.from("net_courses").select("org_id, slug, stage_theme").eq("id", offering.course_id).maybeSingle()
    : { data: null };
  // What they actually did: labs finished, headset jobs confirmed, the hands-on check.
  const evidence = offering
    ? await learnerEvidence(
        db,
        enrollment.id as string,
        offering.course_id as string,
        Array.isArray(enrollment.completed_item_ids) ? (enrollment.completed_item_ids as string[]) : []
      )
    : null;
  let madeBy: string | null = null;
  if (course && course.org_id !== enrollment.org_id) {
    const { data: owner } = await db.from("net_orgs").select("name").eq("id", course.org_id).maybeSingle();
    madeBy = (owner?.name as string | undefined) ?? null;
  }

  const pdf = await renderCertificate({
    memberName: cert.member_name as string,
    courseTitle: cert.course_title as string,
    orgName: cert.org_name as string,
    madeBy,
    issuedAt: cert.issued_at as string,
    code: cert.code as string,
    verifyUrl: new URL(`/network/verify/${cert.code}`, req.url).toString(),
    // NUMERIC comes back as a number or a string depending on the driver.
    contactHours: cert.contact_hours == null ? null : Number(cert.contact_hours) || null,
    alignmentNote: (cert.alignment_note as string | null | undefined) ?? null,
    stageTheme: (course?.stage_theme as string | null | undefined) ?? null,
    labs: evidence ? { finished: evidence.labsFinished, total: evidence.labsTotal } : null,
    headsetJobs: evidence?.headsetJobs ?? 0,
    handsOnPassed: !!evidence?.handsOn?.allPassed,
    handsOnBy: evidence?.handsOn?.confirmedBy ?? null,
  });
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${(course?.slug as string | undefined) ?? "course"}-certificate.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
