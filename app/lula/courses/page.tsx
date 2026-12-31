import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cn } from "@/lib/utils";
import { ACADEMY } from "@/lib/lula/academy";
import { getNetworkDirectory } from "@/lib/actions/network/orgs";
import { TEEN_CLASSES, catalogCourse, isTeenClass } from "@/lib/data/learning-network";
import { orgOf, schoolInfo } from "@/lib/lula/school";
import { getLulaPlayer, getSchool } from "@/lib/lula/server";
import { NextSession } from "@/components/lula/next-session";
import { loadKidTutoring } from "@/lib/actions/lula-tutoring-family";
import { Paths } from "@/components/lula/paths";
import { SchoolTabs } from "@/components/lula/school-tabs";
import { WonderList } from "@/components/lula/wonder/list";
import { LulaTop } from "@/components/lula/top";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/courses");

/** In the works, by school. The lines are for kids, so they're shorter than the catalog's. */
const COMING: Record<string, string[]> = {
  middle: ["money-moves"],
  high: ["money-moves", "launch-year", "count-the-real-cost"],
};

const COLORS = ["#ffb92e", "#fbf1e3", "#8fb4ff"];

export default async function LulaCoursesPage() {
  const [directory, player, picked, tutoring] = await Promise.all([getNetworkDirectory(), getLulaPlayer(), getSchool(), loadKidTutoring()]);
  if (player?.school === "elementary") redirect("/lula/little/activities");
  // Littles who wander over still see the teen catalog; theirs is /lula/little/activities.
  const school = picked && picked !== "elementary" ? picked : "middle";
  const org = orgOf(school);
  const courses = directory.courses.filter((c) => c.orgSlug === org && !isTeenClass(c.courseSlug));
  const coming = COMING[school].map(catalogCourse).filter((c) => !!c);
  const own = ACADEMY.filter((c) => c.school === school);
  return (
    <>
      <LulaTop title="Learn it. Earn it.">
        {own.length > 0 && <p>Go at your own speed. Take each lesson straight up, as a story or step by step. Every one you finish pays points.</p>}
      </LulaTop>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      {tutoring && <NextSession {...tutoring} />}
      {!player?.school && <SchoolTabs now={school} to="courses" />}
      <section className="mt-10" aria-labelledby="paths">
        <h2 id="paths" className="lula-shout text-4xl">Pick a path</h2>
        <p className="mt-3 max-w-xl text-lg text-[var(--soft)]">Each path mixes games, lessons and something real to do. Do them in any order. Your place is saved.</p>
        <Paths school={school} />
      </section>
      {own.length > 0 && <h2 className="lula-shout mt-16 text-4xl">All the courses</h2>}
      {own.length > 0 && (
        <ol className="mt-6">
          {own.map((c, i) => (
            <li key={c.id}>
              <Link href={`/lula/learn/${c.id}`} className="course-row group" style={{ "--c": COLORS[i % COLORS.length] } as React.CSSProperties}>
                <span className="course-n lula-shout" aria-hidden>
                  {i + 1}
                </span>
                <span className="min-w-0">
                  <span className="lula-shout block text-4xl sm:text-6xl">{c.name}</span>
                  <span className="mt-3 block max-w-xl text-lg font-medium leading-snug sm:text-xl">{c.line}</span>
                </span>
                <span className="course-lessons">
                  {c.lessons.map((l) => (
                    <span key={l.id}>{l.title}</span>
                  ))}
                  <strong className="mt-2 block">{c.lessons.length} lessons, no sign-in</strong>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
        <section className="mt-16" aria-labelledby="wonder">
          <h2 id="wonder" className="lula-shout text-4xl">Start with a question</h2>
          <p className="mt-3 max-w-xl text-lg text-[var(--soft)]">Take a guess, try it out, and find out if you were right.</p>
          <div className="mt-6">
            <WonderList first={school} />
          </div>
        </section>
        <section className="mt-16" aria-labelledby="in-person">
          <h2 id="in-person" className="lula-shout text-4xl">Do it for real</h2>
          <p className="mt-3 max-w-xl text-lg text-[var(--soft)]">Free classes in Los Angeles, with an instructor and other teens. Ages 13 to 18.</p>
          <ul className="mt-6 grid gap-5 md:grid-cols-2">
            {TEEN_CLASSES.map((c) => (
              <li key={c.slug}>
                <Link href={`/lula/courses/${c.slug}`} className="lula-cut group flex h-full flex-col overflow-hidden rounded-2xl bg-[var(--panel)]">
                  <span className="relative block aspect-[16/9]">
                    <Image src={c.image} alt="" fill sizes="(min-width: 768px) 40rem, 100vw" className="object-cover" />
                  </span>
                  <span className="flex flex-1 flex-col p-6 pb-9">
                    <span className="lula-shout text-3xl group-hover:text-[var(--gold)]">{c.name}</span>
                    <span className="mt-2 text-lg leading-snug text-[var(--soft)]">{c.line}</span>
                    <span className="mt-3 font-bold">{c.length}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      <h2 className={cn("lula-shout text-4xl", own.length ? "mt-16" : "mt-10")}>From our educators</h2>
      {courses.length ? (
        <ul className="mt-6 grid gap-5 md:grid-cols-2">
          {courses.map((c) => (
            <li key={c.offeringId}>
              <Link href={player?.inClasses ? `/network/${org}/courses` : "/lula/family"} className="lula-cut flex min-h-56 flex-col justify-between gap-8 bg-[var(--cream)] p-6 pb-9 text-[var(--ink)] hover:brightness-105">
                <span className="lula-shout text-3xl">{c.title}</span>
                {c.summary && <span className="text-lg font-medium leading-snug">{c.summary}</span>}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 rounded-2xl bg-[var(--panel)] p-6 sm:p-8">
          <h3 className="text-2xl font-bold">The first ones are being built.</h3>
          <p className="mt-2 max-w-xl text-lg text-[var(--soft)]">Educators write these for {schoolInfo(school).name.toLowerCase()} students whose parent or guardian set up an account. The ones above are open to everybody.</p>
          <Link href="/lula/educators" className="lula-btn mt-6">
            Meet the educators
          </Link>
        </div>
      )}
      {coming.length > 0 && (
        <section className="mt-16" aria-labelledby="coming">
          <h2 id="coming" className="lula-shout text-4xl">Still being built</h2>
          <ul className="mt-6 grid gap-x-10 md:grid-cols-2">
            {coming.map((c) => (
              <li key={c.slug} className="border-t border-[var(--line)] py-4">
                <p className="text-xl font-bold">{c.name}</p>
                <p className="mt-1 text-[var(--soft)]">{c.who}</p>
              </li>
            ))}
          </ul>
        </section>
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
              Show a parent or guardian
            </Link>
          </>
        )}
      </p>
      </div>
    </>
  );
}
