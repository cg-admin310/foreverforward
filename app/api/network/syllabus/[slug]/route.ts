// The public syllabus as a PDF. Same gate as /network/courses/<slug>: only a
// published Forever Forward signature course with a public syllabus. Anything
// else is "not found", whoever asks.

import { renderSyllabus } from "@/lib/network/pdf";
import { fileSlug, getPublicSyllabus } from "@/components/network/syllabus/data";

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const loaded = await getPublicSyllabus(slug);
  if (!loaded) return new Response("Not found.", { status: 404 });

  const { syllabus } = loaded;
  const pdf = await renderSyllabus({
    ...loaded,
    pageUrl: new URL(`/network/courses/${syllabus.course.slug}`, req.url).toString(),
    joinUrl: new URL("/network/join-the-network", req.url).toString(),
  });
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${fileSlug(syllabus.course.slug, "course")}-syllabus.pdf"`,
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  });
}
