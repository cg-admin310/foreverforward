import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Today } from "@/components/lula/teach/today";
import { myCourses } from "@/lib/actions/lula-courses";
import { loadTeaching } from "@/lib/actions/lula-tutoring";
import { getLulaPlayer } from "@/lib/lula/server";

export const metadata: Metadata = { title: "LULA studio", robots: { index: false } };
// Drafting a session plan takes a while.
export const maxDuration = 120;

export default async function StudioPage() {
  const me = await getLulaPlayer();
  if (!me?.canTeach) redirect("/lula/sign-in?next=/lula/studio");
  const [d, courses] = await Promise.all([loadTeaching(), myCourses()]);
  return (
    <>
      <h1 className="lula-shout mb-8 text-5xl sm:text-6xl">{d ? `Hi, ${d.name}.` : "Welcome in."}</h1>
      <Today d={d} courses={courses.length} />
    </>
  );
}
