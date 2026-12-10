"use client";

/**
 * Off the Clock: grown-folks outings under the Making Moments banner.
 * Moms, dads, and adults. Dark observatory hero, then light-first sections.
 * Grown folks glance, they don't read.
 */

import { useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, CalendarDays, Handshake, Heart } from "lucide-react";
import {
  EASE,
  Eyebrow,
  OutcomeStrip,
  Reveal,
  SectionHeading,
} from "@/components/marketing/blocks";

/* ----------------------------------------------------------------------------
 * 1. Hero
 * ------------------------------------------------------------------------- */

function OtcHero() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", "16%"]);
  const fade = useTransform(scrollYProgress, [0, 0.75], [1, 0]);

  return (
    <section ref={sectionRef} className="relative min-h-[100svh] bg-[#0A1533] ff-dark overflow-hidden">
      <motion.div style={{ y: imgY }} className="absolute -inset-y-[8%] inset-x-0">
        <Image
          src="/images/events/otc-hero.jpg"
          alt="Four friends fishing off a pier at golden hour, laughing together around a cooler"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
      </motion.div>
      <div className="absolute inset-0 bg-gradient-to-t from-[#0A1533] via-[#0A1533]/45 to-[#0A1533]/60" />
      <div className="absolute inset-0 bg-starfield opacity-40" aria-hidden />

      <motion.div
        style={{ opacity: fade }}
        className="relative z-10 min-h-[100svh] flex flex-col justify-end"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 w-full pb-16 sm:pb-24">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2, ease: EASE }}
          >
            <Eyebrow light>A Making Moments series · Grown folks</Eyebrow>
          </motion.div>

          <h1 className="mt-5 font-bold tracking-tight leading-[0.95]">
            <span className="block overflow-hidden">
              <motion.span
                className="block text-white text-[13vw] sm:text-7xl lg:text-8xl"
                initial={{ y: "105%" }}
                animate={{ y: 0 }}
                transition={{ duration: 0.9, delay: 0.3, ease: EASE }}
              >
                OFF THE
              </motion.span>
            </span>
            <span className="block overflow-hidden pb-2">
              <motion.span
                className="block text-transparent bg-clip-text bg-gradient-to-r from-[#F2A93B] via-[#FFC85C] to-[#F2A93B] animate-gradient text-[13vw] sm:text-7xl lg:text-8xl"
                initial={{ y: "105%" }}
                animate={{ y: 0 }}
                transition={{ duration: 0.9, delay: 0.45, ease: EASE }}
              >
                CLOCK
              </motion.span>
            </span>
            <motion.span
              className="mt-3 block text-2xl sm:text-3xl font-semibold tracking-normal leading-snug text-white"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.6, ease: EASE }}
            >
              Outings for LA moms, dads and grown folks
            </motion.span>
          </h1>

          <motion.p
            className="mt-5 max-w-2xl text-lg sm:text-xl text-white/75 leading-relaxed"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.7, ease: EASE }}
          >
            No pressure. No agenda. Just good company, doing something worth
            leaving the house for.
          </motion.p>

          <motion.div
            className="mt-8 flex flex-col sm:flex-row gap-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.85, ease: EASE }}
          >
            <Link
              href="/events"
              className="group inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] text-[#0F1E45] font-semibold shadow-[0_0_40px_rgba(242,169,59,0.3)] hover:shadow-[0_0_60px_rgba(242,169,59,0.5)] transition-shadow"
            >
              <CalendarDays className="h-5 w-5" />
              See the next outing
            </Link>
            <Link
              href="/get-involved/enroll"
              className="group inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl border border-white/25 text-white font-semibold hover:border-[#F2A93B]/60 hover:bg-white/5 transition-colors"
            >
              <Handshake className="h-5 w-5 text-[var(--ff-accent)]" />
              Join the crew
            </Link>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 2. Marquee strip
 * ------------------------------------------------------------------------- */

const STRIP = ["Fishing Trips", "Golf", "Range Days", "Game Nights", "Paintball", "Good Company"];

function MarqueeStrip() {
  const row = [...STRIP, ...STRIP, ...STRIP];
  return (
    <div className="relative bg-[#F2A93B] py-3.5 overflow-hidden border-y border-[#D98A1C]">
      <div className="animate-marquee flex w-max items-center gap-8 pr-8">
        {row.map((item, i) => (
          <span key={i} className="flex items-center gap-8 shrink-0">
            <span className="text-[#0F1E45] font-semibold text-sm sm:text-base tracking-[0.18em] uppercase whitespace-nowrap">
              {item}
            </span>
            <span className="text-[#0F1E45]/50 text-lg leading-none" aria-hidden>
              ★
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * 3. What a day looks like
 * ------------------------------------------------------------------------- */

const OUTINGS = [
  {
    kicker: "The Pier",
    title: "Cast a line, let it go quiet.",
    text: "Fishing trips where the only rush is the bite.",
    image: "/images/events/otc-fishing.jpg",
    alt: "Two friends fishing off a pier at golden hour, close on their hands and the rods",
  },
  {
    kicker: "The Green",
    title: "Eighteen holes, zero pressure.",
    text: "Golf mornings that have a way of turning into golf all-days. First-timers welcome.",
    image: "/images/events/otc-golf.jpg",
    alt: "Two friends golfing together on a green fairway at golden hour",
  },
  {
    kicker: "The Range",
    title: "Step up. Take aim.",
    text: "Range days where nobody needs to know what they're doing yet. That's half the fun.",
    image: "/images/events/otc-range.jpg",
    alt: "An instructor showing two adults how to hold a compound bow at an indoor archery range",
  },
  {
    kicker: "Game Night",
    title: "Slow down. Talk it out.",
    text: "Dominoes, cards, and conversation that goes somewhere.",
    image: "/images/events/otc-lounge.jpg",
    alt: "Friends laughing over a game of dominoes in a warm, book-lined lounge",
  },
  {
    kicker: "The Field",
    title: "Suit up, split up, go to work.",
    text: "Paintball with the crew. Bragging rights stay on the line.",
    image: "/images/events/otc-paintball.jpg",
    alt: "A group of adults playing paintball together in a wooded field at golden hour",
  },
] as const;

function WhatADayLooksLike() {
  return (
    <section className="relative bg-[#F5F7FC] ff-light py-20 sm:py-28 overflow-hidden">
      <div className="absolute inset-0 bg-dots opacity-60" aria-hidden />
      <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="What an outing looks like"
            title="Grown-folks time,"
            highlight="on the calendar."
            intro="Moms, dads, couples, and any adult who could use a day that's just for them. Come with a friend or come solo and meet the crew."
          />
        </Reveal>

        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {OUTINGS.map((item, i) => (
            <Reveal key={item.title} delay={(i % 3) * 0.08}>
              <article className="group h-full overflow-hidden rounded-3xl border border-[#D5DBEA] bg-white ff-light hover:border-[#F2A93B]/60 hover:shadow-[0_18px_50px_rgba(15,30,69,0.08)] transition-all duration-300">
                <div className="relative aspect-[3/2] overflow-hidden">
                  <Image
                    src={item.image}
                    alt={item.alt}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-6">
                  <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[var(--ff-accent)]">
                    {item.kicker}
                  </p>
                  <h3 className="mt-2 font-semibold text-[#0F1E45] text-xl tracking-tight">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-[var(--ff-muted)] leading-relaxed">{item.text}</p>
                </div>
              </article>
            </Reveal>
          ))}

          {/* Text card: the fellowship */}
          <Reveal delay={0.16}>
            <article className="flex h-full flex-col justify-between rounded-3xl border border-[#F2A93B]/30 bg-[#FEF4E2] ff-light p-8">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white ff-light border border-[#F2A93B]/30">
                <Heart className="h-5 w-5 text-[var(--ff-accent)]" />
              </span>
              <div className="mt-8">
                <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[var(--ff-accent)]">
                  The fellowship
                </p>
                <h3 className="mt-2 font-semibold text-[#0F1E45] text-xl sm:text-2xl tracking-tight leading-snug">
                  Some days you learn something. Some days you just talk.
                </h3>
                <p className="mt-2 text-[var(--ff-muted)] leading-relaxed">Both count.</p>
              </div>
            </article>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 4. Why it exists
 * ------------------------------------------------------------------------- */

function WhyBlock() {
  return (
    <section className="relative bg-white ff-light py-20 sm:py-28 overflow-hidden">
      <div className="relative max-w-5xl mx-auto px-5 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="Why this exists"
            title="Grown folks pour out all week."
            highlight="This is where we refill."
            intro="Parents, caregivers, and working adults carry a lot. A day off the clock with good people sends you home lighter, and the people who count on you feel it."
          />
        </Reveal>
        <Reveal delay={0.1}>
          <OutcomeStrip
            items={[
              "A day built around you",
              "New people in your corner",
              "A few new skills",
              "Zero agenda",
            ]}
            className="mt-10"
          />
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 5. Closing CTA
 * ------------------------------------------------------------------------- */

function OtcCTA() {
  return (
    <section className="relative bg-[#ECEFF7] ff-light py-20 sm:py-28 overflow-hidden">
      <div className="absolute inset-0 bg-warm-glow" aria-hidden />
      <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-6">
          <Reveal>
            <Link
              href="/events"
              className="group relative block h-full rounded-3xl overflow-hidden border border-[#F2A93B]/40 bg-gradient-to-br from-[#F2A93B] to-[#FFC85C] p-8 sm:p-10 min-h-[15rem] hover:shadow-[0_18px_50px_rgba(242,169,59,0.35)] transition-shadow"
            >
              <p className="text-[#0F1E45]/70 text-xs font-semibold tracking-[0.3em] uppercase">
                For grown folks
              </p>
              <h2 className="mt-3 font-bold text-[#0F1E45] text-2xl sm:text-3xl leading-tight max-w-md">
                Pull up to the next one.
              </h2>
              <p className="mt-2 text-[#0F1E45]/80 max-w-md">
                Check the calendar and claim a spot. Moms, dads, and any adult
                ready for a day off the clock.
              </p>
              <span className="mt-5 inline-flex items-center gap-2 font-semibold text-[#0F1E45]">
                See upcoming events
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
          </Reveal>

          <Reveal delay={0.1}>
            <Link
              href="/get-involved/sponsor?interest=outing"
              className="group relative block h-full rounded-3xl overflow-hidden border border-[#D5DBEA] bg-white ff-light p-8 sm:p-10 min-h-[15rem] hover:border-[#F2A93B]/60 hover:shadow-[0_18px_50px_rgba(15,30,69,0.08)] transition-all"
            >
              <p className="text-[var(--ff-accent)] text-xs font-semibold tracking-[0.3em] uppercase">
                For sponsors
              </p>
              <h2 className="mt-3 font-bold text-[#0F1E45] text-2xl sm:text-3xl leading-tight max-w-md">
                Send someone on the trip.
              </h2>
              <p className="mt-2 text-[var(--ff-muted)] max-w-md">
                Sponsor the boat, the range, the round. A parent or neighbor gets
                a day that fills them back up, and goes home lighter for the
                people who count on them. Request our sponsorship packet to
                start.
              </p>
              <span className="mt-5 inline-flex items-center gap-2 font-semibold text-[#0F1E45] group-hover:text-[var(--ff-accent)] transition-colors">
                Sponsor an outing
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
          </Reveal>
        </div>

        <p className="mt-8 text-[var(--ff-muted)] text-sm">
          Forever Forward is a 501(c)(3). Outings are free for the adults in our
          programs.
        </p>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * Page
 * ------------------------------------------------------------------------- */

export function OtcContent() {
  return (
    <>
      <OtcHero />
      <MarqueeStrip />
      <WhatADayLooksLike />
      <WhyBlock />
      <OtcCTA />
    </>
  );
}
