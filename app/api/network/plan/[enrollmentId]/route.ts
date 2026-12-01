// The member's plan (My Path Forward Plan, My Future File): every reflection
// and mission from their journal, then a portfolio page of the missions they
// finished, as a PDF. Only the member can download it.

import { getJournal } from "@/lib/actions/network/learning";
import { getViewer } from "@/lib/network/access";
import { renderPlan } from "@/lib/network/pdf";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(_req: Request, { params }: { params: Promise<{ enrollmentId: string }> }) {
  const { enrollmentId } = await params;
  const viewer = await getViewer();
  if (!viewer) return new Response("Sign in to download your plan.", { status: 401 });

  const db = createAdminClient();
  const { data: enrollment } = await db.from("net_enrollments").select("member_id, org_id, offering_id").eq("id", enrollmentId).maybeSingle();
  if (!enrollment || enrollment.member_id !== viewer.member.id) return new Response("Not found.", { status: 404 });

  // getJournal checks access again and only ever returns the viewer's own journal.
  const res = await getJournal(enrollment.org_id as string, enrollmentId);
  if (!res.success || !res.data) return new Response("Not found.", { status: 404 });

  // The course's stage color for the cover. Ember when the course has none.
  const { data: offering } = await db.from("net_offerings").select("course_id").eq("id", enrollment.offering_id).maybeSingle();
  const { data: course } = offering
    ? await db.from("net_courses").select("stage_theme").eq("id", offering.course_id).maybeSingle()
    : { data: null };

  const pdf = await renderPlan(res.data, (course?.stage_theme as string | null | undefined) ?? null);
  const file = res.data.planTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "plan";
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${file}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
