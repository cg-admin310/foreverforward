// The Learning Network's front door. A visitor should see in one screen what
// it is (free tech courses), who it's for, and how to start; then a working
// sample of the lesson engine, the courses, and the way in for organizations.

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getNetworkDirectory, type DirectoryCourse } from "@/lib/actions/network/orgs";
import { orgPath, orgThemeVars } from "@/lib/network/constants";
import { ffDisplay } from "@/lib/network/fonts";
import { OrgMark } from "@/components/network/ui";
import { FourWays } from "@/components/network/four-ways";
import { CourseCard } from "@/components/network/course-card";
import { LENS_NAMES, NetworkFooter, NetworkHeader } from "@/components/network/public-chrome";
import { publicSyllabusSlugsForOfferings } from "@/components/network/syllabus/data";
import { pageMetadata } from "@/lib/seo/pages";

export const dynamic = "force-dynamic";
export const metadata: Metadata = pageMetadata("/network");

const display = "font-[family-name:var(--font-ff-display)]";
const START = orgPath("forever-forward", "join");

/** Shown if the course list can't be loaded, so the page never comes up empty. */
const SIGNATURE: DirectoryCourse[] = [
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
    delivery: "self_paced",
    priceCents: 0,
    estMinutes: 430,
  },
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
    audience: "Fathers",
    delivery: "self_paced",
    priceCents: 0,
    estMinutes: 330,
  },
];
const SIGNATURE_SYLLABI = new Set(["tech-ready-youth", "father-forward-project"]);

export default async function NetworkHomePage() {
  const directory = await getNetworkDirectory();
  const loaded = directory.courses.length > 0;
  const courses = loaded ? directory.courses : SIGNATURE;
  const syllabi = loaded ? await publicSyllabusSlugsForOfferings(courses.map((c) => c.offeringId)) : new Map<string, string>();
  const syllabusFor = (c: DirectoryCourse) =>
    syllabi.get(c.offeringId) ?? (!loaded && SIGNATURE_SYLLABI.has(c.courseSlug) ? c.courseSlug : undefined);
  const partners = directory.orgs.filter((o) => !o.is_host);

  return (
    <div className={`${ffDisplay.variable} bg-[#F5F7FC] ff-light`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold">
        Skip to content
      </a>
      <NetworkHeader />

      <main id="main">
        {/* Hero */}
        <section className="relative overflow-hidden bg-[#0F1E45] ff-dark text-white ff-dark">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(255,200,92,0.22),transparent_65%)]"
          />
          <div className="relative mx-auto grid max-w-6xl gap-10 px-5 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pb-24 lg:pt-16">
            <div>
              <p className="text-[15px] font-semibold text-[#FFC85C]">Free online tech courses</p>
              <h1 className={`${display} mt-3 text-[56px] font-extrabold leading-[0.92] tracking-tight sm:text-[80px]`}>
                Learn tech the way you already think.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#D6DCEC]">
                Hands-on courses from Forever Forward for teens and adults. Every lesson can be explained as plain steps, a
                story or a diagram, and told through a world you already know, like sports, nursing or trucking.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href={START}
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#F2A93B] px-6 text-lg font-bold text-[#0F1E45] hover:bg-[#FFC85C]"
                >
                  Start free
                  <ArrowUpRight className="h-5 w-5" aria-hidden />
                </Link>
                <a
                  href="#courses"
                  className="inline-flex min-h-12 items-center rounded-xl border border-white/30 px-6 text-lg font-semibold text-white hover:bg-white/10"
                >
                  See the courses
                </a>
              </div>
              <p className="mt-5 max-w-lg text-sm leading-relaxed text-[#B8C2DC]">
                Free for everyone. Ages 13 and up; if you&apos;re under 18, a parent or guardian says yes by email before you
                start.
              </p>
            </div>
            <div className="relative">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl ring-1 ring-white/10">
                <Image
                  src="/images/future/program-it-pathway.jpg"
                  alt="A man working through a lesson on his laptop at a library table"
                  fill
                  priority
                  sizes="(min-width: 1024px) 45vw, 100vw"
                  className="object-cover"
                />
              </div>
              <p className="absolute -bottom-5 left-5 right-5 rounded-xl bg-[#F5F7FC] ff-light px-4 py-3 text-[15px] font-semibold text-[#0F1E45] shadow-lg sm:left-auto sm:max-w-xs">
                Learn from home, a library or a class at your organization.
              </p>
            </div>
          </div>
        </section>

        {/* The lesson engine, working */}
        <section className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
          <div>
            <h2 className={`${display} text-5xl font-extrabold leading-[0.95] tracking-tight sm:text-6xl`}>
              One idea, four ways.
            </h2>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-[#33405F]">
              Stuck on a lesson? Ask for it another way. It teaches the same thing every time, in the shape that makes sense to
              you. Try it here.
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

        {/* Courses */}
        <section id="courses" className="scroll-mt-6 border-t border-[#D5DBEA] bg-[#ECEFF7] ff-light">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className={`${display} text-5xl font-extrabold leading-[0.95] tracking-tight sm:text-6xl`}>The courses</h2>
              <p className="max-w-md text-[15px] leading-relaxed text-[#33405F]">
                Each one has hands-on labs, a check at the start and the end so you can see what you learned, and a plan you
                keep.
              </p>
            </div>
            <ul className={`mt-10 grid gap-6 sm:grid-cols-2 ${courses.length > 2 ? "lg:grid-cols-3" : ""}`}>
              {courses.map((c) => (
                <CourseCard key={c.offeringId} c={c} syllabus={syllabusFor(c)} startHref={orgPath(c.orgSlug, "join")} showOrg={!c.isHost} />
              ))}
            </ul>
          </div>
        </section>

        {/* Organizations */}
        <section className="mx-auto max-w-6xl px-5 py-20 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
              <Image
                src="/images/programs/ff-orientation.jpg"
                alt="A facilitator sketching a diagram on a whiteboard for a room of adult learners"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
            <div>
              <h2 className={`${display} text-5xl font-extrabold leading-[0.95] tracking-tight sm:text-6xl`}>
                Run it as a class with your people.
              </h2>
              <p className="mt-5 text-[17px] leading-relaxed text-[#33405F]">
                Churches, schools, job centers and community groups can teach these courses under their own name, at no cost.
                You bring the room and the people. We bring the rest.
              </p>
              <ul className="mt-6 space-y-3 text-[16px] text-[#1B2D5C]">
                {[
                  "Your own member site with your logo and colors",
                  "A facilitator guide, session plans and printable worksheets",
                  "Reports for your funders: hours, skills gained and completions",
                ].map((line) => (
                  <li key={line} className="flex gap-3">
                    <span aria-hidden className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#F2A93B]" />
                    {line}
                  </li>
                ))}
              </ul>
              <Link
                href="/network/join-the-network"
                className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0F1E45] ff-dark px-6 font-bold text-white ff-dark hover:bg-[#1B2D5C]"
              >
                Bring it to your organization
                <ArrowUpRight className="h-5 w-5" aria-hidden />
              </Link>
            </div>
          </div>

          {partners.length > 0 && (
            <div className="mt-20">
              <h3 className="text-xl font-bold tracking-tight">Organizations on the network</h3>
              <p className="mt-1.5 text-[15px] text-[var(--ff-muted)]">
                Members of these organizations sign up and sign in on their organization&apos;s page.
              </p>
              <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {partners.map((org) => (
                  <li key={org.id} style={orgThemeVars(org) as React.CSSProperties}>
                    <Link
                      href={orgPath(org.slug)}
                      className="group flex h-full items-center gap-4 rounded-xl border border-[#D5DBEA] bg-white ff-light p-4 ff-light hover:border-[#0F1E45]/40"
                    >
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[var(--org-primary)]">
                        <OrgMark org={org} size={36} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{org.name}</span>
                        {org.tagline && <span className="mt-0.5 line-clamp-2 block text-sm text-[var(--ff-muted)]">{org.tagline}</span>}
                      </span>
                      <ArrowUpRight className="h-4 w-4 shrink-0 opacity-50 group-hover:opacity-100" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </main>

      <NetworkFooter />
    </div>
  );
}
