import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Rotate3d, Server, WandSparkles } from "lucide-react";
import { CtaBand } from "@/components/marketing/blocks";
import { NeighborhoodBlock } from "@/components/home/block";
import { BlockPlaces } from "@/components/home/places";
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
  { label: "a parent", href: "/events" },
  { label: "a teen", href: "/network/courses/tech-ready-youth" },
  { label: "a dad", href: "/network/courses/father-forward-project" },
  { label: "with an organization", href: "/get-involved/partner" },
  { label: "a donor", href: "/get-involved/donate" },
  { label: "a funder", href: "/for-funders" },
] as const;

// "See it in action": what the learning looks like, drawn in type and icons
// (there's no footage yet, so no stand-in screenshots).
const IN_ACTION = [
  {
    id: "headset",
    Icon: Server,
    kicker: "In class, on a headset",
    title: "Proving Ground",
    body: "A virtual data center on Meta Quest 3 headsets. Learners rack and cable servers, swap parts and fix problems, while their instructor starts each job and confirms the result from the class page.",
    chips: ["Power up the rack", "Cable the network", "Hardware swap"],
    href: "/proving-ground",
    cta: "How Proving Ground works",
  },
  {
    id: "lab",
    Icon: Rotate3d,
    kicker: "In your browser, right now",
    title: "A 3D lab you can try",
    body: "Try a Proving Ground job simulator from The Father Forward Project. It opens right in your browser, free, with no sign-up.",
    chips: ["Diagram view", "Show in 3D"],
    href: "/network/courses/father-forward-project#sample",
    cta: "Try the lab",
  },
  {
    id: "lessons",
    Icon: WandSparkles,
    kicker: "In every course",
    title: "Lessons explained your way",
    body: "The same lesson as plain steps, a story, a diagram, or through something you know, like sports or trucking. AI rewrites the wording; the facts stay the same.",
    chips: ["Plain steps", "A story", "A diagram", "Sports", "Trucking"],
    href: "/network",
    cta: "Try it on the Learning Network",
  },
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
              <span className="mb-4 block text-base font-semibold leading-snug tracking-normal text-[#FFC85C] sm:text-lg">
                Free tech classes, career training and family nights in South LA
              </span>
              The future belongs to <span className="text-[#F2A93B]">our community.</span>
            </h1>
            <div>
              <p className="text-lg leading-relaxed text-[#B8C2DC]">
                Take a laptop apart in a 3D lab. Practice an IT job on a headset. Bring the kids to movie night. We bring
                tomorrow&apos;s technology to the neighborhood and put it in your hands.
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
              Each building is a way in: a class, a better-paying career, a first look at new tech, help for your
              organization, or a night out with your people. Start with the one that fits you.
            </p>
          </div>
          <BlockPlaces />
        </div>
      </section>

      {/* See it in action: Proving Ground, a 3D lab, lessons your way */}
      <section aria-labelledby="in-action" className="relative overflow-hidden bg-[#0A1533] ff-dark py-16 sm:py-24">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #F2A93B 1px, transparent 1px), linear-gradient(to bottom, #F2A93B 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr] lg:items-end">
            <div>
              <p className="font-semibold text-[#FFC85C]">How people learn with us</p>
              <h2 id="in-action" className="mt-2 text-3xl font-extrabold tracking-tight text-[#F5F7FC] sm:text-5xl">
                See it in action.
              </h2>
            </div>
            <p className="max-w-xl text-lg leading-relaxed text-[#B8C2DC]">
              Hands-on from the first lesson: on a headset in class, in your browser at home, and in the words that make
              sense to you.
            </p>
          </div>
          <ul className="mt-10 grid gap-5 md:grid-cols-3">
            {IN_ACTION.map(({ id, Icon, kicker, title, body, chips, href, cta }) => (
              <li
                key={id}
                className="group relative flex flex-col rounded-2xl border border-[#33447A] bg-[#0F1E45] ff-dark p-6 transition-colors hover:border-[#F2A93B]/70"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#F2A93B]/40 bg-[#F2A93B]/10">
                    <Icon className="h-5 w-5 text-[#FFC85C]" aria-hidden />
                  </span>
                  <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#B8C2DC]">{kicker}</p>
                </div>
                <h3 className="mt-5 text-xl font-extrabold text-[#F5F7FC]">{title}</h3>
                <p className="mt-2 leading-relaxed text-[#B8C2DC]">{body}</p>
                <ul aria-label={`${title}: examples`} className="mt-5 flex flex-wrap gap-2">
                  {chips.map((c) => (
                    <li key={c} className="rounded-md border border-[#33447A] px-2.5 py-1 font-mono text-xs text-[#F5F7FC]">
                      {c}
                    </li>
                  ))}
                </ul>
                <Link
                  href={href}
                  className="mt-auto inline-flex min-h-11 items-center gap-1.5 pt-6 font-semibold text-[#F5F7FC] underline decoration-[#F2A93B] decoration-2 underline-offset-4 after:absolute after:inset-0 after:rounded-2xl"
                >
                  {cta} <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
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
            <p className="font-semibold text-[#FFC85C]">Free for parents</p>
            <h2 id="tools" className="mt-2 text-3xl font-extrabold tracking-tight text-[#F5F7FC] sm:text-5xl">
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
          <div className="lg:col-span-2">
            <div className="flex flex-col gap-3 rounded-2xl border border-[#33447A] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <p className="text-[#F5F7FC]">
                <span className="font-semibold text-[#FFC85C]">In development: Travis.</span>{" "}
                <span className="text-[#B8C2DC]">
                  An AI resource manager that will answer calls and match people to local help.
                </span>
              </p>
              <Link
                href="/about/travis"
                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 font-semibold text-[#F5F7FC] underline decoration-[#F2A93B] decoration-2 underline-offset-4"
              >
                Meet Travis <ArrowUpRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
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

      <CtaBand
        eyebrow="Your move"
        title="Pull up a chair."
        body="Find a program for you or your kids. Or give, and put someone else in the room where the future gets built."
        primary={{ href: "/programs", label: "Find your program" }}
        secondary={{ href: "/get-involved/donate", label: "Donate" }}
      />
    </>
  );
}
