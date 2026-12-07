"use client";

/**
 * Forever Forward — Programs Hub
 * Community redesign: organized around the five pillars. Light-first, with
 * Future Tech as the single dark showcase section. Every section answers who
 * it's for, what you get, and where to go next.
 */

import { ProgramFinder } from "@/components/programs/program-finder";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, ArrowDown, Sprout } from "lucide-react";
import {
  MISSION,
  PILLARS,
  CAREER_PATHWAYS,
  FUTURE_TECH,
  ORG_SERVICES,
  EVENT_SERIES,
} from "@/lib/constants";
import { UMBRELLAS, type UmbrellaProgramCard } from "@/lib/data/umbrellas";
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

type PillarId = (typeof PILLARS)[number]["id"];

function getPillar(id: PillarId) {
  return PILLARS.find((p) => p.id === id) ?? PILLARS[0];
}

/* ----------------------------------------------------------------------------
 * Shared local bits
 * ------------------------------------------------------------------------- */

/** Section header for a pillar: number + kicker, name, description, who. */
function PillarHeader({
  id,
  number,
  light = false,
}: {
  id: PillarId;
  number: string;
  light?: boolean;
}) {
  const pillar = getPillar(id);
  return (
    <Reveal>
      <SectionHeading
        eyebrow={`${number} · ${pillar.kicker}`}
        title={`${pillar.name}.`}
        highlight={pillar.headline}
        intro={pillar.description}
        light={light}
      />
      <p className={cn("mt-4 max-w-3xl text-sm sm:text-base", light ? "text-white/60" : "text-[var(--ff-subtle)]")}>
        <span className={cn("font-semibold", light ? "text-[#FFC85C]" : "text-[var(--ff-secondary)]")}>
          Who it&rsquo;s for:
        </span>{" "}
        {pillar.who}
      </p>
    </Reveal>
  );
}

/** A program card from an umbrella: image, kind, name, who, blurb, link. */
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

/* ----------------------------------------------------------------------------
 * 1. Hero — find your way forward
 * ------------------------------------------------------------------------- */

const ANCHORS: Record<PillarId, string> = {
  careers: "#career-forward",
  "future-tech": "#future-tech",
  youth: "#tech-ready-youth",
  orgs: "#tech-for-organizations",
  moments: "#making-moments",
};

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
          <Eyebrow>Programs · Greater Los Angeles + virtual</Eyebrow>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tight text-[#0F1E45] sm:text-5xl lg:text-6xl">
            Find your <Highlight>way forward.</Highlight>
          </h1>
          <p className="mt-6 text-base leading-relaxed text-[var(--ff-muted)] sm:text-lg">
            {MISSION.short} Five ways in. Pick the one that fits you today.
          </p>
        </motion.div>

        <motion.nav
          aria-label="Jump to a pillar"
          className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.15, ease: EASE }}
        >
          {PILLARS.map((p, i) => (
            <a
              key={p.id}
              href={ANCHORS[p.id]}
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

        <div className="mt-6 flex flex-col gap-3 text-sm text-[var(--ff-muted)] sm:flex-row sm:items-center sm:gap-8">
          <p>
            Not sure which one fits?{" "}
            <a
              href="#not-sure"
              className="inline-flex items-center gap-1 font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4 hover:decoration-[#0F1E45]"
            >
              Tell us a little about you
              <ArrowDown className="h-3.5 w-3.5" aria-hidden />
            </a>
          </p>
          <p>
            Also here:{" "}
            <a
              href="#free-tools"
              className="font-semibold text-[#0F1E45] underline decoration-[#F2A93B]/50 underline-offset-4 hover:decoration-[#F2A93B]"
            >
              free tools for families
            </a>
            , including one we built ourselves.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 2. Career Forward
 * ------------------------------------------------------------------------- */

function CareerForwardSection() {
  const career = UMBRELLAS["career-forward"];
  return (
    <section id="career-forward" className="relative scroll-mt-20 bg-white ff-light py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <PillarHeader id="careers" number="01" />

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {career.programs.map((card, i) => (
            <ProgramCard key={card.slug} card={card} index={i} />
          ))}
        </div>

        {/* Career pathways: IT open, trades coming */}
        <Reveal delay={0.05}>
          <div className="mt-10 grid overflow-hidden rounded-[2rem] border border-[#D5DBEA] bg-[#ECEFF7] ff-light lg:grid-cols-12">
            <div className="relative min-h-[16rem] lg:col-span-5">
              <Image
                src="/images/community/trades.jpg"
                alt="A woman servicing an HVAC unit while a man wires an electrical panel"
                fill
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover"
              />
            </div>
            <div className="p-6 sm:p-8 lg:col-span-7 lg:p-10">
              <Eyebrow>Career pathways</Eyebrow>
              <h3 className="mt-3 text-2xl font-semibold tracking-tight text-[#0F1E45] sm:text-3xl">
                IT is open now. The trades are next.
              </h3>
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {CAREER_PATHWAYS.map((path) => (
                  <li key={path.id} className="rounded-2xl border border-[#D5DBEA] bg-white ff-light p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-semibold text-[#0F1E45]">{path.name}</p>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em]",
                          path.status === "open"
                            ? "bg-[#E8EEFB] ff-light text-[var(--ff-secondary)]"
                            : "bg-[#FEF4E2] ff-light text-[var(--ff-accent)]"
                        )}
                      >
                        {path.status === "open" ? "Open now" : "Coming soon"}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--ff-muted)]">{path.detail}</p>
                  </li>
                ))}
              </ul>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <PrimaryButton href="/programs/career-forward">Explore Career Forward</PrimaryButton>
                <Link
                  href="/contact"
                  className="text-sm font-semibold text-[var(--ff-secondary)] transition-colors hover:text-[var(--ff-secondary)]"
                >
                  Know a trade? Help us build it.
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 3. Future Tech (the one dark showcase)
 * ------------------------------------------------------------------------- */

function FutureTechSection() {
  const futureTech = UMBRELLAS["future-tech"];
  return (
    <section id="future-tech" className="relative scroll-mt-20 overflow-hidden bg-[#0A1533] ff-dark py-20 sm:py-28">
      <div className="absolute inset-0 bg-starfield opacity-60" aria-hidden />
      <div
        className="aurora-blob absolute -right-40 top-10 h-[30rem] w-[30rem] rounded-full bg-[#F2A93B]/12"
        aria-hidden
      />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <PillarHeader id="future-tech" number="02" light />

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
              Find a session near you
            </SecondaryButton>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 4. Tech-Ready Youth
 * ------------------------------------------------------------------------- */

function TechReadyYouthSection() {
  const youth = UMBRELLAS["tech-ready-youth"];
  const course = youth.onlineCourse;
  const courseCard: UmbrellaProgramCard | null =
    course && youth.onlineCourseAsDoor && course.image
      ? {
          slug: course.href,
          name: course.name,
          tagline: course.tagline,
          blurb: `${course.blurb} ${course.fineprint ?? ""}`.trim(),
          kind: course.kind,
          who: course.who,
          image: course.image,
          imageAlt: course.imageAlt ?? course.name,
          icon: course.icon,
        }
      : null;
  return (
    <section id="tech-ready-youth" className="relative scroll-mt-20 bg-[#ECEFF7] ff-light py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <PillarHeader id="youth" number="03" />

        <div
          className={
            courseCard
              ? "mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3"
              : "mt-12 grid gap-5 md:grid-cols-2"
          }
        >
          {youth.programs.map((card, i) => (
            <ProgramCard key={card.slug} card={card} index={i} />
          ))}
          {courseCard && course && (
            <ProgramCard
              card={courseCard}
              index={youth.programs.length}
              href={course.href}
              cta={course.linkLabel}
            />
          )}
        </div>

        <Reveal>
          <div className="mt-10">
            <PrimaryButton href="/programs/tech-ready-youth">Explore Tech-Ready Youth</PrimaryButton>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 5. Tech for Organizations
 * ------------------------------------------------------------------------- */

function TechForOrgsSection() {
  return (
    <section id="tech-for-organizations" className="relative scroll-mt-20 bg-white ff-light py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-6">
            <PillarHeader id="orgs" number="04" />
            <Reveal delay={0.05}>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <PrimaryButton href="/programs/tech-for-organizations">
                  Explore Tech for Organizations
                </PrimaryButton>
                <SecondaryButton href="/get-involved/partner">Partner with us</SecondaryButton>
              </div>
            </Reveal>
          </div>
          <Reveal delay={0.1} className="lg:col-span-6">
            <div className="relative aspect-[3/2] overflow-hidden rounded-3xl border border-[#D5DBEA] shadow-[0_18px_50px_rgba(15,30,69,0.08)]">
              <Image
                src="/images/community/tech-for-orgs.jpg"
                alt="A nonprofit team working alongside a tech partner, reviewing dashboards together"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </Reveal>
        </div>

        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ORG_SERVICES.map((s, i) => (
            <li key={s.id}>
              <Reveal delay={(i % 3) * 0.06} className="h-full">
                <div className="h-full rounded-3xl border border-[#D5DBEA] bg-[#F5F7FC] ff-light p-6">
                  <IconChip icon={s.icon} />
                  <h3 className="mt-4 text-lg font-semibold text-[#0F1E45]">{s.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ff-muted)]">{s.description}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 6. Making Moments
 * ------------------------------------------------------------------------- */

function MakingMomentsSection() {
  return (
    <section id="making-moments" className="relative scroll-mt-20 overflow-hidden bg-[#F5F7FC] ff-light py-20 sm:py-28">
      <div className="absolute inset-0 bg-dots opacity-40" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <PillarHeader id="moments" number="05" />

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {EVENT_SERIES.map((series, i) => (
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
                  <p className="mt-1 text-sm font-medium text-[var(--ff-accent)]">{series.tagline}</p>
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
          <div className="mt-10">
            <PrimaryButton href="/events">See all events</PrimaryButton>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 7. Free tools for families — Marigold (built by FF) + CommonGround (partner)
 * ------------------------------------------------------------------------- */

const TECH_TOOLS = [
  {
    href: "/programs/marigold",
    image: "/images/programs/marigold-hero.jpg",
    alt: "A parent and child understanding an IEP together with Marigold",
    badge: "Built by Forever Forward · Free, always",
    eyebrow: "Marigold · For Youth & Families",
    title: "Your child's IEP, in plain language.",
    text: "Decode the plan, understand every line, and get matched to the right resources. Free for every parent.",
    cta: "Explore Marigold",
  },
  {
    href: "/programs/commonground",
    image: "/images/programs/commonground-hero.jpg",
    alt: "A father laughing with his child, co-parenting at peace with CommonGround",
    badge: "A Forever Forward partner · Free to start",
    eyebrow: "CommonGround · For Families",
    title: "Co-parenting, made a whole lot calmer.",
    text: "Cools tense messages, keeps the schedule straight, and keeps kids out of the middle. Free to start.",
    cta: "Explore CommonGround",
  },
] as const;

function FreeToolsSection() {
  return (
    <section id="free-tools" className="relative scroll-mt-20 bg-[#ECEFF7] ff-light py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="Free tools for families"
            title="Free tools we built"
            highlight="for families."
            intro="Forever Forward builds and backs technology that solves problems families actually face. Marigold is ours, built by Forever Forward. CommonGround is a partner app we stand behind."
          />
        </Reveal>

        <div className="mt-12 grid items-stretch gap-5 md:grid-cols-2">
          {TECH_TOOLS.map((tool, i) => (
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
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--ff-accent)]">
                    {tool.eyebrow}
                  </p>
                  <h3 className="mt-2 text-xl font-semibold leading-snug text-[#0F1E45] sm:text-2xl">
                    {tool.title}
                  </h3>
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
                We keep pointing today&rsquo;s technology at the everyday barriers our community runs
                into. When the next one is ready, it lands here.
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 8. Not sure? One block: the program finder (instant, nothing saved), with
 *    the fit quiz linked for people who'd rather answer a few questions.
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
      <CareerForwardSection />
      <FutureTechSection />
      <TechReadyYouthSection />
      <TechForOrgsSection />
      <MakingMomentsSection />
      <FreeToolsSection />
      <NotSureSection />
    </>
  );
}
