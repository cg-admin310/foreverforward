// Printable worksheets, one page per chapter. Same gate as the guide: Forever
// Forward staff, and admins and instructors of an organization that owns or
// offers the course. ?chapter=<moduleId> for one chapter; ?key=1 for the
// facilitator's answer key.

import { getViewer } from "@/lib/network/access";
import { renderWorksheets } from "@/lib/network/pdf";
import { createAdminClient } from "@/lib/supabase/admin";
import { canReadGuide, fileSlug, loadGuideCourse } from "@/components/network/syllabus/data";

export async function GET(req: Request, { params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const viewer = await getViewer();
  const db = createAdminClient();
  if (!(await canReadGuide(db, viewer, courseId))) {
    return new Response("Only facilitators of this course can download its worksheets.", { status: 403 });
  }

  const loaded = await loadGuideCourse(db, courseId);
  if (!loaded) return new Response("Not found.", { status: 404 });
  const url = new URL(req.url);
  const chapterId = url.searchParams.get("chapter");
  const answerKey = url.searchParams.get("key") === "1";
  const chapter = chapterId ? loaded.syllabus.chapters.find((c) => c.id === chapterId) : null;
  if (chapterId && !chapter) return new Response("That chapter isn't in this course.", { status: 404 });

  const pdf = await renderWorksheets({ syllabus: loaded.syllabus, chapterId: chapter?.id ?? null, answerKey });
  const name = fileSlug(loaded.syllabus.course.slug, "course");
  const index = chapter ? loaded.syllabus.chapters.indexOf(chapter) + 1 : 0;
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${name}-worksheets${answerKey ? "-answer-key" : ""}${index ? `-chapter-${index}` : ""}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
