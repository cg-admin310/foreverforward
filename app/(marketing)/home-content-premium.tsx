"use client";

/**
 * Forever Forward — Home
 * Community-wide mission. Light-first and utility-forward: in ten seconds a
 * visitor should know what we do, see themselves in it, and know the next
 * step. The dark "observatory" look is used only as an accent (hero, the
 * Future Tech showcase, and the closing CTA band).
 *
 * Motion note: no scroll-linked transforms here. Everything is a one-shot
 * load-in or a whileInView reveal so scrolling stays smooth.
 */

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Check, Heart, Quote } from "lucide-react";
import {
  EASE,
  Eyebrow,
  Highlight,
  SectionHeading,
  Reveal,
  PrimaryButton,
  SecondaryButton,
  IconChip,
  PillarCard,
  UtilityGrid,
  CtaBand,
} from "@/components/marketing/blocks";
import { MISSION, PILLARS, FUTURE_TECH, COMMUNITY_TECH, ORG_SERVICES, EVENT_SERIES } from "@/lib/constants";
import { cn } from "@/lib/utils";

const CONTAINER = "mx-auto max-w-7xl px-5 sm:px-6 lg:px-8";

/** Gold emphasis tuned for dark backgrounds. */
function LightHighlight({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#F2A93B] via-[#FFC85C] to-[#F2A93B]">
      {children}
    </span>
  );
}

/** One-shot load-in for above-the-fold content. */
function FadeUp({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.75, delay, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ----------------------------------------------------------------------------
 * 1. Hero
 * ------------------------------------------------------------------------- */

const HERO_TRUST = ["Free for our community", "Greater Los Angeles", "501(c)(3) nonprofit"];

function Hero() {
  return (
    <section className="relative overflow-hidden bg-[#0A1533] ff-dark">
      <div className="absolute inset-0 bg-starfield opacity-60" aria-hidden />
      <div
        className="aurora-blob absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-[#F2A93B]/15"
        aria-hidden
      />

      <div className={cn(CONTAINER, "relative pt-28 pb-16 sm:pt-32 sm:pb-20 lg:pt-36 lg:pb-28")}>
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Copy */}
          <div className="lg:col-span-6">
            <FadeUp delay={0.05}>
              <Eyebrow light>Tech · Trades · Community</Eyebrow>
            </FadeUp>

            <FadeUp delay={0.15}>
              <h1 className="mt-5 text-[2.6rem] font-bold leading-[1.02] tracking-tight text-white sm:text-6xl lg:text-[4.25rem]">
                The future belongs to <LightHighlight>our community.</LightHighlight>
              </h1>
            </FadeUp>

            <FadeUp delay={0.28}>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75 sm:text-xl">
                {MISSION.short}
              </p>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/55 sm:text-base">
                For mothers, fathers, elders, teens, kids, and the organizations that serve them.
              </p>
            </FadeUp>

            <FadeUp delay={0.4} className="mt-8 flex flex-col gap-3 sm:flex-row">
              <PrimaryButton href="/programs">Find your program</PrimaryButton>
              <SecondaryButton href="/programs/tech-for-organizations" light>
                Bring us to your organization
              </SecondaryButton>
            </FadeUp>

            <FadeUp delay={0.52}>
              <ul className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-white/60">
                {HERO_TRUST.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#F2A93B]" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </FadeUp>
          </div>

          {/* Image */}
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1, delay: 0.25, ease: EASE }}
              className="relative"
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border border-[#F2A93B]/25 shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
                <Image
                  src="/images/community/home-hero.jpg"
                  alt="A multigenerational Black family, from a grandmother to a young boy, smiling around a robot arm, laptops, and a 3D printer"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A1533]/45 via-transparent to-transparent" />
              </div>
              <div className="absolute -bottom-5 left-5 right-5 sm:left-auto sm:right-6 rounded-2xl border border-[#F2A93B]/30 bg-[#0F1E45]/95 ff-dark px-4 py-3 shadow-xl">
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#FFC85C]">
                  Hands on, every age
                </p>
                <p className="mt-0.5 text-sm font-medium text-white">
                  AI · Robots · 3D printing · Satellites · The trades
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 2. What we do — four plain verbs
 * ------------------------------------------------------------------------- */

const VERBS = [
  {
    verb: "Introduce",
    icon: "rocket",
    line: "We bring tomorrow's tech into the neighborhood: AI, robots, 3D printers, satellites. Hands on, in plain language.",
    href: "/programs/future-tech",
    cta: "Future Tech",
  },
  {
    verb: "Train",
    icon: "certificate",
    line: "Free training toward real credentials like CompTIA Tech+, with HVAC, auto, and the skilled trades coming next.",
    href: "/programs/career-forward",
    cta: "Career Forward",
  },
  {
    verb: "Equip",
    icon: "network",
    line: "We give nonprofits, churches, schools, and community groups IT that works, AI that saves hours, and custom solutions.",
    href: "/programs/tech-for-organizations",
    cta: "Tech for Organizations",
  },
  {
    verb: "Gather",
    icon: "spark",
    line: "Making Moments: movie nights, outings, and takeovers that turn neighbors into a community that shows up.",
    href: "/events",
    cta: "Making Moments",
  },
] as const;

function WhatWeDo() {
  return (
    <section className="relative bg-[#F5F7FC] ff-light py-20 sm:py-28">
      <div className="absolute inset-0 bg-dots opacity-50" aria-hidden />
      <div className={cn(CONTAINER, "relative")}>
        <Reveal>
          <SectionHeading
            eyebrow="What we do"
            title="Here is what we do, in"
            highlight="plain words."
            intro="Four verbs. One goal: a community that doesn't just watch the future happen, but builds it."
          />
        </Reveal>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {VERBS.map((v, i) => (
            <Reveal key={v.verb} delay={i * 0.07} className="h-full">
              <Link
                href={v.href}
                className="group flex h-full flex-col rounded-3xl border border-[#D5DBEA] bg-white ff-light p-6 sm:p-7 transition-all duration-300 hover:border-[#F2A93B]/60 hover:shadow-[0_14px_40px_rgba(15,30,69,0.07)]"
              >
                <div className="flex items-center justify-between">
                  <IconChip icon={v.icon} />
                  <span className="text-outline-gold select-none text-3xl font-bold leading-none" aria-hidden>
                    0{i + 1}
                  </span>
                </div>
                <h3 className="mt-5 text-2xl font-semibold tracking-tight text-[#0F1E45]">{v.verb}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ff-muted)]">{v.line}</p>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-[var(--ff-secondary)] transition-colors group-hover:text-[var(--ff-accent)]">
                  {v.cta}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 3. The five pillars — bento (2 large + 3 standard)
 * ------------------------------------------------------------------------- */

const PILLAR_SPANS = [
  "lg:col-span-3",
  "lg:col-span-3",
  "lg:col-span-2",
  "lg:col-span-2",
  "md:col-span-2 lg:col-span-2",
];

function PillarsSection() {
  return (
    <section className="relative bg-[#ECEFF7] ff-light py-20 sm:py-28">
      <div className={CONTAINER}>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <Reveal>
            <SectionHeading
              eyebrow="Five ways in"
              title="Find your"
              highlight="place in it."
              intro="Everything we do lives under five pillars. Pick the one that sounds like you, or the people you love."
            />
          </Reveal>
          <Reveal delay={0.1} className="shrink-0">
            <SecondaryButton href="/programs">See every program</SecondaryButton>
          </Reveal>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-6">
          {PILLARS.map((pillar, i) => (
            <Reveal key={pillar.id} delay={(i % 3) * 0.07} className={cn("h-full", PILLAR_SPANS[i])}>
              <PillarCard pillar={pillar} showDescription={i < 2} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 4. Future Tech showcase — the dark accent section
 * ------------------------------------------------------------------------- */

function FutureTechShowcase() {
  return (
    <section className="relative overflow-hidden bg-[#0A1533] ff-dark py-20 sm:py-28">
      <div className="absolute inset-0 bg-starfield opacity-60" aria-hidden />
      <div
        className="absolute -left-48 top-24 hidden h-[36rem] w-[36rem] orbit-ring opacity-50 lg:block"
        aria-hidden
      />

      <div className={cn(CONTAINER, "relative")}>
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <Eyebrow light>Future Tech · For everyone</Eyebrow>
            <h2 className="mt-4 text-3xl font-semibold leading-[1.08] tracking-tight text-white sm:text-4xl lg:text-[2.75rem]">
              The next wave of technology should land with{" "}
              <LightHighlight>our community in the room.</LightHighlight>
            </h2>
            <p className="mt-5 text-base leading-relaxed text-white/70 sm:text-lg">
              We bring AI, robots, 3D printers, and satellites into the neighborhood, show exactly how
              they work, and teach you to use them. No experience needed. Every age welcome, from
              grandparents to grandkids.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <PrimaryButton href="/programs/future-tech">Explore Future Tech</PrimaryButton>
              <SecondaryButton href="/programs/future-tech-sessions" light>
                Join a session
              </SecondaryButton>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="relative aspect-[3/2] overflow-hidden rounded-3xl border border-white/10">
              <Image
                src="/images/community/future-tech.jpg"
                alt="Black community members of all ages exploring a humanoid robot, AI screens, and a rocket and satellite showcase"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </Reveal>
        </div>

        <div className="mt-14">
          <UtilityGrid items={FUTURE_TECH} light />
        </div>

        <Reveal className="mt-5">
          <div className="relative overflow-hidden rounded-3xl border border-white/10">
            <div className="relative aspect-[16/10] sm:aspect-[21/8]">
              <Image
                src="/images/community/orbit-night.jpg"
                alt="Neighbors on a rooftop at dusk watching a satellite cross the sky"
                fill
                sizes="(max-width: 1280px) 100vw, 80rem"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0A1533]/90 via-[#0A1533]/45 to-transparent" />
              <div className="absolute inset-0 flex items-end sm:items-center">
                <div className="max-w-lg p-6 sm:p-10">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#FFC85C]">
                    Look up tonight
                  </p>
                  <p className="mt-3 text-lg font-semibold leading-snug text-white sm:text-2xl">
                    The satellites crossing our sky carry the internet now. We&rsquo;ll show you how to
                    find them, and how it all works.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 5. Why technology is freedom + founder note
 * ------------------------------------------------------------------------- */

const FREEDOM_POINTS = [
  {
    title: "Create, not just consume",
    body: "Most of us were taught to scroll it, stream it, and pay for it. We teach you to build with it.",
  },
  {
    title: "Own your skills",
    body: "A credential and real, hands-on skills belong to you for life. Nobody can take them back.",
  },
  {
    title: "Build it here",
    body: "When our own people can build, the fixes for our neighborhoods get made in our neighborhoods.",
  },
] as const;

function FreedomSection() {
  return (
    <section className="relative bg-warm-glow py-20 sm:py-28">
      <div className={cn(CONTAINER, "relative")}>
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <Reveal>
              <SectionHeading
                eyebrow="Why it matters"
                title="Technology is"
                highlight="freedom."
                intro={
                  <>
                    The real power of technology is on the other side of the screen. When you can create,
                    you can start your own thing, set your own price, and fix what&rsquo;s broken on your
                    own block. We want the Black community, and every community like ours, building the
                    future instead of renting it.
                  </>
                }
              />
            </Reveal>

            <ul className="mt-10 grid gap-4 sm:grid-cols-3">
              {FREEDOM_POINTS.map((p, i) => (
                <Reveal key={p.title} delay={i * 0.07} className="h-full">
                  <li className="h-full rounded-3xl border border-[#D5DBEA] bg-white/80 ff-light p-5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F2A93B] text-[#0F1E45]">
                      <Check className="h-4 w-4" strokeWidth={3} />
                    </span>
                    <h3 className="mt-3 font-semibold text-[#0F1E45]">{p.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--ff-muted)]">{p.body}</p>
                  </li>
                </Reveal>
              ))}
            </ul>
          </div>

          <Reveal delay={0.12} className="lg:col-span-5">
            <figure className="relative h-full overflow-hidden rounded-[2rem] border border-[#F2A93B]/35 bg-[#FEF4E2] ff-light p-8 sm:p-10">
              <Quote className="h-10 w-10 text-[var(--ff-accent)]" aria-hidden />
              <blockquote className="mt-5">
                <p className="text-xl font-medium leading-relaxed text-[#0F1E45] sm:text-2xl">
                  {MISSION.founderNote}
                </p>
                <p className="mt-6 text-3xl font-bold tracking-tight sm:text-4xl">
                  <Highlight>{MISSION.mantra}</Highlight>
                </p>
              </blockquote>
              <figcaption className="mt-8 border-t border-[#F2A93B]/30 pt-5">
                <p className="font-semibold text-[#0F1E45]">Thomas &ldquo;TJ&rdquo; Wilform</p>
                <p className="text-sm text-[var(--ff-muted)]">Founder, Forever Forward</p>
              </figcaption>
              <Link
                href="/about"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ff-secondary)] transition-colors hover:text-[var(--ff-accent)]"
              >
                Read our story
                <ArrowRight className="h-4 w-4" />
              </Link>
            </figure>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 6. Tech for Organizations
 * ------------------------------------------------------------------------- */

function OrgsSection() {
  return (
    <section className="relative bg-[#F5F7FC] ff-light py-20 sm:py-28">
      <div className={CONTAINER}>
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <Reveal className="order-2 lg:order-1">
            <div className="relative aspect-[3/2] overflow-hidden rounded-3xl border border-[#D5DBEA]">
              <Image
                src="/images/community/tech-for-orgs.jpg"
                alt="A nonprofit team working alongside a tech partner, reviewing dashboards together"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </Reveal>

          <Reveal className="order-1 lg:order-2" delay={0.08}>
            <SectionHeading
              eyebrow={COMMUNITY_TECH.kicker}
              title="AI and tech help for"
              highlight="local organizations and businesses."
              intro={COMMUNITY_TECH.description}
            />
            <p className="mt-4 text-sm text-[var(--ff-muted)]">
              Already building with A New Day Foundation, Eve&rsquo;s Garden of Wellness, Jaden&rsquo;s Place,
              Carson Arts Foundation, Julia Lee Performing Arts Academy and more.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <PrimaryButton href="/our-work">See our work</PrimaryButton>
              <SecondaryButton href="/programs/tech-for-organizations">Bring us one task</SecondaryButton>
            </div>
          </Reveal>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ORG_SERVICES.map((s, i) => (
            <Reveal key={s.id} delay={(i % 3) * 0.06} className="h-full">
              <div className="flex h-full items-start gap-4 rounded-3xl border border-[#D5DBEA] bg-white ff-light p-5 sm:p-6">
                <IconChip icon={s.icon} className="h-11 w-11 rounded-xl" />
                <div>
                  <h3 className="font-semibold text-[#0F1E45]">{s.name}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--ff-muted)]">{s.description}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 7. Free tools — proof we solve real problems
 * Marigold is built by Forever Forward. CommonGround is a partner app.
 * ------------------------------------------------------------------------- */

const TOOLS = [
  {
    name: "Marigold",
    badge: "Built by Forever Forward · Free, always",
    tagline: "Their plan. Your language.",
    body: "Your child's IEP, decoded. Upload the plan your school gave you and Marigold explains it in plain language, then points your family to programs and supports that may fit your child.",
    who: "Parents and caregivers of kids with an IEP.",
    href: "/programs/marigold",
    cta: "Meet Marigold",
    image: "/images/programs/marigold-hero.jpg",
    alt: "A parent and child understanding an IEP together with Marigold",
  },
  {
    name: "CommonGround",
    badge: "A Forever Forward partner · Free to start",
    tagline: "Less conflict. More childhood.",
    body: "A co-parenting app that cools tense messages, keeps the schedule straight, splits shared costs, and keeps kids out of the middle.",
    who: "Co-parents raising kids across two homes.",
    href: "/programs/commonground",
    cta: "Meet CommonGround",
    image: "/images/programs/commonground-hero.jpg",
    alt: "A father laughing with his child, co-parenting at peace",
  },
] as const;

function ToolsSection() {
  return (
    <section className="relative bg-[#ECEFF7] ff-light py-20 sm:py-28">
      <div className={CONTAINER}>
        <Reveal>
          <SectionHeading
            eyebrow="Free tools for families"
            title="Real solutions to"
            highlight="real problems."
            intro="We don't just teach technology. We put it to work on the walls our families keep running into. Two tools are ready today, and we're building the next one right now."
          />
        </Reveal>

        <div className="mt-12 grid gap-5 lg:grid-cols-2">
          {TOOLS.map((t, i) => (
            <Reveal key={t.name} delay={i * 0.08} className="h-full">
              <Link
                href={t.href}
                className="group flex h-full flex-col overflow-hidden rounded-3xl border border-[#D5DBEA] bg-white ff-light transition-all duration-300 hover:border-[#F2A93B]/60 hover:shadow-[0_18px_50px_rgba(15,30,69,0.08)]"
              >
                <div className="relative aspect-[16/9] overflow-hidden">
                  <Image
                    src={t.image}
                    alt={t.alt}
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <span className="absolute left-4 top-4 rounded-full bg-white/90 ff-light px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0F1E45]">
                    {t.badge}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-6 sm:p-8">
                  <h3 className="text-2xl font-semibold tracking-tight text-[#0F1E45]">{t.name}</h3>
                  <p className="mt-1 font-medium text-[var(--ff-accent)]">{t.tagline}</p>
                  <p className="mt-3 leading-relaxed text-[var(--ff-muted)]">{t.body}</p>
                  <p className="mt-3 text-sm text-[var(--ff-subtle)]">
                    <span className="font-semibold text-[var(--ff-secondary)]">Who it&rsquo;s for:</span> {t.who}
                  </p>
                  <span className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-semibold text-[#0F1E45] transition-colors group-hover:text-[var(--ff-accent)]">
                    {t.cta}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-5">
          <div className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-dashed border-[#F2A93B]/50 bg-[#FEF4E2] ff-light p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="flex items-start gap-4">
              <IconChip icon="spark" className="bg-white ff-light" />
              <div>
                <p className="font-semibold text-[#0F1E45]">In development: Travis</p>
                <p className="mt-1 text-sm text-[var(--ff-muted)]">
                  An AI resource manager that will answer calls and match people to local help for housing,
                  food, jobs and child care.
                </p>
              </div>
            </div>
            <Link
              href="/about/travis"
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4"
            >
              Meet Travis
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 8. Making Moments
 * ------------------------------------------------------------------------- */

function MomentsSection() {
  return (
    <section className="relative bg-[#F5F7FC] ff-light py-20 sm:py-28">
      <div className={CONTAINER}>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <Reveal>
            <SectionHeading
              eyebrow="Making Moments"
              title="Joy is a"
              highlight="strategy."
              intro="Strong communities are built in moments, so we make them on purpose. Free events for families, grown folks, and the whole neighborhood."
            />
          </Reveal>
          <Reveal delay={0.1} className="shrink-0">
            <PrimaryButton href="/events">See upcoming events</PrimaryButton>
          </Reveal>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {EVENT_SERIES.map((s, i) => (
            <Reveal key={s.id} delay={i * 0.08} className="h-full">
              <Link
                href={s.href}
                className="group flex h-full flex-col overflow-hidden rounded-3xl border border-[#D5DBEA] bg-white ff-light transition-all duration-300 hover:border-[#F2A93B]/60 hover:shadow-[0_18px_50px_rgba(15,30,69,0.08)]"
              >
                <div className="relative aspect-[4/3] overflow-hidden">
                  <Image
                    src={s.image}
                    alt={`${s.name}: ${s.tagline}`}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <span className="absolute left-4 top-4 rounded-full bg-white/90 ff-light px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#0F1E45]">
                    {s.audience}
                  </span>
                  {s.flagship && (
                    <span className="absolute right-4 top-4 rounded-full bg-[#F2A93B] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#0F1E45]">
                      Flagship
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="text-xl font-semibold text-[#0F1E45] transition-colors group-hover:text-[var(--ff-accent)]">
                    {s.name}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-[var(--ff-accent)]">{s.tagline}</p>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--ff-muted)]">{s.description}</p>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-[#0F1E45] transition-colors group-hover:text-[var(--ff-accent)]">
                    See the series
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 9. Ways to get involved
 * ------------------------------------------------------------------------- */

type InvolveLink = { href: string; label: string };

const INVOLVE: readonly {
  title: string;
  icon: string;
  body: string;
  links: readonly InvolveLink[];
}[] = [
  {
    title: "Learn",
    icon: "book",
    body: "Join a program near you, or start a free online course tonight.",
    links: [
      { href: "/get-involved/enroll", label: "Join a program" },
      { href: "/network", label: "Start a free online course" },
    ],
  },
  {
    title: "Volunteer",
    icon: "crew",
    body: "Mentor a learner, teach what you know, lend your tech skills, or join the event crew.",
    links: [{ href: "/get-involved/volunteer", label: "Volunteer with us" }],
  },
  {
    title: "Partner",
    icon: "network",
    body: "Run our free courses with your members, or build something with us.",
    links: [
      { href: "/network/join-the-network", label: "Courses for organizations" },
      { href: "/get-involved/partner", label: "Become a partner" },
    ],
  },
  {
    title: "Donate",
    icon: "trophy",
    body: "Every tax-deductible dollar puts real technology and real training in real hands.",
    links: [{ href: "/get-involved/donate", label: "Give today" }],
  },
];

function GetInvolvedSection() {
  return (
    <section className="relative bg-[#ECEFF7] ff-light py-20 sm:py-28">
      <div className="absolute inset-0 bg-dots opacity-40" aria-hidden />
      <div className={cn(CONTAINER, "relative")}>
        <Reveal>
          <SectionHeading
            eyebrow="Get involved"
            title="There's a seat at the table"
            highlight="for you."
            intro="Come learn, come help, come build, or help someone else get in the door."
            align="center"
          />
        </Reveal>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {INVOLVE.map((item, i) => (
            <Reveal key={item.title} delay={i * 0.07} className="h-full">
              <div className="flex h-full flex-col rounded-3xl border border-[#D5DBEA] bg-white ff-light p-6 sm:p-7">
                <IconChip icon={item.icon} />
                <h3 className="mt-5 text-xl font-semibold text-[#0F1E45]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ff-muted)]">{item.body}</p>
                <div className="mt-auto flex flex-col gap-2 pt-6">
                  {item.links.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ff-secondary)] transition-colors hover:text-[var(--ff-accent)]"
                    >
                      {l.label}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </Link>
                  ))}
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-8 flex justify-center">
          <p className="inline-flex items-center gap-2 text-sm text-[var(--ff-subtle)]">
            <Heart className="h-4 w-4 text-[var(--ff-accent)]" aria-hidden />
            Forever Forward is a 501(c)(3) nonprofit. Gifts are tax-deductible.
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * Page
 * ------------------------------------------------------------------------- */

export function HomeContentPremium() {
  return (
    <>
      <Hero />
      <WhatWeDo />
      <PillarsSection />
      <FutureTechShowcase />
      <FreedomSection />
      <OrgsSection />
      <ToolsSection />
      <MomentsSection />
      <GetInvolvedSection />
      <CtaBand
        eyebrow="Forever forward"
        title="The future belongs to our community. Let's build it together."
        body="Find your program, or fund one for someone else. Either way, you move us forward."
        primary={{ href: "/programs", label: "Find your program" }}
        secondary={{ href: "/get-involved/donate", label: "Donate" }}
      />
    </>
  );
}
