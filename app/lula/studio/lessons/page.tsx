import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Lessons } from "@/components/lula/teach/lessons";
import { myCourses } from "@/lib/actions/lula-courses";
import { getLulaPlayer } from "@/lib/lula/server";

export const metadata: Metadata = { title: "Your lessons", robots: { index: false } };

export default async function LessonsPage() {
  if (!(await getLulaPlayer())?.canTeach) redirect("/lula/sign-in?next=/lula/studio/lessons");
  const courses = await myCourses();
  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="lula-shout text-5xl sm:text-6xl">Your lessons</h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[var(--soft)]">Write a lesson once. AI turns it into a story, pictures and steps, and kids pick the one that clicks.</p>
        </div>
        <Link href="/lula/studio/course" className="lula-btn">
          Make a lesson or course
        </Link>
      </div>
      <Lessons courses={courses} />
    </>
  );
}
