// The Learning Network's front door, for people who want to take a Forever
// Forward course. In order: what it is, what's coming up (open classes, then
// the next enrollments we're marketing), joining the network to hear first
// (with the self-paced courses members get in between), a taste of what else
// is on the way, Proving Ground, and a short way in for organizations.
//
// Deliberately not here: the whole catalog (it's on /network/courses, and in
// full for partners on /network/join-the-network), and the partner details.

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Bell, CalendarDays, Clock, MapPin, Sparkles, Users } from "lucide-react";
import { getOpenClasses, type OpenClass } from "@/lib/network/open-classes";
import { orgPath } from "@/lib/network/constants";
import { ffDisplay } from "@/lib/network/fonts";
import { FirstNoticeForm } from "@/components/network/first-notice-form";
import { LabGallery } from "@/components/network/lab-gallery";
import { NetworkFooter, NetworkHeader } from "@/components/network/public-chrome";
import { SELF_SIGNUP_OPEN } from "@/lib/signup";
import {
  LEARNING_NETWORK,
  MORE_ON_THE_WAY,
  PROVING_GROUND,
  SELF_PACED_PICKS,
  UPCOMING_ENROLLMENTS,
  adultCatalog,
} from "@/lib/data/learning-network";
import { pageMetadata } from "@/lib/seo/pages";

export const dynamic = "force-dynamic";
export const metadata: Metadata = pageMetadata("/network");

const adultCourse = (slug: string) => adultCatalog().find((c) => c.slug === slug);

const display = "font-[family-name:var(--font-ff-display)]";
const eyebrow = "text-[13px] font-bold uppercase tracking-[0.16em]";

/** "Starts Jan 10" / "Running now, through Mar 2" / "Dates coming soon". */
function classWhen(c: Pick<OpenClass, "startsOn" | "endsOn" | "running">): string {
  const fmt = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  if (c.running) return c.endsOn ? `Running now, through ${fmt(c.endsOn)}` : "Running now";
  if (c.startsOn) return `Starts ${fmt(c.startsOn)}`;
  return "Dates coming soon";
}

export default async function NetworkHomePage({ searchParams }: { searchParams: Promise<{ interest?: string }> }) {
  const [openClasses, { interest }] = await Promise.all([getOpenClasses(), searchParams]);
  const selfPaced = SELF_PACED_PICKS.map(adultCourse).filter((c) => !!c);
  const onTheWay = MORE_ON_THE_WAY.map(adultCourse).filter((c) => !!c);

  return (
    <div className={`${ffDisplay.variable} bg-[#F5F7FC] ff-light`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold">
        Skip to content
      </a>
      <NetworkHeader />

      <main id="main">
        {/* Hero */}
        <section className="relative overflow-hidden bg-[#0F1E45] ff-dark text-white">
          <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 h-[36rem] w-[36rem] rounded-full bg-[radial-gradient(circle,rgba(255,200,92,0.22),transparent_65%)]" />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)]"
          />
          <div className="relative mx-auto grid max-w-6xl gap-12 px-5 pb-20 pt-14 sm:px-6 lg:grid-cols-[1fr_1fr] lg:items-center lg:pb-28 lg:pt-20">
            <div>
              {/* The eyebrow is part of the H1, so the heading carries the search phrase. */}
              <h1>
                <span className={`${eyebrow} block font-sans [font-stretch:100%] text-[#FFC85C]`}>{LEARNING_NETWORK.name} · Free classes in Los Angeles</span>
                <span className={`${display} mt-4 block text-[52px] font-extrabold leading-[0.95] tracking-tight sm:text-[76px]`}>
                  Learn it <span className="text-[#FFC85C]">together.</span>
                </span>
              </h1>
              <p className="mt-6 max-w-md text-lg leading-relaxed text-[#D6DCEC]">
                Hands-on classes for young adults and adults, taught in person around LA. Run a data center, bring a
                business back online, make a plan for your money. Free for everyone in the class.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a href="#join" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#F2A93B] px-6 text-lg font-bold text-[#0F1E45] hover:bg-[#FFC85C]">
                  Join the network
                </a>
                <a href="#upcoming" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/30 px-6 text-lg font-semibold text-white hover:bg-white/10">
                  What&apos;s coming up
                  <ArrowRight className="h-5 w-5" aria-hidden />
                </a>
              </div>
              <p className="mt-6 text-sm text-[#B8C2DC]">
                Already in a class?{" "}
                <Link href={orgPath("forever-forward", "sign-in")} className="font-semibold text-white underline underline-offset-4">
                  Sign in
                </Link>
                . Here for a kid or a teen?{" "}
                <Link href="/families" className="font-semibold text-white underline underline-offset-4">
                  Go to Lula
                </Link>
                .
              </p>
            </div>

            <div className="relative lg:pl-6">
              <div className="relative aspect-[4/3] overflow-hidden rounded-3xl ring-1 ring-white/10">
                <Image
                  src="/images/programs/ff-orientation.jpg"
                  alt="A facilitator sketching a diagram on a whiteboard for a room of adult learners"
                  fill
                  priority
                  sizes="(min-width: 1024px) 45vw, 100vw"
                  className="object-cover"
                />
              </div>
              {/* A real lab, floating over the room: the class and the simulator, together. */}
              <figure className="absolute -bottom-8 -left-2 w-[58%] overflow-hidden rounded-2xl bg-[#0A1533] shadow-[0_24px_60px_-12px_rgba(0,0,0,0.6)] ring-1 ring-white/15 sm:-left-6">
                <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2">
                  <span className="h-2 w-2 rounded-full bg-white/25" />
                  <span className="h-2 w-2 rounded-full bg-white/25" />
                  <span className="h-2 w-2 rounded-full bg-[#F2A93B]" />
                  <span className="ml-2 truncate text-[11px] font-semibold text-[#B8C2DC]">Proving Ground · Data center</span>
                </div>
                <div className="relative aspect-[3/2]">
                  <Image src="/images/network/labs/data-center.jpg" alt="" fill sizes="300px" className="object-cover" />
                </div>
              </figure>
            </div>
          </div>
        </section>

        {/* Coming up */}
        <section id="upcoming" className="relative mx-auto max-w-6xl scroll-mt-6 px-5 pb-8 pt-24 sm:px-6">
          {/* Older links (and course text stored in the database) point at #classes. */}
          <span id="classes" className="absolute top-0 scroll-mt-6" aria-hidden />
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={`${eyebrow} text-[#2B4C9B]`}>In person, around LA</p>
              <h2 className={`${display} mt-2 text-5xl font-extrabold leading-[1] tracking-tight sm:text-6xl`}>Classes coming up</h2>
            </div>
            <p className="max-w-sm text-[15px] leading-relaxed text-[#33405F]">
              Enrollment opens a few times a year, as each class is funded. Members hear first, before we post the dates.
            </p>
          </div>

          {openClasses.length > 0 && (
            <div className="mt-10">
              <h3 className="flex items-center gap-2 text-lg font-bold">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#2E9E5B] opacity-60 motion-reduce:hidden" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#2E9E5B]" />
                </span>
                Open now
              </h3>
              <ul className="mt-4 grid gap-4 md:grid-cols-2">
                {openClasses.map((c) => (
                  <li key={c.id} className="flex flex-col rounded-2xl border border-[#D5DBEA] bg-white ff-light p-5 sm:p-6">
                    <p className="text-sm text-[#4A5677]">{c.audience}</p>
                    <p className="mt-1 text-xl font-bold leading-snug">{c.courseTitle}</p>
                    <p className="text-[15px] text-[#33405F]">{c.name}</p>
                    <div className="mt-4 space-y-1.5 text-sm text-[#33405F]">
                      <p className="flex gap-2">
                        <CalendarDays className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                        {classWhen(c)}
                        {c.scheduleNote ? ` · ${c.scheduleNote}` : ""}
                      </p>
                      <p className="flex gap-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                        {c.isHost ? "Taught by Forever Forward" : `At ${c.orgName}, a network partner`}
                      </p>
                    </div>
                    <Link
                      href={c.joinHref}
                      className="mt-5 inline-flex min-h-11 w-fit items-center gap-1.5 rounded-lg bg-[#0F1E45] ff-dark px-4 text-sm font-semibold text-white hover:bg-[#1B2D5C]"
                    >
                      {SELF_SIGNUP_OPEN ? "Join this class" : "Ask to join"}
                      <ArrowUpRight className="h-4 w-4" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* One course gets a wide card; two or more share the row. */}
          <ul className={UPCOMING_ENROLLMENTS.length > 1 ? "mt-10 grid gap-5 md:grid-cols-2" : "mt-10"}>
            {UPCOMING_ENROLLMENTS.map((c) => (
              <li
                key={c.slug}
                className={`group flex flex-col overflow-hidden rounded-3xl border border-[#D5DBEA] bg-white ff-light shadow-[0_1px_0_rgba(15,30,69,0.04)] transition-shadow hover:shadow-[0_18px_40px_-18px_rgba(15,30,69,0.35)] ${UPCOMING_ENROLLMENTS.length > 1 ? "" : "md:grid md:grid-cols-2"}`}
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-[#E4E9F4]">
                  <Image
                    src={c.image}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 50vw, 100vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none"
                  />
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#0F1E45]/90 ff-dark px-3 py-1 text-xs font-bold text-white">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#FFC85C]" />
                    Enrollment opens soon
                  </span>
                  {c.isNew && (
                    <span className="absolute right-3 top-3 rounded-full bg-[#F2A93B] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#0F1E45]">
                      New
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5 sm:p-8">
                  <h3 className={`${display} text-[26px] font-extrabold leading-tight tracking-tight lg:text-[32px]`}>{c.name}</h3>
                  <p className="mt-2 flex-1 text-[15px] leading-relaxed text-[#33405F]">{c.line}</p>
                  <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#4A5677]">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-4 w-4" aria-hidden />
                      {c.who}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-4 w-4" aria-hidden />
                      {c.length}
                    </span>
                  </p>
                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E4E9F4] pt-5">
                    <Link
                      href={`/network?interest=${c.slug}#join`}
                      scroll={false}
                      className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#0F1E45] ff-dark px-4 text-sm font-semibold text-white hover:bg-[#1B2D5C]"
                    >
                      <Bell className="h-4 w-4" aria-hidden />
                      Tell me first
                      <span className="sr-only">: {c.name}</span>
                    </Link>
                    {c.href && (
                      <Link href={c.href} className="text-sm font-semibold underline decoration-[#F2A93B] decoration-2 underline-offset-4">
                        What&apos;s in it
                        <span className="sr-only">: {c.name}</span>
                      </Link>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Join the network */}
        <section id="join" className="scroll-mt-6 px-3 py-20 sm:px-4">
          <div className="relative mx-auto max-w-[76rem] overflow-hidden rounded-[2rem] bg-[#0F1E45] ff-dark text-white">
            <Image src="/images/network/kitchen-table.jpg" alt="" fill sizes="100vw" className="object-cover opacity-30" />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-[#0F1E45] via-[#0F1E45]/90 to-[#0F1E45]/60" />
            <div className="relative grid gap-12 px-6 py-14 sm:px-10 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:px-14 lg:py-20">
              <div>
                <p className={`${eyebrow} text-[#FFC85C]`}>Membership · Free</p>
                <h2 className={`${display} mt-3 text-5xl font-extrabold leading-[1] tracking-tight sm:text-6xl`}>Join the network.</h2>
                <ul className="mt-8 space-y-6">
                  <li className="flex gap-4">
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F2A93B] text-[#0F1E45]">
                      <Bell className="h-5 w-5" aria-hidden />
                    </span>
                    <div>
                      <p className="text-lg font-bold">Hear first</p>
                      <p className="mt-0.5 text-[15px] leading-relaxed text-[#D6DCEC]">Enrollment dates in your inbox before anyone else sees them.</p>
                    </div>
                  </li>
                  <li className="flex gap-4">
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#FFC85C] ring-1 ring-white/15">
                      <Sparkles className="h-5 w-5" aria-hidden />
                    </span>
                    <div>
                      <p className="text-lg font-bold">Self-paced, in between</p>
                      <p className="mt-0.5 text-[15px] leading-relaxed text-[#D6DCEC]">
                        Short courses you finish in one sitting, the night you need them. Members get them first:
                      </p>
                      <ul className="mt-3 flex flex-wrap gap-2">
                        {selfPaced.map((c) => (
                          <li key={c.slug} className="rounded-full border border-white/20 bg-white/[0.06] px-3 py-1 text-sm font-semibold">
                            {c.name}
                            <span className="ml-1.5 font-normal text-[#B8C2DC]">{c.length.replace(/^About /, "").replace(/,.*/, "")}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </li>
                  <li className="flex gap-4">
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#FFC85C] ring-1 ring-white/15">
                      <CalendarDays className="h-5 w-5" aria-hidden />
                    </span>
                    <div>
                      <p className="text-lg font-bold">More than tech</p>
                      <p className="mt-0.5 text-[15px] leading-relaxed text-[#D6DCEC]">
                        Courses on money, family, health and work are on the way, from your first job to retirement.
                      </p>
                    </div>
                  </li>
                </ul>
              </div>
              <FirstNoticeForm key={interest ?? "none"} initialInterest={interest} />
            </div>
          </div>
        </section>

        {/* More on the way (#catalog and #coming-soon are older links' targets) */}
        <section id="catalog" className="relative mx-auto max-w-6xl scroll-mt-6 px-5 pb-24 sm:px-6">
          <span id="coming-soon" className="absolute top-0 scroll-mt-6" aria-hidden />
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={`${eyebrow} text-[#2B4C9B]`}>In the works</p>
              <h2 className={`${display} mt-2 text-5xl font-extrabold leading-[1] tracking-tight sm:text-6xl`}>More on the way</h2>
            </div>
            <Link
              href="/network/courses"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#0F1E45]/20 bg-white ff-light px-5 font-semibold hover:border-[#0F1E45]/50"
            >
              See the full catalog
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <ul className="mt-10 grid gap-px overflow-hidden rounded-3xl border border-[#D5DBEA] bg-[#D5DBEA] sm:grid-cols-2 lg:grid-cols-3">
            {onTheWay.map((c) => (
              <li key={c.slug} className="bg-white ff-light p-6">
                <p className="text-xs font-bold uppercase tracking-wider text-[#8A5A0F]">{c.format === "led" ? "Class" : "Self-paced"}</p>
                <p className={`${display} mt-2 text-2xl font-extrabold tracking-tight`}>{c.name}</p>
                <p className="mt-1 text-sm text-[#4A5677]">{c.who}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Proving Ground */}
        <section id="proving-ground" className="relative scroll-mt-6 overflow-hidden bg-[#0A1533] ff-dark text-white">
          <div aria-hidden className="pointer-events-none absolute -left-32 top-0 h-[30rem] w-[30rem] rounded-full bg-[radial-gradient(circle,rgba(255,200,92,0.14),transparent_65%)]" />
          <div className="relative mx-auto max-w-6xl px-5 py-24 sm:px-6">
            <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
              <div>
                <p className={`${eyebrow} text-[#FFC85C]`}>Inside every course</p>
                <h2 className={`${display} mt-2 text-5xl font-extrabold leading-[1] tracking-tight sm:text-7xl`}>{PROVING_GROUND.name}</h2>
                <p className="mt-4 max-w-xl text-lg leading-relaxed text-[#D6DCEC]">
                  {PROVING_GROUND.tagline} Keep a data center up through a power cut, build a gaming PC, bring a dead
                  office network back online. Real labs, your own hands, and mistakes are safe.
                </p>
              </div>
              <Link
                href={PROVING_GROUND.href}
                className="inline-flex min-h-12 w-fit items-center gap-2 rounded-xl border border-white/25 px-5 font-semibold hover:bg-white/10"
              >
                Step inside
                <span className="sr-only"> Proving Ground</span>
                <ArrowUpRight className="h-5 w-5" aria-hidden />
              </Link>
            </div>
            <LabGallery className="mt-12" />
            <p className="mt-6 text-sm text-[#9AA6C4]">
              Real screens from the labs. In class, the data center also runs on Meta Quest 3 headsets, and simulators for the
              trades are being built.
            </p>
          </div>
        </section>

        {/* Organizations */}
        <section className="mx-auto max-w-6xl px-5 py-24 sm:px-6">
          <div className="grid overflow-hidden rounded-[2rem] border border-[#D5DBEA] bg-white ff-light lg:grid-cols-[1.05fr_1fr]">
            <div className="relative min-h-64 lg:min-h-full">
              <Image
                src="/images/network/partner-classroom.jpg"
                alt="A community center classroom set up for class: rows of laptops facing a screen, Quest headsets ready at the front"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
            <div className="p-8 sm:p-12">
              <p className={`${eyebrow} text-[#2B4C9B]`}>For organizations</p>
              <h2 className={`${display} mt-2 text-4xl font-extrabold leading-[1] tracking-tight sm:text-5xl`}>Run it at your place.</h2>
              <p className="mt-5 text-[17px] leading-relaxed text-[#33405F]">
                Churches, schools and community groups can run their own branded Learning Network. We train your
                instructors, hand you every session, bring Proving Ground, and lend laptops and headsets. We quote it
                privately, and your learners never pay.
              </p>
              <Link
                href={LEARNING_NETWORK.partnerHref}
                className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0F1E45] ff-dark px-6 font-bold text-white hover:bg-[#1B2D5C]"
              >
                Become a partner
                <ArrowUpRight className="h-5 w-5" aria-hidden />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <NetworkFooter />
    </div>
  );
}
