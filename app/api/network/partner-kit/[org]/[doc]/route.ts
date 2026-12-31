// Printables for a partner organization: a flyer with its sign-up link and a
// letter for parents and guardians. Only the organization's admins and
// instructors (and Forever Forward staff) can download them.

import { startPath } from "@/lib/signup";
import { getOrgBySlug, getViewer } from "@/lib/network/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadStartChecklist } from "@/lib/network/partner-start";
import { loadSyllabus } from "@/lib/network/syllabus";
import { renderParentLetter, renderPartnerFlyer, type PartnerKitLang } from "@/lib/network/pdf-partner";

export async function GET(req: Request, { params }: { params: Promise<{ org: string; doc: string }> }) {
  const { org: slug, doc } = await params;
  if (doc !== "flyer" && doc !== "parent-letter") return new Response("Not found.", { status: 404 });
  // ?lang=es gives the Spanish version; anything else is English.
  const lang: PartnerKitLang = new URL(req.url).searchParams.get("lang") === "es" ? "es" : "en";

  const viewer = await getViewer();
  if (!viewer) return new Response("Sign in first.", { status: 401 });
  const org = await getOrgBySlug(slug);
  if (!org) return new Response("Not found.", { status: 404 });

  const db = createAdminClient();
  if (!viewer.isStaff) {
    const { data: m } = await db
      .from("net_org_members")
      .select("role, status")
      .eq("org_id", org.id)
      .eq("member_id", viewer.member.id)
      .maybeSingle();
    if (!m || m.status !== "active" || (m.role !== "admin" && m.role !== "instructor")) {
      return new Response("Only your organization's admins and instructors can download this.", { status: 403 });
    }
  }

  const list = await loadStartChecklist(db, org);
  const ids = list.courses.map((c) => c.courseId);
  const { data: courseRows } = ids.length
    ? await db.from("net_courses").select("id, tagline, est_minutes").in("id", ids)
    : { data: [] as { id: string; tagline: string | null; est_minutes: number | null }[] };
  const courses = await Promise.all(list.courses.map(async (c) => {
    // The flyer says "taught as a class", so it shows class time, as the syllabus does.
    const classMinutes = (await loadSyllabus(db, { courseId: c.courseId }))?.course.ledMinutes;
    const row = (courseRows ?? []).find((r) => r.id === c.courseId);
    const minutes = classMinutes ?? (row?.est_minutes as number | null | undefined);
    return {
      title: c.title,
      tagline: (row?.tagline as string | null) ?? "",
      forTeens: c.forTeens,
      hours: minutes ? Math.round((minutes / 60) * 2) / 2 : null,
    };
  }));

  const input = {
    orgName: org.name,
    // While self sign-up is closed this is the "Get on the list" page for the next class.
    joinUrl: new URL(startPath(slug), req.url).toString(),
    contactEmail: org.contact_email,
    courses: courses.length
      ? courses
      : [{ title: lang === "es" ? "Cursos gratis de tecnología" : "Free technology courses", tagline: "", forTeens: false, hours: null }],
    servesMinors: org.serves_minors,
  };
  const pdf = doc === "flyer" ? await renderPartnerFlyer(input, lang) : await renderParentLetter(input, lang);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${slug}-${doc}${lang === "es" ? "-es" : ""}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
