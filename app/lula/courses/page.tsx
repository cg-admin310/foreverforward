import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { courseCover, QUESTION_ART } from "@/lib/lula/covers";
import { getNetworkDirectory } from "@/lib/actions/network/orgs";
import { TEEN_CLASSES, catalogCourse, isTeenClass } from "@/lib/data/learning-network";
import { orgOf, schoolInfo } from "@/lib/lula/school";
import { getLulaPlayer, getSchool } from "@/lib/lula/server";
import { NextSession } from "@/components/lula/next-session";
import { loadKidTutoring } from "@/lib/actions/lula-tutoring-family";
import { Paths } from "@/components/lula/paths";
import { SchoolTabs } from "@/components/lula/school-tabs";
import { WonderLines } from "@/components/lula/wonder/list";
import { Posters } from "@/components/lula/courses/posters";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/courses");

/** In the works, by school. The lines are for kids, so they're shorter than the catalog's. */
const COMING: Record<string, string[]> = {
  middle: ["money-moves"],
  high: ["money-moves", "launch-year", "count-the-real-cost"],
};

export default async function LulaCoursesPage() {
  const [directory, player, picked, tutoring] = await Promise.all([getNetworkDirectory(), getLulaPlayer(), getSchool(), loadKidTutoring()]);
  if (player?.school === "elementary") redirect("/lula/little/activities");
  // Littles who wander over still see the teen catalog; theirs is /lula/little/activities.
  const school = picked && picked !== "elementary" ? picked : "middle";
  const org = orgOf(school);
  const courses = directory.courses.filter((c) => c.orgSlug === org && !isTeenClass(c.courseSlug));
  const coming = COMING[school].map(catalogCourse).filter((c) => !!c);
  return (
    <>
      <div className="course-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/lula/middle-arrival.webp" alt="" width={1672} height={941} fetchPriority="high" />
        <div className="course-hero-words">
          <h1 className="lula-shout text-6xl sm:text-7xl xl:text-8xl">Learn it. Earn it.</h1>
          <p className="mt-5 max-w-md text-lg font-medium leading-relaxed sm:text-xl">Go at your own speed. Take each lesson straight up, as a story or step by step. Every one you finish pays points.</p>
          {!player?.school && <SchoolTabs now={school} to="courses" />}
        </div>
      </div>

      <section className="course-wall" aria-label="Courses">
        {tutoring && (
          <div className="mb-8">
            <NextSession {...tutoring} />
          </div>
        )}
        <Posters school={school} />
      </section>

      <section className="mx-auto max-w-[96rem] px-4 pb-20 pt-10 sm:px-6 sm:pb-28" aria-labelledby="paths">
        <h2 id="paths" className="lula-shout text-5xl sm:text-7xl">Pick a path</h2>
        <p className="mt-4 max-w-xl text-lg text-[var(--soft)] sm:text-xl">Each path mixes games, lessons and something real to do. Do them in any order. Your place is saved.</p>
        <Paths school={school} />
      </section>

      <section className="wonder-night" aria-labelledby="wonder">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={QUESTION_ART} alt="" width={940} height={1060} loading="lazy" />
        <div>
          <h2 id="wonder" className="lula-shout text-5xl sm:text-6xl">Start with a question</h2>
          <p className="mt-4 max-w-xl text-lg sm:text-xl">Take a guess, try it out, and find out if you were right.</p>
          <WonderLines first={school} />
        </div>
      </section>

      <section className="mx-auto max-w-[96rem] px-4 py-20 sm:px-6 sm:py-28" aria-labelledby="in-person">
        <h2 id="in-person" className="lula-shout text-5xl sm:text-7xl">Do it for real</h2>
        <p className="mt-4 max-w-xl text-lg text-[var(--soft)] sm:text-xl">Free classes in Los Angeles, with an instructor and other teens. Ages 13 to 18.</p>
        <ul className="mt-9 grid gap-4 lg:grid-cols-2">
          {TEEN_CLASSES.map((c) => (
            <li key={c.slug}>
              <Link href={`/lula/courses/${c.slug}`} className="real-class lula-card group">
                <span className="real-pic">
                  <Image src={courseCover(c.slug)} alt="" fill unoptimized sizes="(min-width: 1024px) 24rem, 100vw" />
                </span>
                <span className="flex flex-col justify-center p-6 sm:p-8">
                  <span className="lula-shout text-3xl group-hover:text-[var(--gold)] sm:text-4xl">{c.name}</span>
                  <span className="mt-3 text-lg leading-snug text-[var(--soft)]">{c.line}</span>
                  <span className="mt-4 flex items-center gap-2 font-bold">
                    {c.length} <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="paper-room">
        <div className="mx-auto grid max-w-[96rem] gap-x-16 gap-y-14 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.2fr_1fr]">
          <section aria-labelledby="educators">
            <h2 id="educators" className="lula-shout text-4xl sm:text-5xl">From our educators</h2>
            {courses.length ? (
              <ul className="mt-6">
                {courses.map((c) => (
                  <li key={c.offeringId}>
                    <Link href={player?.inClasses ? `/network/${org}/courses` : "/lula/family"} className="group block border-t-2 border-[#0b123026] py-5">
                      <span className="lula-shout block text-2xl underline-offset-4 group-hover:underline">{c.title}</span>
                      {c.summary && <span className="mt-2 block text-lg font-medium leading-snug">{c.summary}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <>
                <p className="mt-5 max-w-xl text-lg font-medium leading-relaxed">The first ones are being built. Educators write these for {schoolInfo(school).name.toLowerCase()} students whose parent or guardian set up an account. Everything above is open to everybody.</p>
                <Link href="/lula/educators" className="lula-btn mt-6">
                  Meet the educators
                </Link>
              </>
            )}
            <p className="mt-8 max-w-xl text-lg">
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
          </section>
          {coming.length > 0 && (
            <section aria-labelledby="coming">
              <h2 id="coming" className="lula-shout text-4xl sm:text-5xl">Still being built</h2>
              <ul className="mt-6">
                {coming.map((c) => (
                  <li key={c.slug} className="border-t-2 border-[#0b123026] py-4">
                    <p className="text-xl font-bold">{c.name}</p>
                    <p className="mt-1 text-[var(--soft)]">{c.who}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
