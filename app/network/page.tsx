// The Learning Network's front door. A visitor should see in one screen what
// it is (every Forever Forward course: programs taught as a class, and short
// courses you can do on your own), then find an open class, see the courses and
// the catalog in the works, Proving Ground, and the way in for organizations.
//
// The courses open today are instructor-led: a trained instructor at a
// partner organization, or a Forever Forward instructor. The catalog below them
// is in the works and never offers a sign-up. Partner organizations get
// their courses from us, so only Forever Forward's courses are listed; open
// classes at partner sites are listed under "Find a class".

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { getNetworkDirectory, type DirectoryCourse } from "@/lib/actions/network/orgs";
import { getOpenClasses } from "@/lib/network/open-classes";
import { orgPath } from "@/lib/network/constants";
import { ffDisplay } from "@/lib/network/fonts";
import { FourWays } from "@/components/network/four-ways";
import { CourseCard } from "@/components/network/course-card";
import { CourseCatalog } from "@/components/network/course-catalog";
import { OpenClassesList } from "@/components/network/open-classes-list";
import { LENS_NAMES, NetworkFooter, NetworkHeader } from "@/components/network/public-chrome";
import { publicSyllabusSlugsForOfferings } from "@/components/network/syllabus/data";
import { FFIcon, isFFIconName } from "@/components/shared/ff-icons";
import { COMING_COURSES, LEARNING_NETWORK, PROVING_GROUND, WHO_LEADS } from "@/lib/data/learning-network";
import { pageMetadata } from "@/lib/seo/pages";

export const dynamic = "force-dynamic";
export const metadata: Metadata = pageMetadata("/network");

const display = "font-[family-name:var(--font-ff-display)]";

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
    summary:
      "Take the technology you use every day apart, see where it's heading, and find out what you could build with it.",
    audience: "Teens 13-18",
    delivery: "instructor_led",
    priceCents: 0,
    estMinutes: 390,
  },
];
const SIGNATURE_SYLLABI = new Set(["tech-ready-youth", "father-forward-project"]);

const HOW_IT_WORKS = [
  {
    title: "Find a class",
    body: "Pick a subject and see the classes open to join, at Forever Forward or at a partner organization near you.",
  },
  {
    title: "Show up and build",
    body: "Meet your class and your instructor. Every session has hands-on time in Proving Ground, the job simulators built into every course.",
  },
  {
    title: "Leave with proof",
    body: "A check at the start and the end shows how far you've come. Finish and you keep your plan and a certificate.",
  },
];

const PARTNER_GETS = [
  "Training for your staff to lead Father Forward and Tech Ready Youth",
  "First access to every new course as it opens: money, family, health and work",
  "Self-paced courses to hand your members, with helper notes for your staff",
  "Your own branded member site, with classes, attendance and a dashboard",
  "Facilitator guides, session plans and printable worksheets",
  "Reports for your funders: hours, skill gain and completions",
];

export default async function NetworkHomePage() {
  const [directory, openClasses] = await Promise.all([getNetworkDirectory(), getOpenClasses()]);
  // Only Forever Forward's own courses are listed: partners teach our courses.
  const hostCourses = directory.courses.filter((c) => c.isHost);
  const loaded = hostCourses.length > 0;
  const courses = (loaded ? hostCourses : SIGNATURE).map((c) => ({ ...c, delivery: "instructor_led" }));
  const syllabi = loaded ? await publicSyllabusSlugsForOfferings(courses.map((c) => c.offeringId)) : new Map<string, string>();
  const syllabusFor = (c: DirectoryCourse) =>
    syllabi.get(c.offeringId) ?? (!loaded && SIGNATURE_SYLLABI.has(c.courseSlug) ? c.courseSlug : undefined);

  return (
    <div className={`${ffDisplay.variable} bg-[#F5F7FC] ff-light`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold">
        Skip to content
      </a>
      <NetworkHeader />

      <main id="main">
        {/* Hero */}
        <section className="relative overflow-hidden bg-[#0F1E45] ff-dark text-white">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(255,200,92,0.22),transparent_65%)]"
          />
          <div className="relative mx-auto grid max-w-6xl gap-10 px-5 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pb-24 lg:pt-16">
            <div>
              <p className="text-[15px] font-semibold text-[#FFC85C]">{LEARNING_NETWORK.name}</p>
              <h1 className={`${display} mt-3 text-[44px] font-extrabold leading-[1] tracking-tight sm:text-[64px]`}>
                Learn it together. Leave with it done.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#D6DCEC]">
                Every course Forever Forward makes lives here. The big ones are taught in person by a trained instructor,
                at a partner organization near you or by Forever Forward. The short ones you&apos;ll be able to do on your
                own, the night you need them. Either way you walk out with something real: a plan, a form filed, a skill
                you can show. Free for learners.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="#classes"
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#F2A93B] px-6 text-lg font-bold text-[#0F1E45] hover:bg-[#FFC85C]"
                >
                  Find an open class
                </a>
                <Link
                  href={LEARNING_NETWORK.partnerHref}
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/30 px-6 text-lg font-semibold text-white hover:bg-white/10"
                >
                  Teach it at your organization
                  <ArrowUpRight className="h-5 w-5" aria-hidden />
                </Link>
              </div>
              <p className="mt-5 max-w-lg text-sm leading-relaxed text-[#B8C2DC]">
                Ages 13 and up; if you&apos;re under 18, a parent or guardian says yes first. Already in a class?{" "}
                <Link href={orgPath("forever-forward", "sign-in")} className="font-semibold text-white underline underline-offset-4">
                  Sign in
                </Link>
                .
              </p>
            </div>
            <div className="relative">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl ring-1 ring-white/10">
                <Image
                  src="/images/programs/ff-orientation.jpg"
                  alt="A facilitator sketching a diagram on a whiteboard for a room of adult learners"
                  fill
                  priority
                  sizes="(min-width: 1024px) 45vw, 100vw"
                  className="object-cover"
                />
              </div>
              <p className="absolute -bottom-5 left-5 right-5 rounded-xl bg-[#F5F7FC] ff-light px-4 py-3 text-[15px] font-semibold text-[#0F1E45] shadow-lg sm:left-auto sm:max-w-xs">
                A real room, a real instructor, and a class that has your back.
              </p>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-6xl px-5 pb-4 pt-20 sm:px-6">
          <h2 className={`${display} text-4xl font-extrabold leading-[1] tracking-tight sm:text-5xl`}>How it works</h2>
          <ol className="mt-8 grid gap-5 md:grid-cols-3">
            {HOW_IT_WORKS.map((s, i) => (
              <li key={s.title} className="rounded-2xl border border-[#D5DBEA] bg-white ff-light p-6">
                <span className={`${display} text-4xl font-extrabold text-[#F2A93B]`} aria-hidden>
                  {i + 1}
                </span>
                <h3 className="mt-2 text-xl font-bold">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[#33405F]">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Open classes */}
        <section id="classes" className="mx-auto max-w-6xl scroll-mt-6 px-5 py-16 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className={`${display} text-5xl font-extrabold leading-[1] tracking-tight sm:text-6xl`}>Find a class</h2>
            <p className="max-w-md text-[15px] leading-relaxed text-[#33405F]">
              Classes open to join right now, from Forever Forward and from organizations in the network. Pick a subject.
            </p>
          </div>
          <div className="mt-8">
            <OpenClassesList classes={openClasses} />
          </div>
        </section>

        {/* Courses */}
        <section id="courses" className="scroll-mt-6 border-t border-[#D5DBEA] bg-[#ECEFF7] ff-light">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className={`${display} text-5xl font-extrabold leading-[1] tracking-tight sm:text-6xl`}>Open now</h2>
              <p className="max-w-md text-[15px] leading-relaxed text-[#33405F]">
                Taught as a class, and open to join today. Each has job simulators, a check at the start and the end so you can
                see how far you&apos;ve come, and a plan you keep.
              </p>
            </div>
            <ul className="mt-10 grid gap-6 sm:grid-cols-2">
              {courses.map((c) => (
                <CourseCard
                  key={c.offeringId}
                  c={c}
                  syllabus={syllabusFor(c)}
                  startHref="#classes"
                  startLabel="Find a class"
                />
              ))}
            </ul>

            <div id="catalog" className="mt-20 scroll-mt-6">
              <p className="text-[15px] font-semibold text-[#2B4C9B]">In the works</p>
              <h3 className={`${display} mt-2 text-4xl font-extrabold leading-[1.02] tracking-tight sm:text-5xl`}>
                More courses for the week you&apos;re actually having.
              </h3>
              <div className="mt-5 grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end">
                <p className="max-w-2xl text-[17px] leading-relaxed text-[#33405F]">
                  The paycheck, the lease, the credit report, the school meeting, the doctor&apos;s visit, the job after
                  you come home. Each course is built around one decision you&apos;re facing, and you leave with it done,
                  not just understood.
                </p>
                <dl className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#D5DBEA] bg-white ff-light p-4">
                    <dt className="font-bold text-[#0F1E45]">Taught as a class</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-[#33405F]">
                      Programs like Father Forward. A trained instructor, a group that has your back, experts in the room.
                    </dd>
                  </div>
                  <div className="rounded-xl border border-[#D5DBEA] bg-white ff-light p-4">
                    <dt className="font-bold text-[#0F1E45]">Do it on your own</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-[#33405F]">
                      An hour or less, with your own papers in hand, the night you need it. Stuck? A trained helper at a partner site can help.
                    </dd>
                  </div>
                </dl>
              </div>
              <div className="mt-10">
                <CourseCatalog />
              </div>
              <p className="mt-8 max-w-2xl text-[15px] leading-relaxed text-[#33405F]">
                Registration opens once a course has class dates. Partner organizations get each one first.{" "}
                <Link href={LEARNING_NETWORK.partnerHref} className="font-semibold text-[#0F1E45] underline underline-offset-4">
                  Bring them to your organization
                </Link>
                .
              </p>
            </div>

            <div id="coming-soon" className="mt-16 scroll-mt-6 rounded-2xl border border-dashed border-[#C2CADD] p-6">
              <h3 className="text-xl font-bold tracking-tight">Career tracks with their own simulators</h3>
              <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#33405F]">
                Trade and career courses, each with its own Proving Ground simulators. They open where a training or
                employer partner is in place.
              </p>
              <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {COMING_COURSES.map((c) => (
                  <li key={c.name} className="rounded-2xl border border-[#D5DBEA] bg-white ff-light p-5">
                    <span className="rounded-full bg-[#FEF4E2] ff-light px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#8A5A0F]">
                      Coming soon
                    </span>
                    <p className="mt-3 font-bold text-[#0F1E45]">{c.name}</p>
                    <p className="mt-1 text-sm leading-relaxed text-[#33405F]">{c.detail}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Proving Ground */}
        <section id="proving-ground" className="relative scroll-mt-6 overflow-hidden bg-[#0A1533] ff-dark text-white">
          <div
            aria-hidden
            className="pointer-events-none absolute -left-32 bottom-0 h-[28rem] w-[28rem] rounded-full bg-[radial-gradient(circle,rgba(255,200,92,0.16),transparent_65%)]"
          />
          <div className="relative mx-auto max-w-6xl px-5 py-20 sm:px-6">
            <div className="grid gap-8 lg:grid-cols-[1fr_1fr] lg:items-end">
              <div>
                <p className="text-[15px] font-semibold text-[#FFC85C]">Inside every course</p>
                <h2 className={`${display} mt-2 text-5xl font-extrabold leading-[1] tracking-tight sm:text-6xl`}>
                  {PROVING_GROUND.name}
                </h2>
                <p className={`${display} mt-3 text-2xl font-extrabold text-[#FFC85C] sm:text-3xl`}>{PROVING_GROUND.tagline}</p>
              </div>
              <p className="text-[17px] leading-relaxed text-[#D6DCEC]">{PROVING_GROUND.description}</p>
            </div>

            <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {PROVING_GROUND.live.map((sim) => (
                <li key={sim.name} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#F2A93B]/40 bg-white/5 text-[#FFC85C]">
                    <FFIcon name={isFFIconName(sim.icon) ? sim.icon : "spark"} className="h-6 w-6" />
                  </span>
                  <p className="mt-4 font-bold">{sim.name}</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#B8C2DC]">{sim.detail}</p>
                </li>
              ))}
            </ul>

            <Link
              href={PROVING_GROUND.href}
              className="group mt-8 flex flex-col gap-4 rounded-2xl border border-[#F2A93B]/40 bg-[#F2A93B]/[0.08] p-5 transition-colors hover:bg-[#F2A93B]/[0.14] sm:flex-row sm:items-center sm:justify-between sm:p-6"
            >
              <div>
                <p className="text-sm font-semibold text-[#FFC85C]">In class: the headset data center</p>
                <p className="mt-1 text-[15px] leading-relaxed text-[#D6DCEC]">
                  On Meta Quest 3 headsets, run by the instructor: {PROVING_GROUND.headsetJobs.join(", ").toLowerCase()} and more.
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-white">
                How it works
                <ArrowUpRight className="h-4 w-4" aria-hidden />
              </span>
            </Link>

            <div className="mt-4 rounded-2xl border border-dashed border-white/20 p-5 sm:p-6">
              <p className="text-sm font-semibold text-[#FFC85C]">On the bench next: simulators for the trades</p>
              <ul className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-[15px] text-[#D6DCEC]">
                {PROVING_GROUND.coming.map((sim) => (
                  <li key={sim.name}>
                    <span className="font-semibold text-white">{sim.name}:</span> {sim.detail}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* The lesson engine, working */}
        <section className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
          <div>
            <h2 className={`${display} text-5xl font-extrabold leading-[1] tracking-tight sm:text-6xl`}>
              One idea, four ways.
            </h2>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-[#33405F]">
              Stuck on a lesson? Ask for it another way: plain steps, a story or a diagram, told through a world you already
              know. Same lesson, in the shape that makes sense to you. Try it here.
            </p>
            <p className="mt-6 text-sm font-semibold text-[#0F1E45]">Worlds you can learn through</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {LENS_NAMES.map((name) => (
                <li key={name} className="rounded-full border border-[#C2CADD] bg-white ff-light px-3 py-1 text-sm text-[#33405F]">
                  {name}
                </li>
              ))}
            </ul>
          </div>
          <FourWays />
        </section>

        {/* Organizations */}
        <section id="partners" className="scroll-mt-6 border-t border-[#D5DBEA] bg-white ff-light">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-6 lg:grid-cols-2 lg:items-start">
            <div>
              <p className="text-[15px] font-semibold text-[#2B4C9B]">For churches, schools, job centers and community groups</p>
              <h2 className={`${display} mt-2 text-5xl font-extrabold leading-[1] tracking-tight sm:text-6xl`}>
                Join the network. Teach what we teach.
              </h2>
              <p className="mt-5 text-[17px] leading-relaxed text-[#33405F]">
                Become a Learning Network partner and your people get our courses, led at your site. We train whoever will
                lead the class, you bring the room and the people, and you can list your classes in &quot;Find a class&quot; so
                your neighbors can join. We&apos;ll send you a quote, a sponsor can cover it, and learners never pay.
              </p>
              <ul className="mt-6 space-y-3 text-[16px] text-[#1B2D5C]">
                {PARTNER_GETS.map((line) => (
                  <li key={line} className="flex gap-3">
                    <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#2B4C9B]" aria-hidden />
                    {line}
                  </li>
                ))}
              </ul>
              <Link
                href={LEARNING_NETWORK.partnerHref}
                className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0F1E45] ff-dark px-6 font-bold text-white hover:bg-[#1B2D5C]"
              >
                Become a partner
                <ArrowUpRight className="h-5 w-5" aria-hidden />
              </Link>
            </div>
            <div>
              <h3 className="text-2xl font-bold tracking-tight">Who leads the class</h3>
              <div className="mt-4 grid gap-4">
                {WHO_LEADS.map((w) => (
                  <div key={w.title} className="rounded-2xl border border-[#D5DBEA] bg-[#F5F7FC] ff-light p-6">
                    <p className="text-lg font-bold">{w.title}</p>
                    <p className="mt-2 text-[15px] leading-relaxed text-[#33405F]">{w.body}</p>
                  </div>
                ))}
              </div>
              <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-2xl">
                <Image
                  src="/images/future/program-it-pathway.jpg"
                  alt="A man working through a lesson on his laptop at a library table"
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      <NetworkFooter />
    </div>
  );
}
