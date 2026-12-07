"use client";

/**
 * Forever Forward: Programs
 *
 * Programs are the in-person, get-together side of Forever Forward: nights
 * out, hair days, field trips, hands-on tech sessions, career workshops and
 * tools for parents. Courses are not here: every course lives in the Learning
 * Network (/network), and this page sends people there in one clear band.
 *
 * Order: Making Moments (with Crown Work as the showcase), Stories from My
 * Future, Future Tech (the one dark section), Career Forward, For parents,
 * then the Learning Network bridge and the way in for organizations.
 */

import { ProgramFinder } from "@/components/programs/program-finder";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, ArrowDown, ArrowUpRight, Sprout, Check } from "lucide-react";
import { FUTURE_TECH, EVENT_SERIES, PILLARS } from "@/lib/constants";
import { UMBRELLAS, type UmbrellaProgramCard } from "@/lib/data/umbrellas";
import { LEARNING_NETWORK, NETWORK_COURSES, PROVING_GROUND } from "@/lib/data/learning-network";
import {
  EASE,
  Eyebrow,
  Highlight,
  SectionHeading,
  Reveal,
  PrimaryButton,
  SecondaryButton,
  IconChip,
  UtilityGrid,
} from "@/components/marketing/blocks";
import { cn } from "@/lib/utils";

/* ----------------------------------------------------------------------------
 * Shared local bits
 * ------------------------------------------------------------------------- */

/** A program card: image, kind, name, who, blurb, link. */
function ProgramCard({
  card,
  light = false,
  index = 0,
  href,
  cta = "See the program",
}: {
  card: UmbrellaProgramCard;
  light?: boolean;
  index?: number;
  /** Defaults to the program page, /programs/[slug]. */
  href?: string;
  cta?: string;
}) {
  return (
    <Reveal delay={(index % 4) * 0.06} className="h-full">
      <Link
        href={href ?? `/programs/${card.slug}`}
        className={cn(
          "group flex h-full flex-col overflow-hidden rounded-3xl border transition-all duration-300",
          light
            ? "border-white/10 bg-white/[0.04] hover:border-[#F2A93B]/50 hover:bg-white/[0.07]"
            : "border-[#D5DBEA] bg-white ff-light hover:border-[#F2A93B]/60 hover:shadow-[0_18px_50px_rgba(15,30,69,0.08)]"
        )}
      >
        <div className="relative aspect-[16/10] overflow-hidden">
          <Image
            src={card.image}
            alt={card.imageAlt}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A1533]/50 via-transparent to-transparent" />
          <span className="absolute left-4 top-4 rounded-full bg-white/90 ff-light px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0F1E45] backdrop-blur">
            {card.kind}
          </span>
        </div>
        <div className="flex flex-1 flex-col p-6">
          <h3
            className={cn(
              "text-lg font-semibold transition-colors sm:text-xl",
              light ? "text-white group-hover:text-[#FFC85C]" : "text-[#0F1E45] group-hover:text-[var(--ff-accent)]"
            )}
          >
            {card.name}
          </h3>
          <p className={cn("mt-1 text-sm", light ? "text-white/55" : "text-[var(--ff-subtle)]")}>
            <span className={cn("font-semibold", light ? "text-[#FFC85C]" : "text-[var(--ff-secondary)]")}>For:</span>{" "}
            {card.who}
          </p>
          <p className={cn("mt-3 text-sm leading-relaxed", light ? "text-white/65" : "text-[var(--ff-muted)]")}>
            {card.blurb}
          </p>
          <span
            className={cn(
              "mt-auto inline-flex items-center gap-2 pt-5 text-sm font-semibold transition-colors",
              light ? "text-white group-hover:text-[#FFC85C]" : "text-[#0F1E45] group-hover:text-[var(--ff-accent)]"
            )}
          >
            {cta}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
        </div>
      </Link>
    </Reveal>
  );
}

/** Numbered section kicker + heading + "who it's for". */
function ProgramHeader({
  number,
  kicker,
  title,
  highlight,
  intro,
  who,
  light = false,
}: {
  number: string;
  kicker: string;
  title: string;
  highlight?: string;
  intro: string;
  who: string;
  light?: boolean;
}) {
  return (
    <Reveal>
      <SectionHeading eyebrow={`${number} · ${kicker}`} title={title} highlight={highlight} intro={intro} light={light} />
      <p className={cn("mt-4 max-w-3xl text-sm sm:text-base", light ? "text-white/60" : "text-[var(--ff-subtle)]")}>
        <span className={cn("font-semibold", light ? "text-[#FFC85C]" : "text-[var(--ff-secondary)]")}>
          Who it&rsquo;s for:
        </span>{" "}
        {who}
      </p>
    </Reveal>
  );
}

/* ----------------------------------------------------------------------------
 * 1. Hero
 * ------------------------------------------------------------------------- */

const JUMPS = [
  { href: "#making-moments", icon: "spark", kicker: "For everybody", name: "Making Moments", who: "Movie nights, hair days, outings, takeovers" },
  { href: "#stories-from-my-future", icon: "book", kicker: "Ages 6 to 12", name: "Stories from My Future", who: "Write a story. 3D-print the hero." },
  { href: "#future-tech", icon: "rocket", kicker: "Every age", name: "Future Tech", who: "AI, robots, 3D printing and space, up close" },
  { href: "#career-forward", icon: "briefcase", kicker: "For adults", name: "Career Forward", who: "Career events, workshops and field trips" },
  { href: "#for-parents", icon: "crew", kicker: "For parents", name: "Marigold + CommonGround", who: "IEP help and calmer co-parenting" },
] as const;

function ProgramsHero() {
  return (
    <section className="relative overflow-hidden bg-warm-glow pt-28 pb-16 sm:pt-36 sm:pb-20">
      <div className="absolute inset-0 bg-dots opacity-40" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <motion.div
          className="max-w-3xl"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE }}
        >
          <Eyebrow>Programs · Greater Los Angeles</Eyebrow>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tight text-[#0F1E45] sm:text-5xl lg:text-6xl">
            Get out. Get together. <Highlight>Get going.</Highlight>
          </h1>
          <p className="mt-6 text-base leading-relaxed text-[var(--ff-muted)] sm:text-lg">
            Programs are where Forever Forward shows up in person: dinner-and-a-movie nights, hair days for dads and their
            kids, field trips, hands-on tech sessions and career workshops. They&rsquo;re free for the people in them, and
            they&rsquo;re how a neighborhood starts to feel like a crew.
          </p>
        </motion.div>

        <motion.nav
          aria-label="Jump to a program"
          className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.15, ease: EASE }}
        >
          {JUMPS.map((p, i) => (
            <a
              key={p.href}
              href={p.href}
              className="group flex h-full flex-col rounded-3xl border border-[#D5DBEA] bg-white/90 ff-light p-5 transition-all duration-300 hover:border-[#F2A93B]/60 hover:shadow-[0_14px_40px_rgba(15,30,69,0.07)]"
            >
              <div className="flex items-start justify-between">
                <IconChip icon={p.icon} className="h-10 w-10 rounded-xl" />
                <span className="text-outline-gold select-none text-2xl font-bold leading-none" aria-hidden>
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <span className="mt-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--ff-accent)]">
                {p.kicker}
              </span>
              <span className="mt-1 font-semibold text-[#0F1E45] transition-colors group-hover:text-[var(--ff-accent)]">
                {p.name}
              </span>
              <span className="mt-1 text-xs leading-relaxed text-[var(--ff-muted)]">{p.who}</span>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-xs font-semibold text-[#0F1E45]">
                Jump to it
                <ArrowDown className="h-3.5 w-3.5 transition-transform group-hover:translate-y-0.5" />
              </span>
            </a>
          ))}
        </motion.nav>

        {/* The one line that keeps courses and programs apart */}
        <motion.div
          className="mt-5 flex flex-col gap-3 rounded-3xl border border-[#0F1E45]/10 bg-[#0F1E45] ff-dark px-6 py-5 sm:flex-row sm:items-center sm:justify-between"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.25, ease: EASE }}
        >
          <p className="text-sm leading-relaxed text-white/80 sm:text-base">
            <span className="font-semibold text-white">Looking for a course or a class?</span> Father Forward, Tech Ready
            Youth and every course we make live in the Learning Network.
          </p>
          <Link
            href={LEARNING_NETWORK.href}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#F2A93B] px-5 py-2.5 text-sm font-bold text-[#0F1E45] transition-colors hover:bg-[#FFC85C]"
          >
            Go to the Learning Network
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </Link>
        </motion.div>

        <p className="mt-6 text-sm text-[var(--ff-muted)]">
          Not sure which one fits?{" "}
          <a
            href="#not-sure"
            className="inline-flex items-center gap-1 font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4 hover:decoration-[#0F1E45]"
          >
            Tell us a little about you
            <ArrowDown className="h-3.5 w-3.5" aria-hidden />
          </a>
        </p>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 2. Making Moments, with Crown Work as the showcase
 * ------------------------------------------------------------------------- */

const CROWN_WORK_LEARN = [
  "Wash day, done right: wash, condition and detangle without the fight",
  "Keep his cut fresh between barber visits",
  "Ponytails and easy styles you can do before school",
];

function MakingMomentsSection() {
  const moments = PILLARS.find((p) => p.id === "moments")!;
  const crown = EVENT_SERIES.find((s) => s.id === "crown-work")!;
  const others = EVENT_SERIES.filter((s) => s.id !== "crown-work");
  return (
    <section id="making-moments" className="relative scroll-mt-20 bg-white ff-light py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <ProgramHeader
          number="01"
          kicker="Making Moments"
          title="Joy is a strategy."
          highlight="We plan it on purpose."
          intro="Strong families are built in moments: a dinner, a movie, a first fish, a fresh line-up. Making Moments puts them on the calendar all year, free, with your people front and center."
          who={moments.who}
        />

        {/* Showcase: Crown Work */}
        <Reveal delay={0.05}>
          <Link
            href={crown.href}
            className="group mt-12 grid overflow-hidden rounded-[2rem] border border-[#D5DBEA] bg-[#0F1E45] ff-dark transition-shadow duration-300 hover:shadow-[0_24px_60px_rgba(15,30,69,0.18)] lg:grid-cols-12"
          >
            <div className="relative min-h-[18rem] lg:col-span-6">
              <Image
                src={crown.image}
                alt="A barber showing a father how to style his child's hair"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div className="absolute left-5 top-5 flex flex-wrap gap-2">
                <span className="rounded-full bg-[#F2A93B] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0F1E45]">
                  New
                </span>
                <span className="rounded-full bg-white/90 ff-light px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0F1E45]">
                  {crown.audience}
                </span>
              </div>
            </div>
            <div className="flex flex-col p-7 sm:p-10 lg:col-span-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FFC85C]">What a Making Moment looks like</p>
              <h3 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Crown Work</h3>
              <p className="mt-2 text-base font-medium text-[#FFC85C]">A hair day for dads and their kids.</p>
              <p className="mt-4 text-base leading-relaxed text-white/75">
                A barber and a stylist show dads, granddads and uncles how to care for their kids&rsquo; hair, while the
                kids get free line-ups and ponytails and everybody plays. One afternoon, a real skill, and a morning
                routine that turns into time together.
              </p>
              <ul className="mt-6 space-y-2.5">
                {CROWN_WORK_LEARN.map((line) => (
                  <li key={line} className="flex gap-3 text-sm leading-relaxed text-white/80">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#FFC85C]" aria-hidden />
                    {line}
                  </li>
                ))}
              </ul>
              <span className="mt-auto inline-flex items-center gap-2 pt-8 text-sm font-semibold text-white transition-colors group-hover:text-[#FFC85C]">
                Get told when Crown Work is on
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        </Reveal>

        <Reveal>
          <p className="mt-14 text-lg font-semibold text-[#0F1E45]">More moments on the calendar</p>
        </Reveal>
        <div className="mt-5 grid gap-5 md:grid-cols-3">
          {others.map((series, i) => (
            <Reveal key={series.id} delay={i * 0.06} className="h-full">
              <Link
                href={series.href}
                className="group flex h-full flex-col overflow-hidden rounded-3xl border border-[#D5DBEA] bg-white ff-light transition-all duration-300 hover:border-[#F2A93B]/60 hover:shadow-[0_18px_50px_rgba(15,30,69,0.08)]"
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  <Image
                    src={series.image}
                    alt={`${series.name}: ${series.tagline}`}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0A1533]/50 via-transparent to-transparent" />
                  <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                    <span className="rounded-full bg-white/90 ff-light px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0F1E45] backdrop-blur">
                      {series.audience}
                    </span>
                    {series.flagship && (
                      <span className="rounded-full bg-[#F2A93B] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0F1E45]">
                        Flagship
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="text-lg font-semibold text-[#0F1E45] transition-colors group-hover:text-[var(--ff-accent)] sm:text-xl">
                    {series.name}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-[var(--ff-secondary)]">{series.tagline}</p>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--ff-muted)]">{series.description}</p>
                  <span className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-semibold text-[#0F1E45] transition-colors group-hover:text-[var(--ff-accent)]">
                    See {series.name}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
            <PrimaryButton href="/events">See what&rsquo;s coming up</PrimaryButton>
            <Link
              href="/get-involved/sponsor"
              className="text-sm font-semibold text-[var(--ff-secondary)] underline decoration-[#F2A93B]/50 underline-offset-4 hover:decoration-[#F2A93B]"
            >
              Want to host or sponsor a moment?
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 3. Stories from My Future
 * ------------------------------------------------------------------------- */

const SFMF_STEPS = [
  { title: "Dream it", text: "Invent a hero and the world they live in, with a mentor beside you." },
  { title: "Write it", text: "Build the whole story with an AI writing partner, in your own words." },
  { title: "Hold it", text: "Draw your hero, then watch it come off the 3D printer to take home." },
];

function StoriesSection() {
  return (
    <section id="stories-from-my-future" className="relative scroll-mt-20 overflow-hidden bg-[#F5F7FC] ff-light py-20 sm:py-28">
      <div className="absolute inset-0 bg-dots opacity-40" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <Reveal className="lg:col-span-5">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border border-[#D5DBEA] shadow-[0_18px_50px_rgba(15,30,69,0.08)]">
              <Image
                src="/images/programs/sfmf-character.jpg"
                alt="A child coloring a drawing of a caped superhero with colored pencils at a classroom desk"
                fill
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover"
              />
            </div>
          </Reveal>
          <div className="lg:col-span-7">
            <ProgramHeader
              number="02"
              kicker="Stories from My Future"
              title="Dream it. Write it."
              highlight="Hold it."
              intro="Kids become authors. They invent a hero, write a whole story with an AI writing partner, then 3D-print the character they drew. They walk out with a story they wrote and a hero they can hold."
              who="Kids 6 to 12. No strong reading or writing needed, just imagination."
            />
            <ol className="mt-8 grid gap-4 sm:grid-cols-3">
              {SFMF_STEPS.map((step, i) => (
                <Reveal key={step.title} as="li" delay={i * 0.06} className="rounded-3xl border border-[#D5DBEA] bg-white ff-light p-5">
                  <span className="text-outline-gold select-none text-2xl font-bold leading-none" aria-hidden>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <p className="mt-3 font-semibold text-[#0F1E45]">{step.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--ff-muted)]">{step.text}</p>
                </Reveal>
              ))}
            </ol>
            <Reveal>
              <div className="mt-8">
                <PrimaryButton href="/programs/stories-from-my-future">See Stories from My Future</PrimaryButton>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 4. Future Tech (the one dark showcase)
 * ------------------------------------------------------------------------- */

function FutureTechSection() {
  const futureTech = UMBRELLAS["future-tech"];
  const pillar = PILLARS.find((p) => p.id === "future-tech")!;
  return (
    <section id="future-tech" className="relative scroll-mt-20 overflow-hidden bg-[#0A1533] ff-dark py-20 sm:py-28">
      <div className="absolute inset-0 bg-starfield opacity-60" aria-hidden />
      <div
        className="aurora-blob absolute -right-40 top-10 h-[30rem] w-[30rem] rounded-full bg-[#F2A93B]/12"
        aria-hidden
      />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <ProgramHeader
          number="03"
          kicker="Future Tech"
          title="See tomorrow's tech."
          highlight="Then get your hands on it."
          intro="We bring AI, robots, 3D printers and satellite trackers to churches, community centers and schools, show exactly how they work, and hand them over. Come to a session, or go deeper in the eight-week lab."
          who={pillar.who}
          light
        />

        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {futureTech.programs.map((card, i) => (
            <ProgramCard key={card.slug} card={card} index={i} light />
          ))}
        </div>

        <Reveal>
          <h3 className="mt-16 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            What you&rsquo;ll get your hands on
          </h3>
          <p className="mt-2 max-w-2xl text-white/60">
            Six areas of technology, each with something practical you&rsquo;ll be able to do.
          </p>
        </Reveal>
        <UtilityGrid items={FUTURE_TECH} light className="mt-8" />

        <Reveal>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <PrimaryButton href="/programs/future-tech">Explore Future Tech</PrimaryButton>
            <SecondaryButton href="/programs/future-tech-sessions" light>
              Bring a session to your site
            </SecondaryButton>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 5. Career Forward: events, workshops and field trips
 * ------------------------------------------------------------------------- */

function CareerForwardSection() {
  const career = UMBRELLAS["career-forward"];
  const pillar = PILLARS.find((p) => p.id === "careers")!;
  return (
    <section id="career-forward" className="relative scroll-mt-20 bg-white ff-light py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <ProgramHeader
          number="04"
          kicker="Career Forward"
          title="Get in the room"
          highlight="where the jobs are."
          intro="Career Forward is the out-of-the-classroom side of a career: workshops where you build something real, field trips inside the places that hire, and time with the people who do the work. Built around work and family, never the other way around."
          who={pillar.who}
        />

        <div className="mt-12 grid gap-5 lg:grid-cols-12">
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-8">
            {career.programs.map((card, i) => (
              <ProgramCard key={card.slug} card={card} index={i} />
            ))}
          </div>

          {/* The training itself is a course, so it points to the network */}
          <Reveal delay={0.1} className="lg:col-span-4">
            <div className="flex h-full flex-col rounded-3xl border border-[#F2A93B]/35 bg-[#FEF4E2] ff-light p-7">
              <IconChip icon="book" />
              <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--ff-secondary)]">
                Ready to train?
              </p>
              <h3 className="mt-2 text-xl font-semibold leading-snug text-[#0F1E45]">
                The courses live in the Learning Network.
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ff-muted)]">
                Father Forward teaches the tech running your house and your job, what IT work asks and pays, and how to
                plan your next move. HVAC, auto and the skilled trades are next. Every course is taught as a class, with
                Proving Ground job simulators built in.
              </p>
              <Link
                href={LEARNING_NETWORK.href}
                className="group mt-auto inline-flex items-center gap-2 pt-6 text-sm font-semibold text-[#0F1E45] hover:text-[var(--ff-secondary)]"
              >
                See the courses
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </Reveal>
        </div>

        <Reveal>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
            <PrimaryButton href="/programs/career-forward">Explore Career Forward</PrimaryButton>
            <Link
              href="/get-involved/sponsor"
              className="text-sm font-semibold text-[var(--ff-secondary)] underline decoration-[#F2A93B]/50 underline-offset-4 hover:decoration-[#F2A93B]"
            >
              Host a workplace visit or send a speaker
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 6. For parents: Marigold (built by FF) + CommonGround (partner)
 * ------------------------------------------------------------------------- */

const PARENT_TOOLS = [
  {
    href: "/programs/marigold",
    image: "/images/programs/marigold-hero.jpg",
    alt: "A parent and child understanding an IEP together with Marigold",
    badge: "Built by Forever Forward · Free, always",
    eyebrow: "Marigold · Parents of kids with an IEP",
    title: "Your child's IEP, in plain language.",
    text: "Understand every line of the plan, know what to ask at the next meeting, and get matched to the right help. Free for every parent.",
    cta: "Explore Marigold",
  },
  {
    href: "/programs/commonground",
    image: "/images/programs/commonground-hero.jpg",
    alt: "A father laughing with his child, co-parenting at peace with CommonGround",
    badge: "A Forever Forward partner · Free to start",
    eyebrow: "CommonGround · Co-parents",
    title: "Co-parenting, made a whole lot calmer.",
    text: "Cools tense messages, keeps the schedule straight, and keeps the kids out of the middle. Free to start.",
    cta: "Explore CommonGround",
  },
] as const;

function ForParentsSection() {
  return (
    <section id="for-parents" className="relative scroll-mt-20 bg-[#ECEFF7] ff-light py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <ProgramHeader
          number="05"
          kicker="For parents"
          title="Help for the hard parts"
          highlight="of raising kids."
          intro="Some of the biggest barriers families face aren't about tech at all. So we point technology at them. Marigold is ours. CommonGround is a partner app we stand behind."
          who="Parents, guardians and co-parents."
        />

        <div className="mt-12 grid items-stretch gap-5 md:grid-cols-2">
          {PARENT_TOOLS.map((tool, i) => (
            <Reveal key={tool.href} delay={i * 0.08} className="h-full">
              <Link
                href={tool.href}
                className="group flex h-full flex-col overflow-hidden rounded-3xl border border-[#D5DBEA] bg-white ff-light transition-all duration-300 hover:border-[#F2A93B]/60 hover:shadow-[0_18px_50px_rgba(15,30,69,0.08)]"
              >
                <div className="relative aspect-[16/9] overflow-hidden">
                  <Image
                    src={tool.image}
                    alt={tool.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <span className="absolute left-4 right-4 top-4 w-fit rounded-full bg-[#F2A93B] px-3 py-1 text-[10px] font-bold uppercase leading-relaxed tracking-[0.14em] text-[#0F1E45]">
                    {tool.badge}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-6 sm:p-7">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--ff-secondary)]">
                    {tool.eyebrow}
                  </p>
                  <h3 className="mt-2 text-xl font-semibold leading-snug text-[#0F1E45] sm:text-2xl">{tool.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ff-muted)] sm:text-base">{tool.text}</p>
                  <span className="mt-auto inline-flex items-center gap-2 pt-5 font-semibold text-[#0F1E45] transition-colors group-hover:text-[var(--ff-accent)]">
                    {tool.cta}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.1}>
          <div className="mt-5 flex flex-col gap-4 rounded-3xl border border-[#D5DBEA] bg-white ff-light px-6 py-5 sm:flex-row sm:items-center">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#2B4C9B]/20 bg-[#E8EEFB] ff-light text-[var(--ff-secondary)]">
              <Sprout className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <p className="font-semibold text-[#0F1E45]">More tools are growing.</p>
              <p className="text-sm leading-relaxed text-[var(--ff-muted)]">
                We keep pointing technology at the everyday barriers our families run into. When the next one is ready, it
                lands here.
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 7. The Learning Network bridge: courses, Proving Ground, partners
 * ------------------------------------------------------------------------- */

function LearningNetworkBridge() {
  return (
    <section id="learning-network" className="relative scroll-mt-20 overflow-hidden bg-[#0F1E45] ff-dark py-20 sm:py-24">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(255,200,92,0.18),transparent_65%)]"
      />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <Reveal className="lg:col-span-7">
            <SectionHeading
              eyebrow="Courses live in the Learning Network"
              title="Want to learn it for real?"
              highlight="Take the class."
              intro={LEARNING_NETWORK.pitch}
              light
            />
          </Reveal>
          <Reveal delay={0.05} className="lg:col-span-5">
            <div className="rounded-3xl border border-white/10 bg-white/[0.05] p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FFC85C]">
                Inside every course: {PROVING_GROUND.name}
              </p>
              <p className="mt-2 text-lg font-semibold text-white">{PROVING_GROUND.tagline}</p>
              <p className="mt-2 text-sm leading-relaxed text-white/65">
                Job simulators for tech and the trades. Run a data center for a shift, bring a business back online, and in
                class, do the job on a headset in a virtual data center.
              </p>
              <Link
                href={PROVING_GROUND.href}
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-white underline decoration-[#F2A93B] decoration-2 underline-offset-4"
              >
                How Proving Ground works
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </Reveal>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {NETWORK_COURSES.map((c, i) => (
            <Reveal key={c.slug} delay={i * 0.06} className="h-full">
              <Link
                href={`/network/courses/${c.slug}`}
                className="group grid h-full overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] transition-all duration-300 hover:border-[#F2A93B]/50 hover:bg-white/[0.07] sm:grid-cols-[11rem_1fr]"
              >
                <div className="relative min-h-[10rem]">
                  <Image src={c.image} alt="" fill sizes="(max-width: 640px) 100vw, 176px" className="object-cover" />
                </div>
                <div className="flex flex-col p-6">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#FFC85C]">
                    {c.who} · {c.length}
                  </p>
                  <h3 className="mt-2 text-xl font-semibold text-white transition-colors group-hover:text-[#FFC85C]">
                    {c.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/65">{c.line}</p>
                  <span className="mt-auto inline-flex items-center gap-2 pt-4 text-sm font-semibold text-white">
                    See what&rsquo;s inside
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <PrimaryButton href={LEARNING_NETWORK.href}>Visit the Learning Network</PrimaryButton>
            <SecondaryButton href={LEARNING_NETWORK.partnerHref} light>
              Teach our courses at your organization
            </SecondaryButton>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 8. For organizations: two ways to work with us
 * ------------------------------------------------------------------------- */

const ORG_WAYS = [
  {
    icon: "crew",
    eyebrow: "Learning Network partner",
    title: "Teach our courses to your people.",
    text: "Join the network, get your staff trained to lead Father Forward or Tech Ready Youth, and run classes on your own branded member site. Trade courses come to partners first as they open.",
    href: LEARNING_NETWORK.partnerHref,
    cta: "Become a partner",
  },
  {
    icon: "network",
    eyebrow: "Tech for Organizations",
    title: "Get the tech and AI help you need.",
    text: "Bring us one task that eats your week. We build the fix with your team, put AI to work where it saves real hours, and leave you able to run it.",
    href: "/programs/tech-for-organizations",
    cta: "See Tech for Organizations",
  },
] as const;

function ForOrganizationsSection() {
  return (
    <section id="tech-for-organizations" className="relative scroll-mt-20 bg-white ff-light py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="For organizations"
            title="Churches, schools, nonprofits and community groups:"
            highlight="two ways in."
          />
        </Reveal>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {ORG_WAYS.map((way, i) => (
            <Reveal key={way.href} delay={i * 0.06} className="h-full">
              <Link
                href={way.href}
                className="group flex h-full flex-col rounded-3xl border border-[#D5DBEA] bg-[#F5F7FC] ff-light p-7 transition-all duration-300 hover:border-[#F2A93B]/60 hover:bg-white hover:shadow-[0_18px_50px_rgba(15,30,69,0.08)]"
              >
                <IconChip icon={way.icon} />
                <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--ff-secondary)]">
                  {way.eyebrow}
                </p>
                <h3 className="mt-2 text-xl font-semibold text-[#0F1E45] sm:text-2xl">{way.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-[var(--ff-muted)] sm:text-base">{way.text}</p>
                <span className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-semibold text-[#0F1E45] transition-colors group-hover:text-[var(--ff-accent)]">
                  {way.cta}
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
 * 9. Not sure? The program finder (instant, nothing saved), with the fit quiz
 *    linked for people who'd rather answer a few questions.
 * ------------------------------------------------------------------------- */

function NotSureSection() {
  return (
    <section id="not-sure" className="relative scroll-mt-20 bg-[#F5F7FC] ff-light py-16 sm:py-24" aria-label="Not sure where to start">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <Reveal>
          <Eyebrow>Not sure where to start?</Eyebrow>
          <div className="mt-5">
            <ProgramFinder />
          </div>
          <p className="mt-5 text-sm text-[var(--ff-muted)]">
            Rather answer a few questions?{" "}
            <Link
              href="/get-involved/assess"
              className="font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4 hover:decoration-[#0F1E45]"
            >
              Take the two-minute fit quiz
            </Link>{" "}
            and we&rsquo;ll point you to your first step.
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * Page
 * ------------------------------------------------------------------------- */

export function ProgramsContentPremium() {
  return (
    <>
      <ProgramsHero />
      <MakingMomentsSection />
      <StoriesSection />
      <FutureTechSection />
      <CareerForwardSection />
      <ForParentsSection />
      <LearningNetworkBridge />
      <ForOrganizationsSection />
      <NotSureSection />
    </>
  );
}
