import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ExperienceCards } from "@/components/experiences/cards";
import { NeighborhoodBlock } from "@/components/home/block";
import { BlockPlaces } from "@/components/home/places";
import { ClosingAsk } from "@/components/site/page-parts";
import { WhatsNext, getNextEvent } from "@/components/home/whats-next";
import { phaseAt } from "@/lib/block/sun";
import { PUBLISHED_WORK } from "@/lib/data/work";
import { MISSION } from "@/lib/constants";
import { pageMetadata } from "@/lib/seo/pages";
import { JsonLd, generateOrganizationSchema } from "@/lib/seo/jsonld";

// The "What's next" strip reads the events calendar; refresh it every 30 minutes.
export const revalidate = 1800;

export const metadata: Metadata = pageMetadata("/");

const FEATURED_WORK = ["a-new-day-foundation", "eves-garden-of-wellness", "carson-arts-foundation"];

// The hero's "start here" doors: one click for each kind of visitor.
const START_HERE = [
  { label: "a parent", href: "/families" },
  { label: "a teen", href: "/lula" },
  { label: "a dad", href: "/network/courses/father-forward-project" },
  { label: "coming home", href: "/reentry" },
  { label: "with a school or organization", href: "/get-started?for=organization" },
  { label: "a donor", href: "/get-involved/donate" },
  { label: "a funder", href: "/for-funders" },
] as const;

const LINK = "font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4 hover:decoration-[#0F1E45]";

export default async function HomePage() {
  // The movie screen in the neighborhood shows the next event, when there is one.
  const nextEvent = await getNextEvent();
  const screenEvent = nextEvent
    ? {
        title: nextEvent.title,
        when: new Intl.DateTimeFormat("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          timeZone: nextEvent.timezone || "America/Los_Angeles",
        }).format(new Date(nextEvent.start_datetime)),
      }
    : null;
  const work = FEATURED_WORK.map((slug) => PUBLISHED_WORK.find((w) => w.slug === slug)).filter((w) => w !== undefined);

  return (
    <>
      {/* Who Forever Forward is, for search engines */}
      <JsonLd data={generateOrganizationSchema()} />
      {/* Hero: the headline paints first; the block draws under it */}
      <section className="relative overflow-hidden bg-[#0F1E45] ff-dark pb-12 pt-28 sm:pt-36">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:items-end">
            <h1 className="text-[2.6rem] font-extrabold leading-[0.98] tracking-tight text-[#F5F7FC] sm:text-6xl lg:text-7xl">
              <span className="mb-4 block text-balance text-base font-semibold leading-snug tracking-normal text-[#FFC85C] sm:text-lg">
                Free tech classes, career training and family nights in LA
              </span>
              The future belongs to <span className="text-[#F2A93B]">our community.</span>
            </h1>
            <div>
              <p className="text-lg leading-relaxed text-[#B8C2DC]">
                Take a laptop apart. Practice a tech job on a headset. Bring the kids to movie night. It&apos;s free, and
                you don&apos;t need experience.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link
                  href="/get-started"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#F2A93B] px-6 font-semibold text-[#0F1E45] hover:bg-[#FFC85C]"
                >
                  Get started <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link href="/programs" className="inline-flex min-h-11 items-center font-semibold text-[#F5F7FC] underline decoration-[#F2A93B] decoration-2 underline-offset-4 hover:text-[#FFC85C]">
                  See all programs
                </Link>
              </div>
              {/* One click to the right door for each kind of visitor */}
              <nav aria-label="Start here" className="mt-5">
                <p className="text-sm font-semibold text-[#F5F7FC]">Or start here. I&apos;m&hellip;</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {START_HERE.map((s) => (
                    <li key={s.href}>
                      <Link
                        href={s.href}
                        className="inline-flex min-h-11 items-center rounded-full border border-[#B8C2DC]/50 px-4 text-sm font-semibold text-[#F5F7FC] hover:border-[#F2A93B] hover:text-[#FFC85C]"
                      >
                        {s.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          </div>
          <div className="mt-10 sm:mt-12">
            <NeighborhoodBlock serverPhase={phaseAt(new Date())} next={screenEvent} />
          </div>
        </div>
      </section>

      <WhatsNext />

      {/* The five things, in the same order as the lit places */}
      <section aria-labelledby="what-we-do" className="bg-[#F5F7FC] ff-light py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr] lg:items-end">
            <h2 id="what-we-do" className="text-3xl font-extrabold tracking-tight text-[#0F1E45] sm:text-5xl">
              One block, five ways in.
            </h2>
            <p className="max-w-xl text-lg leading-relaxed text-[#4A5677]">
              Pick the one that fits you today. You can always come back for the others.
            </p>
          </div>
          <BlockPlaces />
          <div className="mt-6 flex flex-col gap-4 rounded-3xl bg-[#0F1E45] ff-dark p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <p className="max-w-xl text-lg leading-relaxed text-[#B8C2DC]">
              <span className="block text-2xl font-extrabold tracking-tight text-[#F5F7FC]">Try a job simulator right now.</span>
              It opens in your browser. Free, with no sign-up.
            </p>
            <Link
              href="/network/courses/father-forward-project#sample"
              className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-xl bg-[#F2A93B] px-6 font-semibold text-[#0F1E45] hover:bg-[#FFC85C]"
            >
              Open the lab
            </Link>
          </div>
        </div>
      </section>

      {/* Programs we carry out to schools and organizations */}
      <section aria-labelledby="bring-it" className="bg-[#ECEFF7] ff-light py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 id="bring-it" className="text-3xl font-extrabold tracking-tight text-[#0F1E45] sm:text-5xl">
                We bring it to you.
              </h2>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-[#4A5677]">
                For schools and organizations. We carry in the equipment, set up the room and run it.
              </p>
            </div>
            <Link href="/experiences" className={`${LINK} shrink-0`}>
              How a visit works
            </Link>
          </div>
          <div className="mt-10">
            <ExperienceCards />
          </div>
        </div>
      </section>

      {/* Proof: organizations we're already building with */}
      <section aria-labelledby="our-work" className="bg-white ff-light py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h2 id="our-work" className="max-w-2xl text-3xl font-extrabold tracking-tight text-[#0F1E45] sm:text-4xl">
              Already building with organizations around LA.
            </h2>
            <Link href="/our-work" className={LINK}>
              See all our work
            </Link>
          </div>
          <ul className="mt-10 grid gap-8 md:grid-cols-3">
            {work.map((w) => (
              <li key={w.slug} className="border-t-2 border-[#0F1E45] pt-5">
                <h3 className="text-lg font-extrabold text-[#0F1E45]">{w.org}</h3>
                <p className="mt-1 text-sm text-[#4A5677]">{w.where}</p>
                <p className="mt-3 leading-relaxed text-[#0F1E45]">{w.did.join(" ")}</p>
                <p className="mt-3 text-sm leading-relaxed text-[#4A5677]">{w.changed}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Free tools we built */}
      <section aria-labelledby="tools" className="bg-[#0F1E45] ff-dark py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:px-8">
          <div>
            <h2 id="tools" className="text-3xl font-extrabold tracking-tight text-[#F5F7FC] sm:text-5xl">
              Marigold reads your child&apos;s IEP with you.
            </h2>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-[#B8C2DC]">
              Upload the plan your school gave you. Marigold explains it in plain language: what services your child
              gets, how often, and what to ask at the next meeting. Free, always.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/programs/marigold"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#F2A93B] px-6 font-semibold text-[#0F1E45] hover:bg-[#FFC85C]"
              >
                Meet Marigold <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
            <p className="mt-4 text-sm text-[#B8C2DC]">It explains; it isn&apos;t legal or educational advice.</p>
          </div>
          {/* An example of what Marigold shows, drawn in markup (not a screenshot) */}
          <figure className="rounded-2xl border border-[#33447A] bg-[#0A1533] ff-dark p-5 sm:p-6">
            <figcaption className="text-xs font-semibold text-[#B8C2DC]">Example of a plain-language summary</figcaption>
            <dl className="mt-4 divide-y divide-[#1B2D5C]">
              {[
                ["Speech therapy", "30 minutes, twice a week, in a small group."],
                ["Reading goal", "Read a short grade-level passage and retell it in order."],
                ["Ask at the meeting", "How will you measure progress, and when will I see it?"],
              ].map(([k, v]) => (
                <div key={k} className="py-3">
                  <dt className="font-semibold text-[#FFC85C]">{k}</dt>
                  <dd className="mt-1 text-[#F5F7FC]">{v}</dd>
                </div>
              ))}
            </dl>
          </figure>
        </div>
      </section>

      {/* Two open doors: coming home, and working here */}
      <section aria-label="Reentry and working with us" className="bg-white ff-light py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-6 md:grid-cols-2 lg:gap-14 lg:px-8">
          <div className="border-t-4 border-[#F2A93B] pt-6">
            <h2 className="text-3xl font-extrabold tracking-tight text-[#0F1E45]">Coming home from jail or prison?</h2>
            <p className="mt-3 text-lg leading-relaxed text-[#4A5677]">
              There&apos;s a seat for you. Free classes, practice for real jobs, and a case manager to help you plan. We don&apos;t ask about your record.
            </p>
            <Link href="/reentry" className={`mt-5 inline-block ${LINK}`}>
              Start here
            </Link>
          </div>
          <div className="border-t-4 border-[#0F1E45] pt-6">
            <h2 className="text-3xl font-extrabold tracking-tight text-[#0F1E45]">Good with people? Work with us.</h2>
            <p className="mt-3 text-lg leading-relaxed text-[#4A5677]">
              We&apos;re looking for LULA Educators to tutor kids, trainers to teach our classes, and case workers to help people plan.
            </p>
            <Link href="/work-with-us" className={`mt-5 inline-block ${LINK}`}>
              See the roles
            </Link>
          </div>
        </div>
      </section>

      {/* TJ's own words (MISSION.founderNote) */}
      <section aria-labelledby="founder" className="bg-[#F5F7FC] ff-light py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 sm:px-6 md:grid-cols-[14rem_1fr] lg:px-8">
          <div className="relative aspect-square w-full max-w-[14rem] overflow-hidden rounded-3xl bg-[#ECEFF7] ff-light">
            <Image
              src="/images/brand/founderpic.jpg"
              alt="Thomas TJ Wilform, founder of Forever Forward, smiling in a playground selfie with two kids"
              fill
              sizes="14rem"
              className="object-cover"
            />
          </div>
          <div>
            <h2 id="founder" className="sr-only">
              From our founder
            </h2>
            <blockquote>
              <p className="max-w-3xl text-2xl font-extrabold leading-snug tracking-tight text-[#0F1E45] sm:text-3xl">
                &ldquo;{MISSION.founderNote}&rdquo;
              </p>
              <footer className="mt-4 text-[#4A5677]">
                Thomas &ldquo;TJ&rdquo; Wilform, founder. <span className="font-semibold text-[#0F1E45]">{MISSION.mantra}</span>
              </footer>
            </blockquote>
            <Link href="/about" className={`mt-5 inline-block ${LINK}`}>
              How Forever Forward started
            </Link>
          </div>
        </div>
      </section>

      <ClosingAsk
        title="Pull up a chair."
        body="Tell us who you're here for, and we'll show you where to start."
        action={{ href: "/get-started", label: "Get started" }}
        other={{ href: "/get-involved/donate", label: "Donate" }}
      />
    </>
  );
}
