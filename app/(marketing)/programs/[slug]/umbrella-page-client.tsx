"use client";

/**
 * Forever Forward — Umbrella page (Career Forward, Future Tech, Tech-Ready Youth).
 * An umbrella introduces the family of programs beneath it, then links out to
 * each one. Light-first: a dark image hero as the accent, then warm, utility-
 * forward sections that answer who it's for, what you get, and what to do next.
 */

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, BadgeCheck, ChevronRight } from "lucide-react";
import { CAREER_PATHWAYS, FUTURE_TECH } from "@/lib/constants";
import { LABS } from "@/lib/data/labs";
import { TryItLab } from "@/components/site/try-it-lab";
import { HeadsetPracticeNote } from "@/components/site/headset-practice-note";
import { FFIcon, isFFIconName } from "@/components/shared/ff-icons";
import {
  EASE,
  Eyebrow,
  SectionHeading,
  Reveal,
  PrimaryButton,
  SecondaryButton,
  OutcomeStrip,
  UtilityGrid,
  CtaBand,
  IconChip,
} from "@/components/marketing/blocks";
import type { OnlineCourseLink, UmbrellaDetail } from "@/lib/data/umbrellas";

/* ----------------------------------------------------------------------------
 * 1. Hero — the one dark accent
 * ------------------------------------------------------------------------- */

function UmbrellaHero({ umbrella }: { umbrella: UmbrellaDetail }) {
  return (
    <section className="relative overflow-hidden bg-[#0A1533] ff-dark">
      <Image
        src={umbrella.heroImage}
        alt={`${umbrella.name}: ${umbrella.tagline}`}
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
      <div
        className="absolute inset-0 bg-gradient-to-r from-[#0A1533] via-[#0A1533]/80 to-[#0A1533]/30"
        aria-hidden
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-[#0A1533]/90 via-transparent to-[#0A1533]/50"
        aria-hidden
      />

      <div className="relative mx-auto max-w-7xl px-5 pb-28 pt-32 sm:px-6 sm:pb-32 sm:pt-36 lg:px-8">
        <motion.nav
          aria-label="Breadcrumb"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-white/60">
            <li>
              <Link href="/programs" className="hover:text-[#FFC85C] transition-colors">
                Programs
              </Link>
            </li>
            <li aria-hidden>
              <ChevronRight className="h-3.5 w-3.5" />
            </li>
            <li aria-current="page" className="text-white/90">
              {umbrella.name}
            </li>
          </ol>
        </motion.nav>

        <motion.div
          className="mt-8"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
        >
          <Eyebrow light>
            {umbrella.kicker} · {umbrella.programs.length} Programs
          </Eyebrow>
        </motion.div>

        <motion.h1
          className="mt-5 max-w-4xl font-bold leading-[0.98] tracking-tight"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.18, ease: EASE }}
        >
          <span className="block text-5xl text-white sm:text-7xl lg:text-[5.5rem]">
            {umbrella.name}
          </span>
          <span className="mt-3 block text-2xl font-semibold text-transparent bg-clip-text bg-gradient-to-r from-[#F2A93B] via-[#FFC85C] to-[#F2A93B] sm:text-3xl lg:text-[2.5rem]">
            {umbrella.tagline}
          </span>
        </motion.h1>

        <motion.p
          className="mt-6 max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.32, ease: EASE }}
        >
          {umbrella.heroDescription}
        </motion.p>

        <motion.div
          className="mt-8 flex flex-col gap-3 sm:flex-row"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.45, ease: EASE }}
        >
          <PrimaryButton href="#programs">See the programs</PrimaryButton>
          <SecondaryButton href={`/get-involved/enroll?program=${umbrella.slug}`} light>
            I&rsquo;m interested
          </SecondaryButton>
        </motion.div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 2. Outcomes — lifted over the hero edge
 * ------------------------------------------------------------------------- */

function Outcomes({ umbrella }: { umbrella: UmbrellaDetail }) {
  return (
    <section className="relative bg-[#F5F7FC] ff-light">
      <div className="relative z-10 mx-auto -mt-16 max-w-6xl px-5 sm:px-6 lg:px-8">
        <Reveal>
          <OutcomeStrip
            items={umbrella.outcomes}
            className="bg-white ff-light shadow-[0_24px_60px_rgba(15,30,69,0.10)]"
          />
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 3. Overview — the story
 * ------------------------------------------------------------------------- */

function Overview({ umbrella }: { umbrella: UmbrellaDetail }) {
  const [lead, ...rest] = umbrella.overview;
  return (
    <section className="relative bg-[#F5F7FC] ff-light py-20 sm:py-28">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:px-8">
        <Reveal>
          <Eyebrow>Why {umbrella.name}</Eyebrow>
          {lead && (
            <p className="mt-5 text-xl font-medium leading-[1.45] tracking-tight text-[#0F1E45] sm:text-2xl lg:text-[1.65rem]">
              {lead}
            </p>
          )}
        </Reveal>
        {rest.length > 0 && (
          <div className="space-y-5 lg:pt-10">
            {rest.map((paragraph, index) => (
              <Reveal key={index} delay={index * 0.08}>
                <p className="text-base leading-relaxed text-[var(--ff-muted)] sm:text-lg">{paragraph}</p>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 3.5 Future Tech only — the technologies, and what you'll do with them
 * ------------------------------------------------------------------------- */

function TechGrid() {
  return (
    <section className="relative overflow-hidden bg-[#ECEFF7] ff-light py-20 sm:py-28">
      <div className="absolute inset-0 bg-dots opacity-60" aria-hidden />
      <div className="relative mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="What you'll get your hands on"
          title="What's on the table,"
          highlight="and what you'll do with it."
          intro="Every session is hands-on and explained in plain language. No experience needed, and no question is too basic."
        />
        <UtilityGrid items={FUTURE_TECH} className="mt-12" />
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 4. The programs — the whole point of an umbrella
 * ------------------------------------------------------------------------- */

/** The free online course as one more door beside the program cards. */
function OnlineCourseDoor({ course }: { course: OnlineCourseLink }) {
  return (
    <Link
      href={course.href}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-[#D5DBEA] bg-white ff-light transition-all duration-300 hover:border-[#F2A93B]/60 hover:shadow-[0_18px_50px_rgba(15,30,69,0.08)]"
    >
      {course.image && (
        <div className="relative aspect-[16/10] overflow-hidden">
          <Image
            src={course.image}
            alt={course.imageAlt ?? course.name}
            fill
            sizes="(max-width: 768px) 100vw, 560px"
            className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A1533]/50 via-transparent to-transparent" />
          <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 ff-light px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#0F1E45]">
            <FFIcon
              name={isFFIconName(course.icon) ? course.icon : "spark"}
              className="h-3.5 w-3.5 text-[var(--ff-accent)]"
            />
            {course.kind}
          </span>
        </div>
      )}
      <div className="flex flex-1 flex-col p-6 sm:p-8">
        <h3 className="text-2xl font-semibold leading-tight text-[#0F1E45] transition-colors group-hover:text-[var(--ff-accent)]">
          {course.name}
        </h3>
        <p className="mt-1.5 text-sm font-semibold text-[var(--ff-accent)] sm:text-base">{course.tagline}</p>
        <p className="mt-4 text-base leading-relaxed text-[var(--ff-muted)]">{course.blurb}</p>
        {course.fineprint && <p className="mt-3 text-sm text-[var(--ff-muted)]">{course.fineprint}</p>}
        <p className="mt-4 text-sm text-[var(--ff-subtle)]">
          <span className="font-semibold text-[var(--ff-secondary)]">Who it&rsquo;s for:</span> {course.who}
        </p>
        {course.nameNote && <p className="mt-2 text-sm text-[var(--ff-subtle)]">{course.nameNote}</p>}
        <span className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-semibold text-[#0F1E45] transition-colors group-hover:text-[var(--ff-accent)]">
          {course.linkLabel}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}

/** The free online course as a small block under the program cards. */
function OnlineCourseBlock({ course }: { course: OnlineCourseLink }) {
  return (
    <div className="flex flex-col justify-between gap-6 rounded-3xl border border-[#F2A93B]/35 bg-[#FEF4E2] ff-light p-7 sm:flex-row sm:items-center sm:p-9">
      <div className="flex items-start gap-4">
        <IconChip icon={course.icon} />
        <div>
          <Eyebrow>{course.kind}</Eyebrow>
          <h3 className="mt-2 text-lg font-semibold leading-snug text-[#0F1E45] sm:text-xl">
            {course.name}
          </h3>
          <p className="mt-1 text-sm font-semibold text-[var(--ff-accent)] sm:text-base">{course.tagline}</p>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--ff-muted)] sm:text-base">
            {course.blurb}
          </p>
          {course.fineprint && <p className="mt-2 text-sm text-[var(--ff-muted)]">{course.fineprint}</p>}
          {course.nameNote && <p className="mt-2 text-sm text-[var(--ff-subtle)]">{course.nameNote}</p>}
        </div>
      </div>
      <Link
        href={course.href}
        className="group inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0F1E45] ff-dark px-6 py-3.5 font-semibold text-[#FFC85C] transition-colors hover:bg-[#1B2D5C]"
      >
        {course.linkLabel}
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </Link>
    </div>
  );
}

function Programs({ umbrella }: { umbrella: UmbrellaDetail }) {
  const course = umbrella.onlineCourse;
  const courseAsDoor = Boolean(course && umbrella.onlineCourseAsDoor && course.image);
  const doorCount = umbrella.programs.length + (courseAsDoor ? 1 : 0);
  return (
    <section id="programs" className="relative scroll-mt-20 bg-[#F5F7FC] ff-light py-20 sm:py-28">
      <div className="absolute inset-x-0 top-0 h-px bg-[#D5DBEA]" aria-hidden />
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={umbrella.programsEyebrow}
          title={umbrella.programsTitle}
          intro={umbrella.programsIntro}
        />

        <div
          className={
            doorCount === 3
              ? "mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3"
              : "mt-12 grid gap-6 md:grid-cols-2"
          }
        >
          {umbrella.programs.map((program, index) => (
            <Reveal key={program.slug} delay={(index % 2) * 0.08}>
              <Link
                href={`/programs/${program.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-3xl border border-[#D5DBEA] bg-white ff-light transition-all duration-300 hover:border-[#F2A93B]/60 hover:shadow-[0_18px_50px_rgba(15,30,69,0.08)]"
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  <Image
                    src={program.image}
                    alt={program.imageAlt}
                    fill
                    sizes="(max-width: 768px) 100vw, 560px"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0A1533]/50 via-transparent to-transparent" />
                  <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 ff-light px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#0F1E45]">
                    <FFIcon
                      name={isFFIconName(program.icon) ? program.icon : "spark"}
                      className="h-3.5 w-3.5 text-[var(--ff-accent)]"
                    />
                    {program.kind}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-6 sm:p-8">
                  <h3 className="text-2xl font-semibold leading-tight text-[#0F1E45] transition-colors group-hover:text-[var(--ff-accent)]">
                    {program.name}
                  </h3>
                  <p className="mt-1.5 text-sm font-semibold text-[var(--ff-accent)] sm:text-base">
                    {program.tagline}
                  </p>
                  <p className="mt-4 text-base leading-relaxed text-[var(--ff-muted)]">{program.blurb}</p>
                  <p className="mt-4 text-sm text-[var(--ff-subtle)]">
                    <span className="font-semibold text-[var(--ff-secondary)]">Who it&rsquo;s for:</span>{" "}
                    {program.who}
                  </p>
                  <span className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-semibold text-[#0F1E45] transition-colors group-hover:text-[var(--ff-accent)]">
                    Explore {program.name}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
          {course && courseAsDoor && (
            <Reveal delay={(umbrella.programs.length % 2) * 0.08}>
              <OnlineCourseDoor course={course} />
            </Reveal>
          )}
        </div>

        {course && !courseAsDoor && (
          <Reveal className="mt-6">
            <OnlineCourseBlock course={course} />
          </Reveal>
        )}
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 4.5 Career Forward only — the tracks (IT open now, trades next)
 * ------------------------------------------------------------------------- */

function CareerPathways() {
  const openTrack = CAREER_PATHWAYS.find((p) => p.status === "open");
  const comingTracks = CAREER_PATHWAYS.filter((p) => p.status === "coming");

  return (
    <section className="relative overflow-hidden bg-[#ECEFF7] ff-light py-20 sm:py-28">
      <div className="absolute inset-0 bg-dots opacity-60" aria-hidden />
      <div className="relative mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="The tracks"
          title="IT is open now."
          highlight="The trades are next."
          intro="Start with IT, our first track, and get first in line for the trade tracks we're building next."
        />

        <div className="mt-12 grid items-stretch gap-6 lg:grid-cols-2">
          {openTrack && (
            <Reveal className="h-full">
              <div className="flex h-full flex-col rounded-3xl border border-[#F2A93B]/40 bg-[#FEF4E2] ff-light p-7 sm:p-9">
                <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[#F2A93B] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#0F1E45]">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  First track
                </span>
                <h3 className="mt-5 text-2xl font-semibold text-[#0F1E45] sm:text-3xl">
                  {openTrack.name}
                </h3>
                <p className="mt-3 max-w-md text-base leading-relaxed text-[var(--ff-muted)]">
                  {openTrack.detail}
                </p>
                <div className="mt-auto pt-8">
                  <Link
                    href="/programs/it-foundations"
                    className="group inline-flex items-center gap-2 font-semibold text-[#0F1E45] transition-colors hover:text-[var(--ff-accent)]"
                  >
                    See IT &amp; Cybersecurity Foundations
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>
            </Reveal>
          )}

          <Reveal delay={0.1} className="h-full">
            <div className="flex h-full flex-col overflow-hidden rounded-3xl border border-[#D5DBEA] bg-white ff-light">
              <div className="relative aspect-[16/9] overflow-hidden">
                <Image
                  src="/images/community/trades.jpg"
                  alt="A woman servicing an HVAC unit while a man wires an electrical panel"
                  fill
                  sizes="(max-width: 1024px) 100vw, 560px"
                  className="object-cover"
                />
                <span className="absolute left-4 top-4 rounded-full bg-white/90 ff-light px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#0F1E45]">
                  Coming next
                </span>
              </div>
              <div className="flex flex-1 flex-col p-6 sm:p-8">
                <ul className="space-y-5">
                  {comingTracks.map((track) => (
                    <li key={track.id}>
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-semibold text-[#0F1E45]">{track.name}</span>
                        <span className="shrink-0 rounded-full border border-[#D5DBEA] bg-[#ECEFF7] ff-light px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--ff-subtle)]">
                          Coming soon
                        </span>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--ff-muted)]">{track.detail}</p>
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-8">
                  <div className="border-t border-[#D5DBEA] pt-6">
                    <p className="font-semibold text-[#0F1E45]">Know a trade? Help us build it.</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--ff-muted)]">
                      If you work in HVAC, auto, plumbing, or another trade and want to teach the
                      next generation, we want to hear from you.
                    </p>
                    <Link
                      href="/contact"
                      className="group mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[var(--ff-secondary)] transition-colors hover:text-[var(--ff-secondary)]"
                    >
                      Reach out to us
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 5. Sponsor CTA
 * ------------------------------------------------------------------------- */

function SponsorCta({ umbrella }: { umbrella: UmbrellaDetail }) {
  return (
    <section className="relative bg-[#F5F7FC] ff-light pt-20 sm:pt-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col justify-between gap-6 rounded-3xl border border-[#F2A93B]/35 bg-[#FEF4E2] ff-light p-7 sm:flex-row sm:items-center sm:p-9">
            <div>
              <Eyebrow>For partners &amp; sponsors</Eyebrow>
              <p className="mt-3 max-w-xl text-lg font-semibold leading-snug text-[#0F1E45] sm:text-xl">
                Put your company in the room. Sponsor a {umbrella.name} program, send a speaker,
                or host a visit. Request our sponsorship packet to start.
              </p>
            </div>
            <Link
              href={`/get-involved/sponsor?program=${umbrella.slug}`}
              className="group inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0F1E45] ff-dark px-6 py-3.5 font-semibold text-[#FFC85C] transition-colors hover:bg-[#1B2D5C]"
            >
              Request the sponsorship packet
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 6. Closing CTA
 * ------------------------------------------------------------------------- */

function UmbrellaCTA({ umbrella }: { umbrella: UmbrellaDetail }) {
  return (
    <>
      <CtaBand
        eyebrow={umbrella.kicker}
        title={`Ready for ${umbrella.name}? Pick your program.`}
        body="Tell us you're interested and we'll contact you about the next start date. Not sure which program fits? Take the fit quiz and we'll point you to the right one."
        primary={{ href: `/get-involved/enroll?program=${umbrella.slug}`, label: "I'm interested" }}
        secondary={{ href: "/get-involved/assess", label: "Take the fit quiz" }}
      />
      <div className="bg-[#F5F7FC] ff-light pb-16">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <Link
            href="/programs"
            className="group inline-flex items-center gap-2 text-sm font-semibold text-[var(--ff-secondary)] transition-colors hover:text-[var(--ff-secondary)]"
          >
            <ArrowRight className="h-4 w-4 rotate-180 transition-transform group-hover:-translate-x-1" />
            Back to all programs
          </Link>
        </div>
      </div>
    </>
  );
}

/* ----------------------------------------------------------------------------
 * Page
 * ------------------------------------------------------------------------- */

export function UmbrellaPageClient({ umbrella }: { umbrella: UmbrellaDetail }) {
  return (
    <>
      <UmbrellaHero umbrella={umbrella} />
      <Outcomes umbrella={umbrella} />
      <Overview umbrella={umbrella} />
      {umbrella.slug === "future-tech" && <TechGrid />}
      <Programs umbrella={umbrella} />
      {LABS[umbrella.slug] && <TryItLab lab={LABS[umbrella.slug]} />}
      {umbrella.slug === "career-forward" && <HeadsetPracticeNote />}
      {umbrella.slug === "career-forward" && <CareerPathways />}
      {umbrella.sponsorCta && <SponsorCta umbrella={umbrella} />}
      <UmbrellaCTA umbrella={umbrella} />
    </>
  );
}
