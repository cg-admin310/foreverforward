// A sample of the facilitator guide: chapter 1 only, for an organization
// deciding whether to join the Learning Network. Same gate as the public
// syllabus (a published Forever Forward signature course with a public
// syllabus). Answer keys are never in the guide.

import { renderGuide } from "@/lib/network/pdf";
import { fileSlug, getPublicSyllabus } from "@/components/network/syllabus/data";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const loaded = await getPublicSyllabus(slug);
  const first = loaded?.syllabus.chapters[0];
  if (!loaded || !first) return new Response("Not found.", { status: 404 });

  const pdf = await renderGuide({ ...loaded, chapterId: first.id });
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${fileSlug(loaded.syllabus.course.slug, "course")}-guide-sample-chapter-1.pdf"`,
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  });
}
