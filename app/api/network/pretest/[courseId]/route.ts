// The course pre-test on paper, for rooms without screens on day one. Same
// gate as the guide and worksheets. Questions and options only: the key
// stays on the server, which grades what the facilitator enters.

import { getViewer } from "@/lib/network/access";
import { renderPretest } from "@/lib/network/pdf";
import { createAdminClient } from "@/lib/supabase/admin";
import { canReadGuide, fileSlug, loadGuideCourse } from "@/components/network/syllabus/data";

export async function GET(_req: Request, { params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const viewer = await getViewer();
  const db = createAdminClient();
  if (!(await canReadGuide(db, viewer, courseId))) {
    return new Response("Only facilitators of this course can download its pre-test.", { status: 403 });
  }
  const loaded = await loadGuideCourse(db, courseId);
  if (!loaded) return new Response("Not found.", { status: 404 });
  const { data } = await db
    .from("net_questions")
    .select("prompt, options")
    .eq("course_id", courseId)
    .eq("kind", "pretest")
    .order("position");
  const questions = ((data ?? []) as { prompt: string; options: string[] }[]).filter((q) => Array.isArray(q.options));
  if (!questions.length) return new Response("This course has no pre-test.", { status: 404 });

  const pdf = await renderPretest({ courseTitle: loaded.syllabus.course.title, questions });
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${fileSlug(loaded.syllabus.course.slug, "course")}-pre-test.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
