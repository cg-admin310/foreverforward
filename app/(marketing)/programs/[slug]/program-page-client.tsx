"use client";

/**
 * Forever Forward — Program Detail
 * Light-first: a dark image hero and the curriculum timeline are the only
 * "observatory" accents. Everything else is warm, bright, and utility-forward:
 * who it's for, what you get, how it runs, and one clear next step.
 */

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Clock,
  MapPin,
  CalendarDays,
  Users,
  BadgeCheck,
  Gift,
  Check,
  ChevronRight,
} from "lucide-react";
import { CAREER_PATHWAYS } from "@/lib/constants";
import { LABS } from "@/lib/data/labs";
import { TryItLab } from "@/components/site/try-it-lab";
import { HeadsetPracticeNote } from "@/components/site/headset-practice-note";
import { HowToJoin } from "@/components/site/how-to-join";
import { FFIcon, isFFIconName } from "@/components/shared/ff-icons";
import {
  EASE,
  Eyebrow,
  SectionHeading,
  Reveal,
  PrimaryButton,
  SecondaryButton,
  IconChip,
  CtaBand,
} from "@/components/marketing/blocks";
import type { ProgramDetail, ProgramAudience } from "@/lib/data/programs";
import { UMBRELLAS, type OnlineCourseLink } from "@/lib/data/umbrellas";

const AUDIENCE_LABELS: Record<ProgramAudience, string> = {
  adults: "For Adults",
  everyone: "For Everyone",
  fathers: "For Fathers",
  youth: "For Youth",
  families: "For Families",
  kids: "For Kids",
  students: "For Students",
};

/** Fallback pillar label when a program has no umbrella mapping. */
const PILLAR_LABELS: Record<ProgramAudience, string> = {
  adults: "Career Forward",
  everyone: "Future Tech",
  fathers: "Career Forward",
  youth: "Tech-Ready Youth",
  kids: "Tech-Ready Youth",
  students: "Tech-Ready Youth",
  families: "Making Moments",
};

/** Which umbrella each program's breadcrumb and back link point to. */
const PROGRAM_UMBRELLA: Record<string, keyof typeof UMBRELLAS> = {
  "it-foundations": "career-forward",
  "networking-live": "career-forward",
  "security-path": "career-forward",
  "father-forward": "career-forward",
  "future-tech-sessions": "future-tech",
  "future-tech-lab": "tech-ready-youth",
  "stories-from-my-future": "tech-ready-youth",
};

function getParent(program: ProgramDetail): { name: string; href: string } | null {
  const key = PROGRAM_UMBRELLA[program.slug];
  const umbrella = key ? UMBRELLAS[key] : undefined;
  return umbrella ? { name: umbrella.name, href: `/programs/${umbrella.slug}` } : null;
}

interface ProgramPageClientProps {
  program: ProgramDetail;
}

/** Small gold chevron used on bullet lists. */
function Chevron({ className }: { className?: string }) {
  return (
    <svg width="12" height="12" viewBox="0 0 14 14" className={className} aria-hidden>
      <path d="M2 1l6 6-6 6M7 1l6 6-6 6" stroke="currentColor" strokeWidth="2" fill="none" />
    </svg>
  );
}

/* ----------------------------------------------------------------------------
 * 1. Hero — image with a dark scrim (accent)
 * ------------------------------------------------------------------------- */

function ProgramHero({ program }: { program: ProgramDetail }) {
  const parent = getParent(program);
  const pillar = parent?.name ?? PILLAR_LABELS[program.audience];

  return (
    <section className="relative overflow-hidden bg-[#0A1533] ff-dark">
      <Image
        src={program.heroImage}
        alt={`${program.name}: ${program.tagline}`}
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

      <div className="relative mx-auto max-w-7xl px-5 pb-32 pt-32 sm:px-6 sm:pb-36 sm:pt-36 lg:px-8">
        <motion.nav
          aria-label="Breadcrumb"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-white/60">
            <li>
              <Link href="/programs" className="transition-colors hover:text-[#FFC85C]">
                Programs
              </Link>
            </li>
            {parent && (
              <>
                <li aria-hidden>
                  <ChevronRight className="h-3.5 w-3.5" />
                </li>
                <li>
                  <Link href={parent.href} className="transition-colors hover:text-[#FFC85C]">
                    {parent.name}
                  </Link>
                </li>
              </>
            )}
            <li aria-hidden>
              <ChevronRight className="h-3.5 w-3.5" />
            </li>
            <li aria-current="page" className="text-white/90">
              {program.name}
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
            {pillar} · {AUDIENCE_LABELS[program.audience]} · {program.duration}
          </Eyebrow>
        </motion.div>

        <motion.h1
          className="mt-5 max-w-4xl font-bold leading-[0.98] tracking-tight"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.18, ease: EASE }}
        >
          <span className="block text-5xl text-white sm:text-7xl lg:text-[5.5rem]">
            {program.name}
          </span>
          <span className="mt-3 block text-2xl font-semibold text-transparent bg-clip-text bg-gradient-to-r from-[#F2A93B] via-[#FFC85C] to-[#F2A93B] sm:text-3xl lg:text-[2.5rem]">
            {program.tagline}
          </span>
        </motion.h1>

        <motion.p
          className="mt-6 max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.32, ease: EASE }}
        >
          {program.heroDescription}
        </motion.p>

        <motion.div
          className="mt-8 flex flex-col gap-3 sm:flex-row"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.45, ease: EASE }}
        >
          <PrimaryButton href={`/get-involved/enroll?program=${program.slug}`}>I&rsquo;m interested</PrimaryButton>
          {program.hostCta ? (
            <SecondaryButton href={program.hostCta.href} light>
              {program.hostCta.label}
            </SecondaryButton>
          ) : (
            <SecondaryButton href="/contact" light>
              Ask a question
            </SecondaryButton>
          )}
        </motion.div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 2. At a glance — lifted over the hero edge
 * ------------------------------------------------------------------------- */

function AtAGlance({ program }: { program: ProgramDetail }) {
  const items: { icon: typeof Clock; label: string; value: string }[] = [
    { icon: Clock, label: "Duration", value: program.atAGlance.duration },
    { icon: MapPin, label: "Format", value: program.atAGlance.format },
    { icon: CalendarDays, label: "Schedule", value: program.atAGlance.schedule },
  ];
  if (program.atAGlance.ageRange) {
    items.push({ icon: Users, label: "Ages", value: program.atAGlance.ageRange });
  }
  if (program.atAGlance.examPrep) {
    items.push({ icon: BadgeCheck, label: "Exam prep", value: program.atAGlance.examPrep });
  }
  items.push({ icon: Gift, label: "Cost", value: program.atAGlance.cost });

  return (
    <section className="relative bg-[#F5F7FC] ff-light" aria-label="At a glance">
      <div className="relative z-10 mx-auto -mt-20 max-w-6xl px-5 sm:px-6 lg:px-8">
        <Reveal>
          <div className="rounded-3xl border border-[#D5DBEA] bg-white ff-light p-6 shadow-[0_24px_60px_rgba(15,30,69,0.10)] sm:p-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--ff-accent)]">
              At a glance
            </p>
            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-6 md:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
              {items.map((item) => (
                <div key={item.label}>
                  <dt className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--ff-subtle)]">
                    <item.icon className="h-4 w-4 text-[var(--ff-accent)]" aria-hidden />
                    {item.label}
                  </dt>
                  <dd className="mt-1.5 text-sm font-semibold leading-snug text-[#0F1E45]">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 3. Overview — the story
 * ------------------------------------------------------------------------- */

function Overview({ program }: { program: ProgramDetail }) {
  const [lead, ...rest] = program.overview;
  return (
    <section className="relative bg-[#F5F7FC] ff-light py-20 sm:py-28">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:px-8">
        <Reveal>
          <Eyebrow>The story</Eyebrow>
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
 * 3.5 Free online course — a small block linking to the course syllabus
 * ------------------------------------------------------------------------- */

function OnlineCourseBlock({ course }: { course: OnlineCourseLink }) {
  return (
    <section className="relative bg-[#F5F7FC] ff-light pb-20 sm:pb-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col justify-between gap-6 rounded-3xl border border-[#F2A93B]/35 bg-[#FEF4E2] ff-light p-7 sm:flex-row sm:items-center sm:p-9">
            <div className="flex items-start gap-4">
              <IconChip icon={course.icon} />
              <div>
                <Eyebrow>{course.kind}</Eyebrow>
                <h2 className="mt-2 text-lg font-semibold leading-snug text-[#0F1E45] sm:text-xl">
                  {course.name}
                </h2>
                <p className="mt-1 text-sm font-semibold text-[var(--ff-accent)] sm:text-base">{course.tagline}</p>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--ff-muted)] sm:text-base">
                  {course.blurb}
                </p>
                {course.fineprint && (
                  <p className="mt-2 text-sm text-[var(--ff-muted)]">{course.fineprint}</p>
                )}
                {course.nameNote && (
                  <p className="mt-2 text-sm text-[var(--ff-subtle)]">{course.nameNote}</p>
                )}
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
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 4. Who it's for — help a reader see themselves in it
 * ------------------------------------------------------------------------- */

function WhoItsFor({ program }: { program: ProgramDetail }) {
  const items = program.forYou;
  if (!items || items.length === 0) return null;
  return (
    <section className="relative overflow-hidden bg-[#ECEFF7] ff-light py-20 sm:py-28">
      <div className="absolute inset-0 bg-dots opacity-60" aria-hidden />
      <div className="relative mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Who it's for"
          title="This is for you if"
          highlight="any of this sounds like you."
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {items.map((item, i) => (
            <Reveal key={i} delay={(i % 2) * 0.06}>
              <div className="flex h-full items-start gap-3.5 rounded-3xl border border-[#D5DBEA] bg-white ff-light p-5 sm:p-6">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F2A93B] text-[#0F1E45]">
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
                <p className="text-base leading-relaxed text-[#0F1E45]">{item}</p>
              </div>
            </Reveal>
          ))}
        </div>
        {program.beforeYouSignUp && (
          <Reveal className="mt-6">
            <div className="rounded-3xl border border-[#F2A93B]/60 bg-[#FEF4E2] ff-light p-6 sm:p-7">
              <h3 className="text-base font-semibold text-[#0F1E45] sm:text-lg">Before you sign up</h3>
              <p className="mt-2 text-base leading-relaxed text-[#0F1E45]">{program.beforeYouSignUp}</p>
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 5. The events — a program is a slate of experiences, not one class
 * ------------------------------------------------------------------------- */

function ProgramEvents({ program }: { program: ProgramDetail }) {
  const events = program.events;
  if (!events || events.length === 0) return null;

  const flagship = events.find((e) => e.flagship);
  const featured = events.filter((e) => !e.flagship && e.image);
  const plain = events.filter((e) => !e.flagship && !e.image);

  return (
    <section className="relative bg-[#F5F7FC] ff-light py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={program.eventsEyebrow ?? "The Experiences"}
          title={program.eventsTitle ?? "One program. Many ways forward."}
          intro={program.eventsIntro}
        />

        {/* Flagship event — featured with imagery */}
        {flagship && (
          <Reveal className="mt-12">
            <div className="grid overflow-hidden rounded-3xl border border-[#F2A93B]/40 bg-white ff-light lg:grid-cols-2">
              <div className="relative aspect-[16/10] overflow-hidden lg:aspect-auto lg:min-h-[22rem]">
                {flagship.image && (
                  <Image
                    src={flagship.image}
                    alt={flagship.imageAlt ?? flagship.name}
                    fill
                    sizes="(max-width: 1024px) 100vw, 600px"
                    className="object-cover"
                  />
                )}
              </div>
              <div className="flex flex-col justify-center bg-[#FEF4E2] ff-light p-7 sm:p-10">
                <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[#F2A93B] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#0F1E45]">
                  <FFIcon
                    name={isFFIconName(flagship.icon) ? flagship.icon : "spark"}
                    className="h-3.5 w-3.5"
                  />
                  {flagship.kind}
                </span>
                <h3 className="mt-5 text-2xl font-semibold leading-tight text-[#0F1E45] sm:text-3xl">
                  {flagship.name}
                </h3>
                <p className="mt-4 max-w-md text-base leading-relaxed text-[var(--ff-muted)]">
                  {flagship.description}
                </p>
                {flagship.highlights && flagship.highlights.length > 0 && (
                  <ul className="mt-4 space-y-2">
                    {flagship.highlights.map((h, hi) => (
                      <li key={hi} className="flex items-start gap-2.5 text-sm leading-relaxed text-[#0F1E45]">
                        <Chevron className="mt-1 shrink-0 text-[var(--ff-accent)]" />
                        {h}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </Reveal>
        )}

        {/* Featured events — imagery + highlights */}
        {featured.length > 0 && (
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {featured.map((event, index) => (
              <Reveal key={event.name} delay={(index % 2) * 0.08}>
                <div className="flex h-full flex-col overflow-hidden rounded-3xl border border-[#D5DBEA] bg-white ff-light transition-all duration-300 hover:border-[#F2A93B]/60 hover:shadow-[0_14px_40px_rgba(15,30,69,0.07)]">
                  <div className="relative aspect-[16/9] overflow-hidden">
                    {event.image && (
                      <Image
                        src={event.image}
                        alt={event.imageAlt ?? event.name}
                        fill
                        sizes="(max-width: 768px) 100vw, 560px"
                        className="object-cover"
                      />
                    )}
                    <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 ff-light px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#0F1E45]">
                      <FFIcon
                        name={isFFIconName(event.icon) ? event.icon : "spark"}
                        className="h-3.5 w-3.5 text-[var(--ff-accent)]"
                      />
                      {event.kind}
                    </span>
                  </div>
                  <div className="flex-1 p-6 sm:p-7">
                    <h3 className="text-xl font-semibold leading-tight text-[#0F1E45] sm:text-2xl">
                      {event.name}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[var(--ff-muted)] sm:text-base">
                      {event.description}
                    </p>
                    {event.highlights && event.highlights.length > 0 && (
                      <ul className="mt-4 space-y-2">
                        {event.highlights.map((h, hi) => (
                          <li key={hi} className="flex items-start gap-2.5 text-sm leading-relaxed text-[#0F1E45]">
                            <Chevron className="mt-1 shrink-0 text-[var(--ff-accent)]" />
                            {h}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        )}

        {/* Remaining events — icon cards */}
        {plain.length > 0 && (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {plain.map((event, index) => (
              <Reveal key={event.name} delay={(index % 3) * 0.06}>
                <div className="h-full rounded-3xl border border-[#D5DBEA] bg-white ff-light p-6 transition-all duration-300 hover:border-[#F2A93B]/60 hover:shadow-[0_14px_40px_rgba(15,30,69,0.07)] sm:p-7">
                  <div className="flex items-center justify-between gap-3">
                    <IconChip icon={event.icon} />
                    <span className="text-right text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--ff-subtle)]">
                      {event.kind}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold leading-snug text-[#0F1E45]">
                    {event.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ff-muted)]">{event.description}</p>
                </div>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 6. The track — IT Foundations only (IT now, trades next)
 * ------------------------------------------------------------------------- */

function CareerPathways() {
  const openTrack = CAREER_PATHWAYS.find((p) => p.status === "open");
  const comingTracks = CAREER_PATHWAYS.filter((p) => p.status === "coming");

  return (
    <section className="relative overflow-hidden bg-[#ECEFF7] ff-light py-20 sm:py-28">
      <div className="absolute inset-0 bg-dots opacity-60" aria-hidden />
      <div className="relative mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="The track"
          title="Right now, this one's about IT."
          highlight="The trades are next."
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
                <p className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-semibold text-[var(--ff-secondary)]">
                  <BadgeCheck className="h-4 w-4" />
                  It prepares you to sit for the CompTIA Tech+ exam, and you build a portfolio of your work.
                </p>
              </div>
            </Reveal>
          )}

          <Reveal delay={0.1} className="h-full">
            <div className="flex h-full flex-col rounded-3xl border border-[#D5DBEA] bg-white ff-light p-7 sm:p-9">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--ff-subtle)]">
                Expanding soon
              </p>
              <ul className="mt-4 space-y-3">
                {comingTracks.map((track) => (
                  <li key={track.id} className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-[#0F1E45] sm:text-base">
                      {track.name}
                    </span>
                    <span className="shrink-0 rounded-full border border-[#D5DBEA] bg-[#ECEFF7] ff-light px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--ff-subtle)]">
                      Coming soon
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-auto pt-6">
                <div className="border-t border-[#D5DBEA] pt-6">
                  <h3 className="text-lg font-semibold text-[#0F1E45]">Know a trade? Help us build it.</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ff-muted)]">
                    If you work in HVAC, auto, plumbing, or another trade and want to teach the
                    next generation, we want to hear from you.
                  </p>
                  <Link
                    href="/contact"
                    className="group mt-4 inline-flex items-center gap-2 font-semibold text-[var(--ff-secondary)] transition-colors hover:text-[var(--ff-secondary)]"
                  >
                    Reach out to us
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>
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
 * 7. Curriculum — the journey, plotted (the dark accent)
 * ------------------------------------------------------------------------- */

function Curriculum({ program }: { program: ProgramDetail }) {
  const isWeekBased = program.curriculum.some((item) => item.week !== undefined);
  return (
    <section className="relative overflow-hidden bg-[#0A1533] ff-dark py-24 sm:py-32">
      <div className="absolute inset-0 bg-starfield opacity-60" aria-hidden />
      <div
        className="aurora-blob absolute -right-48 top-1/4 h-[32rem] w-[32rem] rounded-full bg-[#F2A93B]/10"
        aria-hidden
      />

      <div className="relative mx-auto max-w-5xl px-5 sm:px-6 lg:px-8">
        <SectionHeading
          light
          eyebrow={program.curriculumEyebrow ?? "The Journey"}
          title={
            program.curriculumTitle ??
            (isWeekBased ? "Plotted week by week," : "One step at a time,")
          }
          highlight="built to finish."
          intro={program.curriculumSubtitle}
        />

        <div className="relative mt-14">
          {/* Timeline spine */}
          <div
            className="absolute bottom-2 left-[19px] top-2 w-px bg-gradient-to-b from-[#F2A93B] via-[#F2A93B]/40 to-transparent sm:left-6"
            aria-hidden
          />

          <ol className="space-y-6 sm:space-y-8">
            {program.curriculum.map((item, index) => {
              const label = item.week !== undefined ? `Week ${item.week}` : item.phase;
              const number =
                item.week !== undefined
                  ? String(item.week).padStart(2, "0")
                  : String(index + 1).padStart(2, "0");

              const header = (
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <span className="text-outline-gold select-none text-3xl font-bold leading-none sm:text-4xl">
                    {number}
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#FFC85C]">
                      {label}
                    </p>
                    <h3 className="text-lg font-semibold text-white sm:text-xl">{item.title}</h3>
                  </div>
                </div>
              );

              const topics = (
                <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
                  {item.topics.map((topic, topicIndex) => (
                    <li
                      key={topicIndex}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-white/65"
                    >
                      <Chevron className="mt-1 shrink-0 text-[var(--ff-accent)]" />
                      {topic}
                    </li>
                  ))}
                </ul>
              );

              return (
                <motion.li
                  key={index}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-8%" }}
                  transition={{ duration: 0.65, delay: (index % 4) * 0.06, ease: EASE }}
                  className="relative pl-12 sm:pl-16"
                >
                  <span
                    className="absolute left-3 top-7 h-3.5 w-3.5 rounded-full bg-[#F2A93B] shadow-[0_0_14px_3px_rgba(242,169,59,0.55)] ring-4 ring-[#0A1533] sm:left-[17px]"
                    aria-hidden
                  />
                  {item.image ? (
                    <div className="overflow-hidden rounded-3xl border border-[#F2A93B]/40 bg-white/[0.04] transition-colors hover:border-[#F2A93B]/70">
                      <div className="relative aspect-[16/9] overflow-hidden sm:aspect-[21/9]">
                        <Image
                          src={item.image}
                          alt={item.imageAlt ?? item.title}
                          fill
                          sizes="(max-width: 640px) 100vw, 800px"
                          className="object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0A1533] via-[#0A1533]/20 to-transparent" />
                        <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-[#F2A93B] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#0F1E45]">
                          Milestone
                        </span>
                      </div>
                      <div className="p-6 sm:p-8">
                        {header}
                        {topics}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 transition-colors hover:border-[#F2A93B]/40 sm:p-7">
                      {header}
                      {topics}
                    </div>
                  )}
                </motion.li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 8. Deliverables — what you walk away with
 * ------------------------------------------------------------------------- */

function Deliverables({ program }: { program: ProgramDetail }) {
  return (
    <section className="relative bg-white ff-light py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <SectionHeading eyebrow="What you walk away with" title="What you" highlight="leave with." />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {program.deliverables.map((item, index) => (
            <Reveal key={item.title} delay={index * 0.06}>
              <div className="h-full rounded-3xl border border-[#D5DBEA] bg-white ff-light p-6 transition-all duration-300 hover:border-[#F2A93B]/60 hover:shadow-[0_14px_40px_rgba(15,30,69,0.07)] sm:p-7">
                <IconChip icon={item.icon} />
                <h3 className="mt-4 text-lg font-semibold leading-snug text-[#0F1E45]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ff-muted)]">{item.description}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 9. Testimonial — only a real, consented quote. Renders nothing without one.
 * ------------------------------------------------------------------------- */

function Testimonial({
  testimonial,
}: {
  testimonial: NonNullable<ProgramDetail["testimonial"]>;
}) {
  return (
    <section className="relative overflow-hidden bg-warm-glow py-20 sm:py-28">
      <div className="relative mx-auto max-w-4xl px-5 text-center sm:px-6 lg:px-8">
        <Reveal>
          <figure>
            <span
              className="text-outline-gold mx-auto block select-none text-7xl font-bold leading-none sm:text-8xl"
              aria-hidden
            >
              &ldquo;
            </span>
            <blockquote className="mt-2 text-2xl font-semibold leading-[1.3] tracking-tight text-[#0F1E45] sm:text-3xl lg:text-4xl">
              {testimonial.quote}
            </blockquote>
            <figcaption className="mt-8 inline-flex flex-col items-center">
              <span className="h-px w-10 bg-[#F2A93B]" aria-hidden />
              <span className="mt-4 font-semibold text-[var(--ff-accent)]">{testimonial.name}</span>
              <span className="mt-1 text-sm text-[var(--ff-subtle)]">{testimonial.role}</span>
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 10. Real talk — honest answers to the worries that hold people back
 * ------------------------------------------------------------------------- */

function ProgramFaq({ program }: { program: ProgramDetail }) {
  const faqs = program.faqs;
  if (!faqs || faqs.length === 0) return null;
  return (
    <section className="relative bg-[#F5F7FC] ff-light py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <SectionHeading eyebrow="Before you start" title="Questions" highlight="people ask." />
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {faqs.map((faq, i) => (
            <Reveal key={i} delay={(i % 2) * 0.06}>
              <div className="h-full rounded-3xl border border-[#D5DBEA] bg-white ff-light p-6 sm:p-7">
                <div className="flex items-start gap-3">
                  <span
                    className="text-outline-gold shrink-0 select-none text-2xl font-bold leading-none"
                    aria-hidden
                  >
                    Q
                  </span>
                  <h3 className="pt-0.5 text-base font-semibold leading-snug text-[#0F1E45] sm:text-lg">
                    {faq.q}
                  </h3>
                </div>
                <p className="mt-3 pl-9 text-sm leading-relaxed text-[var(--ff-muted)] sm:text-base">{faq.a}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 10b. Host CTA — bring the program to your site
 * ------------------------------------------------------------------------- */

function HostCta({ cta }: { cta: NonNullable<ProgramDetail["hostCta"]> }) {
  return (
    <section className="relative bg-[#F5F7FC] ff-light pb-4">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col justify-between gap-6 rounded-3xl border border-[#D5DBEA] bg-white ff-light p-7 sm:flex-row sm:items-center sm:p-9">
            <div>
              <Eyebrow>For organizations</Eyebrow>
              <p className="mt-3 max-w-xl text-lg font-semibold leading-snug text-[#0F1E45] sm:text-xl">
                {cta.text}
              </p>
            </div>
            <PrimaryButton href={cta.href} className="shrink-0">
              {cta.label}
            </PrimaryButton>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 11. Sponsor CTA — put a company in the room
 * ------------------------------------------------------------------------- */

function SponsorCta({ slug }: { slug: string }) {
  return (
    <section className="relative bg-[#F5F7FC] ff-light pb-4">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col justify-between gap-6 rounded-3xl border border-[#F2A93B]/35 bg-[#FEF4E2] ff-light p-7 sm:flex-row sm:items-center sm:p-9">
            <div>
              <Eyebrow>For partners &amp; sponsors</Eyebrow>
              <p className="mt-3 max-w-xl text-lg font-semibold leading-snug text-[#0F1E45] sm:text-xl">
                Put your company in the room. Sponsor this program, send a speaker, or host
                the visit. Request our sponsorship packet to start.
              </p>
            </div>
            <Link
              href={`/get-involved/sponsor?program=${slug}`}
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
 * 12. Closing CTA
 * ------------------------------------------------------------------------- */

function ProgramCTA({ program }: { program: ProgramDetail }) {
  const parent = getParent(program);
  return (
    <>
      <CtaBand
        eyebrow={`${AUDIENCE_LABELS[program.audience]} · ${program.atAGlance.cost}`}
        title={`Ready for ${program.name}? Tell us, and we'll call you with the next start date.`}
        body="Not sure this is the right fit? Take the fit quiz and we'll point you to the program that is."
        primary={{ href: `/get-involved/enroll?program=${program.slug}`, label: "I'm interested" }}
        secondary={{ href: "/get-involved/assess", label: "Take the fit quiz" }}
      />
      <div className="bg-[#F5F7FC] ff-light pb-16">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-3 px-5 sm:px-6 lg:px-8">
          {parent && (
            <Link
              href={parent.href}
              className="group inline-flex items-center gap-2 text-sm font-semibold text-[var(--ff-secondary)] transition-colors hover:text-[var(--ff-secondary)]"
            >
              <ArrowRight className="h-4 w-4 rotate-180 transition-transform group-hover:-translate-x-1" />
              Back to {parent.name}
            </Link>
          )}
          <Link
            href="/programs"
            className="group inline-flex items-center gap-2 text-sm font-semibold text-[var(--ff-subtle)] transition-colors hover:text-[#0F1E45]"
          >
            All programs
          </Link>
        </div>
      </div>
    </>
  );
}

/* ----------------------------------------------------------------------------
 * Page
 * ------------------------------------------------------------------------- */

export function ProgramPageClient({ program }: ProgramPageClientProps) {
  return (
    <>
      <ProgramHero program={program} />
      <AtAGlance program={program} />
      <Overview program={program} />
      {program.onlineCourse && <OnlineCourseBlock course={program.onlineCourse} />}
      {program.forYou && <WhoItsFor program={program} />}
      <ProgramEvents program={program} />
      {program.slug === "it-foundations" && <CareerPathways />}
      {LABS[program.slug] && <TryItLab lab={LABS[program.slug]} />}
      {program.slug === "it-foundations" && LABS[program.slug] && <HeadsetPracticeNote />}
      <Curriculum program={program} />
      <Deliverables program={program} />
      <HowToJoin slug={program.slug} name={program.name} />
      {program.testimonial && <Testimonial testimonial={program.testimonial} />}
      {program.faqs && <ProgramFaq program={program} />}
      {program.hostCta && <HostCta cta={program.hostCta} />}
      {program.sponsorCta && <SponsorCta slug={program.slug} />}
      <ProgramCTA program={program} />
    </>
  );
}
