// Everything Forever Forward runs, on one page, sorted by who it's for.
// Courses live in the Learning Network and LULA; this page points to them.

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ExperienceCards } from "@/components/experiences/cards";
import { ProgramFinder } from "@/components/programs/program-finder";
import { LinkRows, PhotoDoor } from "@/components/site/doors";
import { ClosingAsk, GoldLink, H2, H2_LIGHT, HeroPhoto, NavyLink, PageHero, StepList, TEXT_LINK, TEXT_LINK_LIGHT, WRAP } from "@/components/site/page-parts";
import { EVENT_SERIES, FUTURE_TECH } from "@/lib/constants";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/programs");

const JUMPS = [
  { href: "#making-moments", label: "A night out together" },
  { href: "#stories-from-my-future", label: "Something for my kids" },
  { href: "#future-tech", label: "Try new tech" },
  { href: "#for-parents", label: "Help as a parent" },
  { href: "#learning-network", label: "A class or a new job" },
  { href: "#tech-for-organizations", label: "Something for my organization" },
];

const STORY_STEPS = [
  { title: "Dream it", body: "Kids invent a hero and a world, with a mentor beside them." },
  { title: "Write it", body: "They write the story in their own words, with an AI writing partner." },
  { title: "Draw it", body: "They sketch the hero: the cape, the shoes, the whole look." },
  { title: "Hold it", body: "The hero comes off a 3D printer, and it goes home with them." },
];

const PARENTS = [
  { href: "/programs/marigold", image: "/images/programs/marigold-hero.jpg", who: "Parents of kids with an IEP", name: "Marigold", line: "Reads your child's IEP with you in plain language, and helps you know what to ask at the next meeting. Free, always." },
  { href: "/programs/commonground", image: "/images/programs/commonground-hero.jpg", who: "Parents raising kids from two homes", name: "CommonGround", line: "A partner app that cools down tense messages and keeps the schedule straight. Free to start." },
];

const ADULTS = [
  { href: "/network/courses/father-forward-project", name: "The Father Forward Project", line: "Six sessions on the tech around you, what IT work pays, and a plan for your family and your money. For fathers and other adults." },
  { href: "/proving-ground", name: "Proving Ground", line: "Job simulators for tech and the trades. Make your mistakes here first." },
  { href: "/reentry", name: "Coming home from jail or prison", line: "Classes, a case manager and family days. We don't ask about your record." },
  { href: "/network", name: "All classes in the Learning Network", line: "What's coming up, and how to hear first." },
];

const ORGS = [
  { href: "/network/join-the-network", name: "Teach our courses", line: "We train your staff, and you run the classes on your own member site." },
  { href: "/programs/tech-for-organizations", name: "Get tech help", line: "Bring us the one task that eats your week. We build the fix with your team." },
  { href: "/get-involved/partner", name: "Host a program or an event", line: "Your space and your people. We bring the rest." },
];

export default function ProgramsPage() {
  return (
    <>
      <PageHero
        title="Free programs for LA families."
        body="Movie nights, hair days, robots, classes that lead to better jobs. It's all free for the people who come, and you don't need experience for any of it."
        media={<HeroPhoto src="/images/community/future-tech-sessions.jpg" alt="Adults and kids on folding chairs listening to a presenter point at a drawing of a satellite" />}
      >
        <nav aria-label="Jump to a program" className="mt-8">
          <p className="font-semibold text-[#F5F7FC]">What are you looking for?</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {JUMPS.map((j) => (
              <li key={j.href}>
                <a href={j.href} className="inline-flex min-h-11 items-center rounded-full border border-[#B8C2DC]/50 px-4 text-sm font-semibold text-[#F5F7FC] hover:border-[#F2A93B] hover:text-[#FFC85C]">
                  {j.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </PageHero>

      <section id="not-sure" className="scroll-mt-20 bg-[#ECEFF7] py-10 ff-light sm:py-14" aria-label="Find your program">
        <div className={WRAP}>
          <ProgramFinder />
        </div>
      </section>

      <section id="making-moments" className="scroll-mt-20 bg-white py-16 ff-light sm:py-20" aria-labelledby="moments-title">
        <div className={WRAP}>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 id="moments-title" className={H2}>Making Moments</h2>
              <p className="mt-3 max-w-xl text-lg leading-relaxed text-[#4A5677]">Free nights out and days off for families, couples, dads and grown folks, all year long.</p>
            </div>
            <Link href="/events" className={`${TEXT_LINK} shrink-0`}>See what&apos;s coming up</Link>
          </div>
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {EVENT_SERIES.map((s) => (
              <li key={s.id}>
                <PhotoDoor href={s.href} image={s.image} who={s.audience} name={s.name} line={s.tagline} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="stories-from-my-future" className="scroll-mt-20 bg-[#F5F7FC] py-16 ff-light sm:py-20" aria-labelledby="stories-title">
        <div className={WRAP}>
          <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:items-center lg:gap-14">
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-[#DCE2EF]">
              <Image src="/images/programs/sfmf-character.jpg" alt="A child coloring a drawing of a caped superhero at a classroom desk" fill sizes="(min-width: 1024px) 30rem, 100vw" className="object-cover" />
            </div>
            <div>
              <h2 id="stories-title" className={H2}>Stories from My Future</h2>
              <p className="mt-3 max-w-xl text-lg leading-relaxed text-[#4A5677]">Kids 6 to 12 write a story, then hold its hero in their hands. They don&apos;t need to be strong readers. They need an imagination.</p>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                <NavyLink href="/programs/stories-from-my-future">See how it works</NavyLink>
                <Link href="/families" className={TEXT_LINK}>Everything for kids and families</Link>
              </div>
            </div>
          </div>
          <div className="mt-12">
            <StepList steps={STORY_STEPS} />
          </div>
        </div>
      </section>

      <section id="future-tech" className="scroll-mt-20 bg-[#0F1E45] py-16 ff-dark sm:py-20" aria-labelledby="future-title">
        <div className={`${WRAP} grid gap-10 lg:grid-cols-[1fr_1.4fr]`}>
          <div>
            <h2 id="future-title" className={H2_LIGHT}>Future Tech</h2>
            <p className="mt-3 max-w-xl text-lg leading-relaxed text-[#B8C2DC]">We bring the tools to churches, schools and community centers, show how they work, then hand them to you.</p>
            <p className="mt-4 max-w-xl leading-relaxed text-[#B8C2DC]">Come to a 90-minute session at any age. At 16 and up, go deeper in the eight-week lab.</p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              <GoldLink href="/programs/future-tech-sessions">Come to a session</GoldLink>
              <Link href="/programs/future-tech-lab" className={TEXT_LINK_LIGHT}>See the eight-week lab</Link>
            </div>
          </div>
          <dl className="grid gap-x-8 sm:grid-cols-2">
            {FUTURE_TECH.map((t) => (
              <div key={t.id} className="border-t border-[#33447A] py-4">
                <dt className="text-lg font-bold text-[#F5F7FC]">{t.name}</dt>
                <dd className="mt-1 leading-relaxed text-[#B8C2DC]">{t.learn}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="for-parents" className="scroll-mt-20 bg-white py-16 ff-light sm:py-20" aria-labelledby="parents-title">
        <div className={WRAP}>
          <h2 id="parents-title" className={H2}>Help for parents</h2>
          <ul className="mt-8 grid gap-5 md:grid-cols-2">
            {PARENTS.map((p) => (
              <li key={p.href}>
                <PhotoDoor {...p} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="learning-network" className="scroll-mt-20 bg-[#F5F7FC] py-16 ff-light sm:py-20" aria-labelledby="learn-title">
        <div className={`${WRAP} grid gap-8 lg:grid-cols-[1fr_1.6fr]`}>
          <div>
            <h2 id="learn-title" className={H2}>Classes for adults</h2>
            <p className="mt-4 text-lg leading-relaxed text-[#4A5677]">Taught in person by a real instructor, with job simulators built in. Free for everyone in the class.</p>
            <NavyLink href="/network#upcoming" className="mt-6">Find a class</NavyLink>
          </div>
          <LinkRows links={ADULTS} />
        </div>
      </section>

      <section id="tech-for-organizations" className="scroll-mt-20 bg-white py-16 ff-light sm:py-20" aria-labelledby="org-title">
        <div className={WRAP}>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 id="org-title" className={H2}>We bring it to schools and organizations</h2>
              <p className="mt-3 max-w-xl text-lg leading-relaxed text-[#4A5677]">We carry in the equipment, set up the room and run it.</p>
            </div>
            <Link href="/experiences" className={`${TEXT_LINK} shrink-0`}>How a visit works</Link>
          </div>
          <div className="mb-12 mt-8">
            <ExperienceCards />
          </div>
          <h3 className="mb-3 text-xl font-bold text-[#0F1E45]">More for organizations</h3>
          <LinkRows links={ORGS} />
        </div>
      </section>

      <ClosingAsk title="Still not sure? Just ask us." body="Tell us who you're here for, and we'll show you where to start." action={{ href: "/get-started", label: "Get started" }} other={{ href: "/contact", label: "Talk to a person" }} />
    </>
  );
}
