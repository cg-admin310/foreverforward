// Every Forever Forward course in one place, for learners: the two open now
// (with their syllabi), the catalog in the works (filter by how it's taught
// and by subject), the career tracks, and the lesson engine to try. The
// network's front page only teases these; partners see the same catalog with
// "Ask for this course" on /network/join-the-network.

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getNetworkDirectory, type DirectoryCourse } from "@/lib/actions/network/orgs";
import { ffDisplay } from "@/lib/network/fonts";
import { CourseCard } from "@/components/network/course-card";
import { CourseCatalog } from "@/components/network/course-catalog";
import { FourWays } from "@/components/network/four-ways";
import { LENS_NAMES, NetworkFooter, NetworkHeader } from "@/components/network/public-chrome";
import { publicSyllabusSlugsForOfferings } from "@/components/network/syllabus/data";
import { CATALOG_COURSES, COMING_COURSES } from "@/lib/data/learning-network";
import { pageMetadata } from "@/lib/seo/pages";

export const dynamic = "force-dynamic";
export const metadata: Metadata = pageMetadata("/network/courses");

const display = "font-[family-name:var(--font-ff-display)]";
const eyebrow = "text-[13px] font-bold uppercase tracking-[0.16em]";

/** Shown if the course list can't be loaded, so the page never comes up empty. */
const SIGNATURE: DirectoryCourse[] = [
  {
    offeringId: "sig-father-forward-project",
    courseSlug: "father-forward-project",
    cover: null,
    isHost: true,
    orgSlug: "forever-forward",
    orgName: "Forever Forward",
    title: "The Father Forward Project",
    summary:
      "Learn the technology running your house and your job, see what IT work really asks and pays, and build a plan for your career, your family and your money.",
    audience: "Fathers and other adults",
    delivery: "instructor_led",
    priceCents: 0,
    estMinutes: 265,
  },
  {
    offeringId: "sig-tech-ready-youth",
    courseSlug: "tech-ready-youth",
    cover: null,
    isHost: true,
    orgSlug: "forever-forward",
    orgName: "Forever Forward",
    title: "Tech Ready Youth",
    summary: "Take the technology you use every day apart, see where it's heading, and find out what you could build with it.",
    audience: "Teens 13-18",
    delivery: "instructor_led",
    priceCents: 0,
    estMinutes: 390,
  },
  {
    offeringId: "sig-press-start",
    courseSlug: "press-start",
    cover: null,
    isHost: true,
    orgSlug: "forever-forward",
    orgName: "Forever Forward",
    title: "Press Start",
    summary: "Build a gaming rig, cable a LAN, set up a live stream and run a real esports tournament for your community.",
    audience: "Teens 13-18",
    delivery: "instructor_led",
    priceCents: 0,
    estMinutes: 390,
  },
];
const SIGNATURE_SYLLABI = new Set(["tech-ready-youth", "father-forward-project", "press-start"]);

export default async function CoursesPage() {
  const directory = await getNetworkDirectory();
  // Only Forever Forward's own courses are listed: partners teach our courses.
  const hostCourses = directory.courses.filter((c) => c.isHost);
  const loaded = hostCourses.length > 0;
  const courses = (loaded ? hostCourses : SIGNATURE).map((c) => ({ ...c, delivery: "instructor_led" }));
  const syllabi = loaded ? await publicSyllabusSlugsForOfferings(courses.map((c) => c.offeringId)) : new Map<string, string>();
  const syllabusFor = (c: DirectoryCourse) =>
    syllabi.get(c.offeringId) ?? (!loaded && SIGNATURE_SYLLABI.has(c.courseSlug) ? c.courseSlug : undefined);
  const total = courses.length + CATALOG_COURSES.length;

  return (
    <div className={`${ffDisplay.variable} bg-[#F5F7FC] ff-light`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold">
        Skip to content
      </a>
      <NetworkHeader />

      <main id="main">
        <section className="relative overflow-hidden bg-[#0F1E45] ff-dark text-white">
          <div aria-hidden className="pointer-events-none absolute -right-32 -top-48 h-[30rem] w-[30rem] rounded-full bg-[radial-gradient(circle,rgba(255,200,92,0.2),transparent_65%)]" />
          <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-14 sm:px-6 lg:pt-20">
            {/* The eyebrow is part of the H1, so the heading carries the search phrase. */}
            <h1>
              <span className={`${eyebrow} block font-sans [font-stretch:100%] text-[#FFC85C]`}>Learning Network · Courses for adults and teens in LA</span>
              <span className={`${display} mt-3 block text-[52px] font-extrabold leading-[0.95] tracking-tight sm:text-[72px]`}>All courses.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-[#D6DCEC]">
              {(["One", "Two", "Three", "Four", "Five"] as const)[courses.length - 1] ?? courses.length} ready now, {total - courses.length} more in the works. Every one
              ends with something done, not just learned.
            </p>
            <nav aria-label="On this page" className="mt-8 flex flex-wrap gap-2 text-sm font-semibold">
              {[
                ["#open", "Ready now"],
                ["#catalog", "In the works"],
                ["#careers", "Career tracks"],
                ["#your-way", "Learn your way"],
              ].map(([href, label]) => (
                <a key={href} href={href} className="rounded-full border border-white/25 px-4 py-2 hover:bg-white/10">
                  {label}
                </a>
              ))}
            </nav>
          </div>
        </section>

        <section id="open" className="mx-auto max-w-6xl scroll-mt-6 px-5 py-20 sm:px-6">
          <p className={`${eyebrow} text-[#2B4C9B]`}>Taught as a class · Full syllabus online</p>
          <h2 className={`${display} mt-2 text-5xl font-extrabold leading-[1] tracking-tight`}>Ready now</h2>
          <ul className="mt-10 grid gap-6 sm:grid-cols-2">
            {courses.map((c) => (
              <CourseCard key={c.offeringId} c={c} syllabus={syllabusFor(c)} startHref={`/network?interest=${c.courseSlug}#join`} startLabel="Tell me first" />
            ))}
          </ul>
        </section>

        <section id="catalog" className="scroll-mt-6 border-y border-[#D5DBEA] bg-[#ECEFF7] ff-light">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className={`${eyebrow} text-[#2B4C9B]`}>Money · Family · Health · Work</p>
                <h2 className={`${display} mt-2 text-5xl font-extrabold leading-[1] tracking-tight`}>In the works</h2>
              </div>
              <p className="max-w-sm text-[15px] leading-relaxed text-[#33405F]">
                Classes with an instructor, and short self-paced courses for in between.{" "}
                <Link href="/network#join" className="font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4">
                  Members hear first
                </Link>{" "}
                when each opens.
              </p>
            </div>
            <div className="mt-10">
              <CourseCatalog />
            </div>
          </div>
        </section>

        <section id="careers" className="mx-auto max-w-6xl scroll-mt-6 px-5 py-20 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={`${eyebrow} text-[#2B4C9B]`}>Trades and security, in the works</p>
              <h2 className={`${display} mt-2 text-5xl font-extrabold leading-[1] tracking-tight`}>Career tracks</h2>
            </div>
            <p className="max-w-sm text-[15px] leading-relaxed text-[#33405F]">
              Each one is being built with its own{" "}
              <Link href="/proving-ground" className="font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4">
                Proving Ground job simulators
              </Link>
              , so you practice the work before you look for it.
            </p>
          </div>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {COMING_COURSES.map((c) => (
              <li key={c.name} className="rounded-2xl border border-dashed border-[#C2CADD] p-5">
                <p className="font-bold">{c.name}</p>
                <p className="mt-1 text-sm leading-relaxed text-[#33405F]">{c.detail}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="your-way" className="scroll-mt-6 border-t border-[#D5DBEA] bg-white ff-light">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
            <div>
              <h2 className={`${display} text-5xl font-extrabold leading-[1] tracking-tight`}>Learn it your way.</h2>
              <p className="mt-5 max-w-md text-[17px] leading-relaxed text-[#33405F]">
                Stuck? Ask for the lesson another way: plain steps, a story or a diagram, told through a world you know. Try it.
              </p>
              <ul className="mt-6 flex flex-wrap gap-2">
                {LENS_NAMES.map((name) => (
                  <li key={name} className="rounded-full border border-[#C2CADD] bg-[#F5F7FC] ff-light px-3 py-1 text-sm text-[#33405F]">
                    {name}
                  </li>
                ))}
              </ul>
            </div>
            <FourWays />
          </div>
        </section>

        <section className="bg-[#0F1E45] ff-dark text-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-16 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <h2 className={`${display} text-4xl font-extrabold leading-[1] tracking-tight`}>Hear first.</h2>
            <Link href="/network#join" className="inline-flex min-h-12 w-fit items-center gap-2 rounded-xl bg-[#F2A93B] px-6 text-lg font-bold text-[#0F1E45] hover:bg-[#FFC85C]">
              Join the network
              <ArrowRight className="h-5 w-5" aria-hidden />
            </Link>
          </div>
        </section>
      </main>

      <NetworkFooter />
    </div>
  );
}
