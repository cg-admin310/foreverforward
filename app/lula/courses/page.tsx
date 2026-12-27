import Link from "next/link";
import { cn } from "@/lib/utils";
import { ACADEMY } from "@/lib/lula/academy";
import { bucket } from "@/lib/lula/buckets";
import { getNetworkDirectory } from "@/lib/actions/network/orgs";
import { orgOf, schoolInfo } from "@/lib/lula/school";
import { getLulaPlayer, getSchool } from "@/lib/lula/server";
import { NextSession } from "@/components/lula/next-session";
import { loadKidTutoring } from "@/lib/actions/lula-tutoring-family";
import { SchoolTabs } from "@/components/lula/school-tabs";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/courses");

const COLORS = ["#FFC93C", "#6F9BFF", "#19C3A6", "#FF8FC0", "#FF6B4A"];

export default async function LulaCoursesPage() {
  const [directory, player, picked, tutoring] = await Promise.all([getNetworkDirectory(), getLulaPlayer(), getSchool(), loadKidTutoring()]);
  const school = picked ?? "middle";
  const org = orgOf(school);
  const courses = directory.courses.filter((c) => c.orgSlug === org);
  const own = ACADEMY.filter((c) => c.school === school);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="lula-shout text-5xl sm:text-7xl">{school === "elementary" ? "Your classes" : "Learn it. Earn it."}</h1>
      {own.length > 0 && <p className="mt-4 max-w-xl text-lg text-[var(--soft)]">Go at your own speed. Every lesson comes three ways, and you pick. Finishing them adds play time in the arcade.</p>}
      {tutoring && <NextSession {...tutoring} />}
      {!player?.school && <SchoolTabs now={school} to="courses" />}
      {own.length > 0 && <ul className={cn("mt-10 grid gap-5", own.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3")}>
        {own.map((c) => (
          <li key={c.id}>
            <Link href={`/lula/learn/${c.id}`} className="flex h-full min-h-72 flex-col justify-between gap-8 rounded-2xl p-6 text-[var(--ink)] hover:brightness-105" style={{ background: bucket(c.bucket).color }}>
              <span className="lula-shout text-3xl">{c.name}</span>
              <span>
                <span className="block text-lg font-medium leading-snug">{c.line}</span>
                <span className="mt-3 block font-bold">{c.lessons.length} lessons, no sign-in</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>}
      <h2 className={cn("lula-shout text-4xl", own.length ? "mt-16" : "mt-10")}>{school === "elementary" ? "With a teacher" : "From our educators"}</h2>
      {courses.length ? (
        <ul className="mt-6 grid gap-5 md:grid-cols-2">
          {courses.map((c, i) => (
            <li key={c.offeringId}>
              <Link href={player?.inClasses ? `/network/${org}/courses` : "/lula/family"} className="flex min-h-56 flex-col justify-between gap-8 rounded-2xl p-6 text-[var(--ink)] hover:brightness-105" style={{ background: COLORS[i % COLORS.length] }}>
                <span className="lula-shout text-3xl">{c.title}</span>
                {c.summary && <span className="text-lg font-medium leading-snug">{c.summary}</span>}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 rounded-2xl bg-[var(--panel)] p-6 sm:p-8">
          <h3 className="text-2xl font-bold">The first ones are being built.</h3>
          <p className="mt-2 max-w-xl text-lg text-[var(--soft)]">Educators write these for {schoolInfo(school).name.toLowerCase()} kids whose parent or guardian set up an account. {school === "elementary" ? "Paper Hill is open to everybody." : "The ones above are open to everybody."}</p>
          <Link href={school === "elementary" ? "/lula/little" : "/lula/tutors"} className="lula-btn mt-6">
            {school === "elementary" ? "Play on Paper Hill" : "Meet the educators"}
          </Link>
        </div>
      )}
      <p className="mt-10 text-lg">
        {player?.inClasses ? (
          <Link href={`/network/${org}/home`} className="font-semibold underline underline-offset-4">
            Go to your classes
          </Link>
        ) : (
          <>
            Classes with educators open once your parent or guardian has {player ? "talked with us" : "set up your account and talked with us"}.{" "}
            <Link href="/lula/family" className="font-semibold underline underline-offset-4">
              Show a grown-up
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
