"use client";

/**
 * Family Takeovers: the whole crew, and we rent out the fun spot.
 * Dark observatory hero, then light-first sections.
 * Families glance, they don't read.
 */

import { useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, CalendarDays, PartyPopper, Users } from "lucide-react";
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

function FtHero() {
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
          src="/images/events/ft-hero.jpg"
          alt="A family mid-air at a trampoline park, everyone laughing at the top of the bounce"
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
            <Eyebrow light>A Making Moments series · The whole crew</Eyebrow>
          </motion.div>

          <h1 className="mt-5 font-bold tracking-tight leading-[0.95]">
            <span className="block overflow-hidden">
              <motion.span
                className="block text-white text-[13vw] sm:text-7xl lg:text-8xl"
                initial={{ y: "105%" }}
                animate={{ y: 0 }}
                transition={{ duration: 0.9, delay: 0.3, ease: EASE }}
              >
                FAMILY
              </motion.span>
            </span>
            <span className="block overflow-hidden pb-2">
              <motion.span
                className="block text-transparent bg-clip-text bg-gradient-to-r from-[#F2A93B] via-[#FFC85C] to-[#F2A93B] animate-gradient text-[13vw] sm:text-7xl lg:text-8xl"
                initial={{ y: "105%" }}
                animate={{ y: 0 }}
                transition={{ duration: 0.9, delay: 0.45, ease: EASE }}
              >
                TAKEOVERS
              </motion.span>
            </span>
            <motion.span
              className="mt-3 block text-2xl sm:text-3xl font-semibold tracking-normal leading-snug text-white"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.6, ease: EASE }}
            >
              Family days out across Los Angeles
            </motion.span>
          </h1>

          <motion.p
            className="mt-5 max-w-2xl text-lg sm:text-xl text-white/75 leading-relaxed"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.7, ease: EASE }}
          >
            We rent out the whole fun spot. You bring everybody: kids, cousins,
            couples, grandparents, and the neighbors next door.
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
              See the next takeover
            </Link>
            <Link
              href="/get-involved/sponsor"
              className="group inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl border border-white/25 text-white font-semibold hover:border-[#F2A93B]/60 hover:bg-white/5 transition-colors"
            >
              <PartyPopper className="h-5 w-5 text-[var(--ff-accent)]" />
              Sponsor a takeover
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

const STRIP = [
  "Trampoline Parks",
  "Paintball",
  "Bowling",
  "VR Arcades",
  "Theme Parks",
  "Beach Days",
  "Block Parties",
];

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
 * 3. What it looks like
 * ------------------------------------------------------------------------- */

const TAKEOVERS = [
  {
    kicker: "The Squad",
    title: "Paintball, family edition.",
    text: "Cousins on your team, your uncle calling the play. Nobody forgets this one.",
    image: "/images/events/ft-paintball.jpg",
    alt: "A family paintball squad in masks and gear, huddled up planning their next move",
  },
  {
    kicker: "The Strike",
    title: "Bowling, whole crew loud.",
    text: "Lanes on us. Shoes on us. Bragging rights: you handle that part.",
    image: "/images/events/ft-bowling.jpg",
    alt: "A kid celebrating a strike while the whole family jumps up cheering behind them",
  },
  {
    kicker: "The Arcade",
    title: "Strap in, level up.",
    text: "VR headsets on. The whole family gets stuck inside the game.",
    image: "/images/events/ft-vr-arcade.jpg",
    alt: "A family wearing VR headsets together in a colorful arcade, arms raised mid-game",
  },
  {
    kicker: "The Park",
    title: "Ride till your legs shake.",
    text: "A full day at the theme park with the whole crew.",
    image: "/images/events/ft-theme-park.jpg",
    alt: "A family riding a theme park ride together, arms up and laughing",
  },
  {
    kicker: "The Shore",
    title: "Sand, sun, and a full crew.",
    text: "Beach days built for building sandcastles and bigger memories.",
    image: "/images/events/ft-beach-day.jpg",
    alt: "A family playing frisbee together on a beach boardwalk at sunset",
  },
] as const;

function WhatItLooksLike() {
  return (
    <section className="relative bg-[#F5F7FC] ff-light py-20 sm:py-28 overflow-hidden">
      <div className="absolute inset-0 bg-dots opacity-60" aria-hidden />
      <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="What a takeover looks like"
            title="The whole spot,"
            highlight="just for our people."
            intro="We book it, cover it, and open the doors. All you have to do is round up your crew."
          />
        </Reveal>

        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {TAKEOVERS.map((item, i) => (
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

          {/* Text card: the point */}
          <Reveal delay={0.16}>
            <article className="flex h-full flex-col justify-between rounded-3xl border border-[#F2A93B]/30 bg-[#FEF4E2] ff-light p-8">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white ff-light border border-[#F2A93B]/30">
                <Users className="h-5 w-5 text-[var(--ff-accent)]" />
              </span>
              <div className="mt-8">
                <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[var(--ff-accent)]">
                  The point
                </p>
                <h3 className="mt-2 font-semibold text-[#0F1E45] text-xl sm:text-2xl tracking-tight leading-snug">
                  Everybody in. Nobody watching from the car.
                </h3>
                <p className="mt-2 text-[var(--ff-muted)] leading-relaxed">Grandma included.</p>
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
            title="People remember the day"
            highlight="everybody showed up."
            intro="Kids remember who was there. A takeover gets everybody in one place, grandparents to toddlers, for a day nobody had to pay for or plan."
          />
        </Reveal>
        <Reveal delay={0.1}>
          <OutcomeStrip
            items={[
              "The whole spot, booked for us",
              "Room for the whole crew",
              "New friends for the kids and the grown-ups",
              "A day nobody forgets",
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

function FtCTA() {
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
                For the whole crew
              </p>
              <h2 className="mt-3 font-bold text-[#0F1E45] text-2xl sm:text-3xl leading-tight max-w-md">
                Bring everybody to the next one.
              </h2>
              <p className="mt-2 text-[#0F1E45]/80 max-w-md">
                When the whole place is ours, there&apos;s room for everybody.
                Check the calendar and save your family&apos;s spots.
              </p>
              <span className="mt-5 inline-flex items-center gap-2 font-semibold text-[#0F1E45]">
                See upcoming events
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
          </Reveal>

          <Reveal delay={0.1}>
            <Link
              href="/get-involved/sponsor"
              className="group relative block h-full rounded-3xl overflow-hidden border border-[#D5DBEA] bg-white ff-light p-8 sm:p-10 min-h-[15rem] hover:border-[#F2A93B]/60 hover:shadow-[0_18px_50px_rgba(15,30,69,0.08)] transition-all"
            >
              <p className="text-[var(--ff-accent)] text-xs font-semibold tracking-[0.3em] uppercase">
                For sponsors
              </p>
              <h2 className="mt-3 font-bold text-[#0F1E45] text-2xl sm:text-3xl leading-tight max-w-md">
                Rent the fun spot for a neighborhood.
              </h2>
              <p className="mt-2 text-[var(--ff-muted)] max-w-md">
                Sponsor the lanes, the park, the whole day. Families and neighbors
                just show up and play, no cost and no catch. Request our
                sponsorship packet and we&apos;ll plan it with you.
              </p>
              <span className="mt-5 inline-flex items-center gap-2 font-semibold text-[#0F1E45] group-hover:text-[var(--ff-accent)] transition-colors">
                Sponsor a takeover
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
          </Reveal>
        </div>

        <p className="mt-8 text-[var(--ff-muted)] text-sm">
          Forever Forward is a 501(c)(3). Takeovers are free for the families
          who come.
        </p>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * Page
 * ------------------------------------------------------------------------- */

export function FtContent() {
  return (
    <>
      <FtHero />
      <MarqueeStrip />
      <WhatItLooksLike />
      <WhyBlock />
      <FtCTA />
    </>
  );
}
