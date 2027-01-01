import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CourseMaker } from "@/components/lula/course-maker";
import { loadStudio } from "@/lib/actions/lula-tutors";
import { orgOf, schoolInfo } from "@/lib/lula/school";
import { bucket } from "@/lib/lula/buckets";

export const metadata: Metadata = { title: "Make a course", robots: { index: false } };
export const maxDuration = 300;

export default async function MakeCoursePage() {
  const data = await loadStudio();
  if (!data) redirect("/lula/sign-in?next=/lula/studio/course");
  const t = data.tutor;
  return (
    <div>
      <h1 className="lula-shout text-5xl sm:text-6xl">Make a course</h1>
      <p className="mb-10 mt-4 max-w-2xl text-lg leading-relaxed text-[var(--soft)]">
        Tell us what you want to teach. AI drafts the lessons, quizzes, and a check before and after. You edit it. You only make a lesson once: the story, picture and step versions get written for you. Want to write every word yourself, with your own videos and pictures?{" "}
        Build it by hand for{" "}
        {data.teaches.map((s, i) => (
          <span key={s}>
            {i > 0 && (i === data.teaches.length - 1 ? " or " : ", ")}
            <Link href={`/network/${orgOf(s)}/manage/courses`} className="font-semibold text-white underline underline-offset-4">
              {schoolInfo(s).name.toLowerCase()}
            </Link>
          </span>
        ))}
        .
      </p>
      <CourseMaker voice={t?.how_i_teach ?? ""} into={t?.interests.join(", ") ?? ""} teaches={data.teaches} subjects={(t?.subjects ?? []).map((s) => bucket(s).name)} />
    </div>
  );
}
