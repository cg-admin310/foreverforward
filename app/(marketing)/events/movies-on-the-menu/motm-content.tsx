"use client";

/**
 * Movies on the Menu: the signature Making Moments night.
 * Cinema flavor: dark dusk hero, light-first story sections, one dark poster
 * showcase, and one job for everybody: be there.
 */

import { useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  Clapperboard,
  ChefHat,
  Ticket,
  Heart,
  CalendarClock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { NotifyForm } from "@/components/marketing/notify-form";
import {
  EASE,
  Eyebrow,
  OutcomeStrip,
  Reveal,
  SectionHeading,
} from "@/components/marketing/blocks";

/* ----------------------------------------------------------------------------
 * 1. Hero — the night, wide open
 * ------------------------------------------------------------------------- */

function MotmHero() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", "16%"]);
  const fade = useTransform(scrollYProgress, [0, 0.75], [1, 0]);

  return (
    <section ref={sectionRef} className="relative min-h-[100svh] bg-[#0A1533] ff-dark overflow-hidden">
      {/* Full-bleed night */}
      <motion.div style={{ y: imgY }} className="absolute -inset-y-[8%] inset-x-0">
        <Image
          src="/images/motm/motm-hero.jpg"
          alt="Families and neighbors at long candlelit dinner tables under string lights, watching a glowing outdoor movie screen at dusk"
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
            <Eyebrow light>A Making Moments signature night</Eyebrow>
          </motion.div>

          <h1 className="mt-5 font-bold tracking-tight leading-[0.95]">
            <span className="block overflow-hidden">
              <motion.span
                className="block text-white text-[11vw] sm:text-6xl lg:text-8xl"
                initial={{ y: "105%" }}
                animate={{ y: 0 }}
                transition={{ duration: 0.9, delay: 0.3, ease: EASE }}
              >
                MOVIES ON
              </motion.span>
            </span>
            <span className="block overflow-hidden pb-2">
              <motion.span
                className="block text-transparent bg-clip-text bg-gradient-to-r from-[#F2A93B] via-[#FFC85C] to-[#F2A93B] animate-gradient text-[11vw] sm:text-6xl lg:text-8xl"
                initial={{ y: "105%" }}
                animate={{ y: 0 }}
                transition={{ duration: 0.9, delay: 0.45, ease: EASE }}
              >
                THE MENU
              </motion.span>
            </span>
            <motion.span
              className="mt-3 block text-2xl sm:text-3xl font-semibold tracking-normal leading-snug text-white"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.6, ease: EASE }}
            >
              A free dinner-and-a-movie night in LA
            </motion.span>
          </h1>

          <motion.p
            className="mt-5 max-w-2xl text-lg sm:text-xl text-white/75 leading-relaxed"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.7, ease: EASE }}
          >
            Dinner by chefs who love what they do. A movie under the stars. Your
            people, front and center: families, couples, neighbors. Your only
            job is to show up and be present.
          </motion.p>

          <motion.div
            className="mt-8 flex flex-col sm:flex-row gap-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.85, ease: EASE }}
          >
            <a
              href="#now-showing"
              className="group inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] text-[#0F1E45] font-semibold shadow-[0_0_40px_rgba(242,169,59,0.3)] hover:shadow-[0_0_60px_rgba(242,169,59,0.5)] transition-shadow"
            >
              <Clapperboard className="h-5 w-5" />
              See what&apos;s showing
            </a>
            <Link
              href="/events"
              className="group inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl border border-white/25 text-white font-semibold hover:border-[#F2A93B]/60 hover:bg-white/5 transition-colors"
            >
              <Ticket className="h-5 w-5 text-[var(--ff-accent)]" />
              Grab seats for the next one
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
  "Now Seating",
  "Dinner Included",
  "Free, Always",
  "Chef-Made Menu",
  "Blankets Out",
  "Bring the Whole Crew",
];

function MarqueeStrip() {
  const row = [...STRIP, ...STRIP];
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
 * 3. Why it matters
 * ------------------------------------------------------------------------- */

const WHY_POINTS = [
  "Life piles up on parents, caregivers, and working folks, and presence is the first thing that gets squeezed out. So we clear the runway: dinner's handled, the movie's picked, the seats are saved. All you carry is your people.",
  "When the answer to \"how much?\" is \"nothing, you're our guest,\" that says you matter. No lecture, no catch. Just a warm night your crew will bring up at breakfast for a month.",
];

function WhyItMatters() {
  return (
    <section className="relative bg-[#F5F7FC] ff-light py-24 sm:py-32 overflow-hidden">
      <div className="absolute inset-0 bg-mesh" aria-hidden />
      <div className="relative max-w-5xl mx-auto px-5 sm:px-6 lg:px-8">
        <Reveal>
          <Eyebrow>Why this night exists</Eyebrow>
          <h2 className="mt-6 font-semibold text-[#0F1E45] text-3xl sm:text-5xl leading-[1.12] tracking-tight">
            Nobody remembers every dinner. They remember the night everyone was{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D98A1C] to-[#F2A93B]">
              all the way there.
            </span>
          </h2>
        </Reveal>

        <div className="mt-10 grid sm:grid-cols-2 gap-x-12 gap-y-6 max-w-4xl">
          {WHY_POINTS.map((text, i) => (
            <Reveal key={i} delay={0.15 + i * 0.1}>
              <p className="text-[var(--ff-muted)] text-base sm:text-lg leading-relaxed">{text}</p>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.2}>
          <OutcomeStrip
            title="Every night comes with"
            items={["A chef-made dinner", "A movie under the stars", "Your crew on the big screen", "Nothing to plan, nothing to pay"]}
            className="mt-12"
          />
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 4. The experience
 * ------------------------------------------------------------------------- */

const EXPERIENCE = [
  {
    icon: ChefHat,
    kicker: "The Menu",
    title: "Cooked like you're family.",
    text: "Chefs who love feeding people build a menu around the movie and plate it like your table is the premiere party. Because tonight, it is.",
    image: "/images/motm/motm-chef.jpg",
    alt: "A joyful chef flame-searing a dish at an outdoor event kitchen while kids watch in delight",
  },
  {
    icon: Heart,
    kicker: "The Point",
    title: "Made for memories, on purpose.",
    text: "Blankets out, string lights on, phones optional. We set the stage, your people make the movie.",
    image: "/images/motm/motm-memories.jpg",
    alt: "A father and daughter wrapped in one blanket, laughing over popcorn in the glow of the movie screen",
  },
];

function ExperienceSection() {
  return (
    <section className="relative bg-white ff-light py-24 sm:py-32 overflow-hidden">
      <div className="absolute inset-0 bg-dots opacity-50" aria-hidden />
      <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="The experience"
            title="We go all out."
            highlight="Here's what that looks like."
          />
        </Reveal>

        <div className="mt-16 space-y-16 sm:space-y-24">
          {EXPERIENCE.map((item, i) => {
            const flip = i % 2 === 1;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 44 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-12%" }}
                transition={{ duration: 0.9, ease: EASE }}
                className={cn(
                  "grid lg:grid-cols-2 gap-8 lg:gap-16 items-center",
                  flip && "lg:[direction:rtl]"
                )}
              >
                <div className="[direction:ltr]">
                  <div className="image-zoom relative aspect-[3/2] rounded-3xl overflow-hidden border border-[#D5DBEA] shadow-[0_18px_50px_rgba(15,30,69,0.08)]">
                    <Image
                      src={item.image}
                      alt={item.alt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover"
                    />
                  </div>
                </div>
                <div className="[direction:ltr]">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FEF4E2] ff-light border border-[#F2A93B]/30">
                      <item.icon className="h-5 w-5 text-[var(--ff-accent)]" />
                    </span>
                    <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[var(--ff-accent)]">
                      {item.kicker}
                    </p>
                  </div>
                  <h3 className="mt-5 font-semibold text-[#0F1E45] text-2xl sm:text-3xl lg:text-4xl leading-tight tracking-tight">
                    {item.title}
                  </h3>
                  <p className="mt-4 text-[var(--ff-muted)] text-base sm:text-lg leading-relaxed max-w-xl">
                    {item.text}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 5. The kinds of nights we host (our own photos; no studio posters)
 * ------------------------------------------------------------------------- */

const POSTERS = [
  {
    title: "Family night",
    line: "A movie the kids can quote and the grown folks still love. Bring the big blanket.",
    image: "/images/motm/night-family.jpg",
    alt: "A father and his two kids sharing a blanket at an outdoor movie night",
  },
  {
    title: "Grown folks' night",
    line: "A comedy for the adults, chairs out, laughing loud. Bring your funniest uncle.",
    image: "/images/motm/night-grown-folks.jpg",
    alt: "Adults laughing together in folding chairs at an outdoor movie night",
  },
  {
    title: "Under the stars",
    line: "The whole neighborhood on the grass, dinner first, the screen lighting up at dusk.",
    image: "/images/motm/night-under-stars.jpg",
    alt: "Families on blankets in a park at blue hour facing a big outdoor screen",
  },
];

function NowShowing() {
  return (
    <section id="now-showing" className="relative bg-[#0F1E45] ff-dark py-24 sm:py-32 overflow-hidden scroll-mt-20">
      <div className="absolute inset-0 bg-blueprint opacity-30" aria-hidden />
      <div
        className="aurora-blob absolute -bottom-40 left-1/4 w-[30rem] h-[30rem] rounded-full bg-[#2B4C9B]/12"
        aria-hidden
      />
      <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
          <div>
            <Eyebrow light>On the marquee</Eyebrow>
            <h2 className="mt-5 font-bold text-white text-4xl sm:text-6xl tracking-tight leading-[0.98]">
              Three kinds of nights
            </h2>
          </div>
          <div className="w-full max-w-sm">
            <p className="text-white/70 text-sm sm:text-base">
              Dates drop soon. Leave your email and you&apos;ll hear first.
            </p>
            <div className="mt-3">
              <NotifyForm source="movies-on-the-menu" label="Your email" button="Notify me" light />
            </div>
          </div>
        </div>

        <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {POSTERS.map((poster, i) => (
            <motion.article
              key={poster.title}
              initial={{ opacity: 0, y: 40, rotate: i === 1 ? 0 : i === 0 ? -1.5 : 1.5 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-10%" }}
              transition={{ duration: 0.85, delay: i * 0.12, ease: EASE }}
              whileHover={{ y: -10, rotate: 0 }}
              className="group relative"
            >
              <div className="grain-overlay relative aspect-[2/3] rounded-2xl overflow-hidden border border-[#F2A93B]/25 shadow-[0_20px_60px_rgba(0,0,0,0.5)] group-hover:shadow-[0_24px_80px_rgba(242,169,59,0.25)] transition-shadow duration-300">
                <Image
                  src={poster.image}
                  alt={poster.alt}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover"
                />
                {/* Holo sweep on hover */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-0 group-hover:opacity-40 transition-opacity">
                  <div className="holo-sweep absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-[#FFC85C]/30 to-transparent" />
                </div>
              </div>
              <div className="mt-4 flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-white font-semibold text-lg leading-snug">{poster.title}</h3>
                  <p className="mt-1 text-white/50 text-sm leading-relaxed">{poster.line}</p>
                </div>
                <span className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-[#F2A93B]/40 bg-[#F2A93B]/10 px-3 py-1.5 text-[11px] font-semibold tracking-wide uppercase text-[#FFC85C]">
                  <CalendarClock className="h-3.5 w-3.5" />
                  Date soon
                </span>
              </div>
            </motion.article>
          ))}
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mt-10 text-white/40 text-sm"
        >
          We announce each movie with its date. Got a movie your crew loves?{" "}
          <Link href="/contact" className="text-[#FFC85C] hover:underline">
            Pitch us.
          </Link>
        </motion.p>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 6. Closing CTA
 * ------------------------------------------------------------------------- */

function MotmCTA() {
  return (
    <section className="relative bg-[#ECEFF7] ff-light py-24 sm:py-28 overflow-hidden">
      <div className="absolute inset-0 bg-warm-glow" aria-hidden />
      <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-6">
          <Reveal>
            <Link
              href="/events"
              className="group relative block h-full rounded-3xl overflow-hidden border border-[#F2A93B]/40 bg-gradient-to-br from-[#F2A93B] to-[#FFC85C] p-8 sm:p-10 min-h-[15rem] hover:shadow-[0_18px_50px_rgba(242,169,59,0.35)] transition-shadow"
            >
              <p className="text-[#0F1E45]/70 text-xs font-semibold tracking-[0.3em] uppercase">
                For everybody
              </p>
              <h2 className="mt-3 font-bold text-[#0F1E45] text-2xl sm:text-3xl leading-tight max-w-md">
                Bring your crew to the next one.
              </h2>
              <p className="mt-2 text-[#0F1E45]/80 max-w-md">
                Seats are free, and registering saves yours. See what&apos;s on the calendar.
              </p>
              <span className="mt-5 inline-flex items-center gap-2 font-semibold text-[#0F1E45]">
                See upcoming events
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
          </Reveal>

          <Reveal delay={0.1}>
            <Link
              href="/get-involved/sponsor?interest=movie-night"
              className="group relative block h-full rounded-3xl overflow-hidden border border-[#D5DBEA] bg-white ff-light p-8 sm:p-10 min-h-[15rem] hover:border-[#F2A93B]/60 hover:shadow-[0_18px_50px_rgba(15,30,69,0.08)] transition-all"
            >
              <p className="text-[var(--ff-accent)] text-xs font-semibold tracking-[0.3em] uppercase">
                For sponsors
              </p>
              <h2 className="mt-3 font-bold text-[#0F1E45] text-2xl sm:text-3xl leading-tight max-w-md">
                Put a family in the front row.
              </h2>
              <p className="mt-2 text-[var(--ff-muted)] max-w-md">
                Sponsor a family movie night: dinner, seats, and the moment.
                Request our sponsorship packet and we&apos;ll plan it with you.
              </p>
              <span className="mt-5 inline-flex items-center gap-2 font-semibold text-[#0F1E45] group-hover:text-[var(--ff-accent)] transition-colors">
                Sponsor a night
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * Page
 * ------------------------------------------------------------------------- */

export function MotmContent() {
  return (
    <>
      <MotmHero />
      <MarqueeStrip />
      <WhyItMatters />
      <ExperienceSection />
      <NowShowing />
      <MotmCTA />
    </>
  );
}
