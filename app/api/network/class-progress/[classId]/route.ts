// A class's progress, to share.
//
//   /api/network/class-progress/<class id>?format=pdf
//     The one-page class summary: completion, test gain, attendance, labs,
//     the hands-on check, headset jobs and a week-by-week line. No names.
//     For the people who run the class: its instructor, the offering's
//     instructor, and admins of the org (staff are admins everywhere).
//
//   /api/network/class-progress/<class id>?format=csv
//     One row per learner. Admins of the org only. Anyone under 18 is named
//     by first name and last initial; there are no emails, birth dates,
//     guardian details, mission answers or reflections in it.
//
// (The roster CSV with emails, for running the class, is
// /api/network/report/<offering id>?class=<class id>.)

import { getViewer } from "@/lib/network/access";
import { classAccess } from "@/lib/network/class-access";
import { slugify } from "@/lib/network/constants";
import { renderClassSummary } from "@/lib/network/pdf-progress";
import { classProgressCsv, loadProgress } from "@/lib/network/progress";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 60;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(req: Request, { params }: { params: Promise<{ classId: string }> }) {
  const { classId } = await params;
  const format = new URL(req.url).searchParams.get("format") === "csv" ? "csv" : "pdf";
  const viewer = await getViewer();
  if (!viewer) return new Response("Sign in to download this report.", { status: 401 });
  if (!UUID_RE.test(classId)) return new Response("Not found.", { status: 404 });

  // The class says which org to check; classAccess then checks the viewer against that org and class.
  const { data: row } = await createAdminClient().from("net_cohorts").select("org_id").eq("id", classId).maybeSingle();
  const ctx = row ? await classAccess(row.org_id as string, classId) : null;
  if (!ctx) return new Response("Not found.", { status: 404 });
  if (format === "csv" && !ctx.access.isAdmin) {
    return new Response("Only an admin of this organization can download the class file. The class summary is open to you.", {
      status: 403,
    });
  }

  try {
    const bundle = await loadProgress(ctx.db, { org: ctx.access.org, courseId: ctx.offering.course_id, cohortId: classId });
    if (!bundle) return new Response("Not found.", { status: 404 });
    const base = `${ctx.access.org.slug}-${slugify(ctx.cohort.name) || "class"}`;
    if (format === "csv") {
      return new Response(classProgressCsv(bundle), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${base}-progress.csv"`,
          "Cache-Control": "private, no-store",
        },
      });
    }
    const pdf = await renderClassSummary({
      orgName: bundle.orgName,
      courseTitle: bundle.course.title,
      className: ctx.cohort.name,
      generatedAt: bundle.generatedAt,
      rollup: bundle.rollup,
    });
    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${base}-summary.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new Response("Could not build the report. Try again in a minute.", { status: 500 });
  }
}
