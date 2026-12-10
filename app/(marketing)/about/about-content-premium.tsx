"use client";

/**
 * Forever Forward — About / Our Mission
 * Community redesign: light-first, utility-forward. Tells the honest story of
 * how the mission grew from fathers to the whole community, then shows what we
 * believe, how we work, who we serve, and one clear next step.
 */

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, MapPin, Quote } from "lucide-react";
import { MISSION } from "@/lib/constants";
import {
  EASE,
  Eyebrow,
  Highlight,
  SectionHeading,
  Reveal,
  PrimaryButton,
  SecondaryButton,
  IconChip,
  CtaBand,
} from "@/components/marketing/blocks";

/* ----------------------------------------------------------------------------
 * 1. Hero
 * ------------------------------------------------------------------------- */

const HERO_FACTS = ["501(c)(3) Nonprofit", "Founded in 2023", "Rooted in South LA"];

function AboutHero() {
  return (
    <section className="relative overflow-hidden bg-warm-glow pt-28 pb-16 sm:pt-36 sm:pb-24">
      <div className="absolute inset-0 bg-dots opacity-40" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <div className="grid items-end gap-10 lg:grid-cols-12">
          <motion.div
            className="lg:col-span-7"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE }}
          >
            <Eyebrow>About Forever Forward · Los Angeles</Eyebrow>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tight text-[#0F1E45] sm:text-5xl lg:text-[3.6rem]">
              A South LA nonprofit that started with fathers. <Highlight>Now the whole block is in.</Highlight>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-[var(--ff-muted)] sm:text-lg">
              Forever Forward was started by a dad who built and ran data center and IT systems for a living. We bring
              the technology that&rsquo;s coming next to the places people already gather, teach it in plain language,
              and keep showing up.
            </p>
          </motion.div>

          <motion.div
            className="lg:col-span-5"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease: EASE }}
          >
            <ul className="flex flex-wrap gap-2 lg:justify-end">
              {HERO_FACTS.map((fact) => (
                <li
                  key={fact}
                  className="rounded-full border border-[#D5DBEA] bg-white/80 ff-light px-4 py-2 text-sm font-medium text-[#0F1E45]"
                >
                  {fact}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row lg:justify-end">
              <PrimaryButton href="/get-involved/enroll">Join a program</PrimaryButton>
              <SecondaryButton href="#our-story">Read our story</SecondaryButton>
            </div>
          </motion.div>
        </div>

        <motion.div
          className="relative mt-12 overflow-hidden rounded-[2rem] border border-[#D5DBEA] shadow-[0_24px_70px_rgba(15,30,69,0.12)]"
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.25, ease: EASE }}
        >
          <div className="relative aspect-[4/3] sm:aspect-[16/8]">
            <Image
              src="/images/community/about-hero.jpg"
              alt="A lively Saturday learning day at a neighborhood tech hub, with kids, parents, and elders working on laptops and hands-on projects together"
              fill
              priority
              sizes="(max-width: 1280px) 100vw, 1280px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A1533]/70 via-[#0A1533]/10 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 sm:bottom-8 sm:left-8 sm:right-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#FFC85C]">
                {MISSION.headline}
              </p>
              <p className="mt-2 max-w-xl text-lg font-semibold leading-snug text-white sm:text-2xl">
                Every age in the room. Real tools in real hands.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 2. The mission (dark showcase)
 * ------------------------------------------------------------------------- */

const WHO_INCLUDED = ["Mothers", "Fathers", "People without kids", "Elders", "Families", "Kids"];

function MissionSection() {
  return (
    <section className="relative overflow-hidden bg-[#0A1533] ff-dark py-20 sm:py-28">
      <div className="absolute inset-0 bg-starfield opacity-60" aria-hidden />
      <div
        className="aurora-blob absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-[#F2A93B]/15"
        aria-hidden
      />
      <div className="relative mx-auto max-w-5xl px-5 text-center sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex justify-center">
            <Eyebrow light>Our mission</Eyebrow>
          </div>
          <h2 className="mt-6 text-2xl font-semibold leading-snug tracking-tight text-white sm:text-3xl lg:text-[2.4rem] lg:leading-[1.25]">
            {MISSION.statement}
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mt-10 text-[11px] font-semibold uppercase tracking-[0.24em] text-white/50">
            Who&rsquo;s in the room
          </p>
          <ul className="mt-4 flex flex-wrap justify-center gap-2">
            {WHO_INCLUDED.map((who) => (
              <li
                key={who}
                className="rounded-full border border-[#F2A93B]/35 bg-white/[0.05] px-4 py-2 text-sm font-medium text-[#FFC85C]"
              >
                {who}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 3. Our story — how the mission grew
 * ------------------------------------------------------------------------- */

const STORY = [
  {
    when: "2023",
    title: "It started with fathers.",
    text: "Forever Forward was founded and the first Father Forward cohort began: career training, leadership coaching, and a community of dads that shows up.",
  },
  {
    when: "2024",
    title: "Then the families came along.",
    text: "Movies on the Menu turned dinner and a movie into a night for the whole family. Joy became part of the program.",
  },
  {
    when: "2025",
    title: "Then the kids got their hands on it.",
    text: "Robotics, 3D printing, AI, and satellite tracking landed in young hands across Greater Los Angeles.",
  },
  {
    when: "Today",
    title: "Now it's the whole community.",
    text: "Every age in the room, and the organizations that serve them. Father Forward is still here, as The Father Forward Project course in the Learning Network.",
  },
] as const;

function StorySection() {
  return (
    <section id="our-story" className="relative scroll-mt-20 bg-[#F5F7FC] ff-light py-20 sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-6 lg:grid-cols-12 lg:gap-16 lg:px-8">
        <div className="lg:col-span-5">
          <Reveal>
            <SectionHeading
              eyebrow="Our story"
              title="One door opened."
              highlight="Then we kept opening them."
              intro="Forever Forward began by helping fathers into better careers. The more we did it, the clearer it got: mothers, elders, young people and the groups that serve them wanted in too. So the mission grew to meet them."
            />
          </Reveal>
        </div>

        <ol className="relative lg:col-span-7">
          <span
            className="absolute bottom-3 left-[7px] top-3 w-px bg-gradient-to-b from-[#F2A93B] via-[#2B4C9B]/60 to-[#F2A93B]/20"
            aria-hidden
          />
          {STORY.map((step, i) => (
            <li key={step.when} className="relative pb-10 pl-10 last:pb-0">
              <Reveal delay={i * 0.06}>
                <span
                  className={
                    i === STORY.length - 1
                      ? "absolute left-0 top-1 h-4 w-4 rounded-full border-2 border-[#F2A93B] bg-[#F2A93B]"
                      : "absolute left-0 top-1 h-4 w-4 rounded-full border-2 border-[#F2A93B] bg-[#F5F7FC] ff-light"
                  }
                  aria-hidden
                />
                <p className="text-sm font-bold uppercase tracking-[0.18em] text-[var(--ff-accent)]">{step.when}</p>
                <h3 className="mt-1 text-xl font-semibold text-[#0F1E45] sm:text-2xl">{step.title}</h3>
                <p className="mt-2 max-w-xl leading-relaxed text-[var(--ff-muted)]">{step.text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 4. Founder
 * ------------------------------------------------------------------------- */

function FounderSection() {
  return (
    <section className="relative overflow-hidden bg-[#ECEFF7] ff-light py-20 sm:py-28">
      <div className="absolute inset-0 bg-dots opacity-50" aria-hidden />
      <div className="relative mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 rounded-[2rem] border border-[#D5DBEA] bg-white ff-light p-7 sm:p-10 lg:grid-cols-12 lg:gap-14 lg:p-14">
          <Reveal className="lg:col-span-4">
            <div className="relative mx-auto aspect-[4/5] w-full max-w-xs overflow-hidden rounded-3xl ring-1 ring-[#D5DBEA]">
              <Image
                src="/images/brand/founderpic.jpg"
                alt="Thomas TJ Wilform, founder of Forever Forward, smiling in a playground selfie with two kids"
                fill
                sizes="(max-width: 1024px) 320px, 30vw"
                className="object-cover object-right"
              />
            </div>
            <p className="mt-4 text-center font-semibold text-[#0F1E45]">Thomas &ldquo;TJ&rdquo; Wilform</p>
            <p className="text-center text-sm text-[var(--ff-subtle)]">Founder &amp; CEO</p>
          </Reveal>

          <div className="lg:col-span-8">
            <Reveal delay={0.08}>
              <Eyebrow>Meet the founder</Eyebrow>
              <h2 className="mt-4 text-3xl font-semibold leading-[1.1] tracking-tight text-[#0F1E45] sm:text-4xl">
                He started with what he knew. <Highlight>Then he built forward.</Highlight>
              </h2>
              <div className="mt-5 space-y-4 leading-relaxed text-[var(--ff-muted)] sm:text-lg">
                <p>
                  Thomas &ldquo;TJ&rdquo; Wilform is a father from Compton who built and ran data center
                  and IT systems for a living. He knew what one close look at what&rsquo;s possible can
                  do for a life, so in 2023 he started where he stood: helping fathers into careers
                  that change what a household can do.
                </p>
                <p>
                  He still does the work himself. He teaches Future Tech Sessions in the neighborhood,
                  makes the courses in the Learning Network, and builds the websites, member systems
                  and AI tools our partner organizations run on.
                </p>
              </div>
              <Link
                href="/our-work"
                className="mt-5 inline-flex items-center gap-2 font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4 hover:decoration-[#0F1E45]"
              >
                See what we&rsquo;ve built with LA organizations
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Reveal>

            <Reveal delay={0.16}>
              <figure className="mt-8 rounded-3xl border border-[#F2A93B]/30 bg-[#FEF4E2] ff-light p-6 sm:p-7">
                <Quote className="h-6 w-6 text-[var(--ff-accent)]" aria-hidden />
                <blockquote className="mt-3 text-lg font-medium leading-snug text-[#0F1E45] sm:text-xl">
                  &ldquo;{MISSION.founderNote}&rdquo;
                </blockquote>
                <figcaption className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--ff-muted)]">
                  <span className="font-semibold text-[#0F1E45]">TJ Wilform</span>
                  <span aria-hidden className="text-[var(--ff-accent)]">·</span>
                  <span>
                    Our mantra: <span className="font-semibold text-[var(--ff-secondary)]">{MISSION.mantra}</span>
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 5. What we believe
 * ------------------------------------------------------------------------- */

const BELIEFS = [
  {
    icon: "bolt",
    title: "Technology is freedom.",
    text: "When you understand the tools shaping the world, nobody can shut you out of it. Know-how opens doors, careers, and choices.",
  },
  {
    icon: "printer3d",
    title: "Creating beats consuming.",
    text: "Scrolling is easy. Building is power. We want our community designing, coding, printing, and fixing, not just watching.",
  },
  {
    icon: "crew",
    title: "Community first.",
    text: "Black and brown neighborhoods first. When one person learns something new, they bring it home to their family, their block, and their people.",
  },
  {
    icon: "compass",
    title: "Meet people where they are.",
    text: "Churches, community centers, schools, and the places you already go. Plain language, no experience required, schedules built around real life.",
  },
  {
    icon: "route",
    title: "Progress over perfection.",
    text: "Nobody starts as an expert. We celebrate the first step, then the next one, one week at a time.",
  },
] as const;

function BeliefsSection() {
  return (
    <section className="relative bg-[#F5F7FC] ff-light py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="What we believe"
            title="Five things we"
            highlight="won't bend on."
            intro="These shape every class we teach, every event we host, and every organization we help."
          />
        </Reveal>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {BELIEFS.map((b, i) => (
            <Reveal
              key={b.title}
              delay={(i % 3) * 0.06}
              className={i < 3 ? "lg:col-span-2" : "lg:col-span-3"}
            >
              <div className="h-full rounded-3xl border border-[#D5DBEA] bg-white ff-light p-6 sm:p-7">
                <IconChip icon={b.icon} />
                <h3 className="mt-4 text-lg font-semibold text-[#0F1E45]">{b.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ff-muted)]">{b.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 6. Who we serve
 * ------------------------------------------------------------------------- */

const AUDIENCES = [
  {
    icon: "briefcase",
    title: "Adults",
    who: "Moms, dads, and anyone ready for a career that pays.",
    text: "Free classes with a real instructor and job simulators built in, aimed at better-paying tech work.",
    href: "/network/courses/father-forward-project",
    cta: "See The Father Forward Project",
  },
  {
    icon: "crew",
    title: "Families",
    who: "Parents, grandparents, and the kids they're raising.",
    text: "Future Tech sessions you can try together, Marigold for IEP meetings, and movie nights and outings all year.",
    href: "/events",
    cta: "See upcoming events",
  },
  {
    icon: "robot",
    title: "Youth",
    who: "Kids 6 to 12 and teens 13 to 18 who want to know how things work.",
    text: "Robots they program, AI they direct, designs they 3D-print, and stories they write and hold in their hands.",
    href: "/programs/tech-ready-youth",
    cta: "Explore Tech Ready Youth",
  },
  {
    icon: "network",
    title: "Organizations",
    who: "Nonprofits, churches, schools, and community groups.",
    text: "IT that works, AI that saves real hours, custom tools for your mission, and courses your members can take.",
    href: "/programs/tech-for-organizations",
    cta: "Get tech help",
  },
] as const;

const SERVICE_AREAS = ["South LA", "Compton", "Inglewood", "Carson", "Long Beach"];

function WhoWeServeSection() {
  return (
    <section className="relative overflow-hidden bg-[#F5F7FC] ff-light py-20 sm:py-28">
      <div className="absolute inset-0 bg-dots opacity-40" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="Who we serve"
            title="If you're in our community,"
            highlight="there's a place for you."
          />
        </Reveal>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {AUDIENCES.map((a, i) => (
            <Reveal key={a.title} delay={i * 0.06} className="h-full">
              <Link
                href={a.href}
                className="group flex h-full flex-col rounded-3xl border border-[#D5DBEA] bg-white ff-light p-6 transition-all duration-300 hover:border-[#F2A93B]/60 hover:shadow-[0_14px_40px_rgba(15,30,69,0.07)]"
              >
                <IconChip icon={a.icon} />
                <h3 className="mt-4 text-xl font-semibold text-[#0F1E45]">{a.title}</h3>
                <p className="mt-1 text-sm font-medium text-[var(--ff-secondary)]">{a.who}</p>
                <p className="mt-3 text-sm leading-relaxed text-[var(--ff-muted)]">{a.text}</p>
                <span className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-semibold text-[#0F1E45] transition-colors group-hover:text-[var(--ff-accent)]">
                  {a.cta}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.1}>
          <div className="mt-8 flex flex-col gap-4 rounded-3xl border border-[#D5DBEA] bg-white ff-light p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
            <div>
              <p className="font-semibold text-[#0F1E45]">In person across Greater Los Angeles.</p>
            </div>
            <ul className="flex flex-wrap gap-2">
              {SERVICE_AREAS.map((area) => (
                <li
                  key={area}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D5DBEA] bg-[#F5F7FC] ff-light px-3 py-1.5 text-xs font-medium text-[#0F1E45]"
                >
                  <MapPin className="h-3 w-3 text-[var(--ff-accent)]" aria-hidden />
                  {area}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * Page
 * ------------------------------------------------------------------------- */

export function AboutContentPremium() {
  return (
    <>
      <AboutHero />
      <MissionSection />
      <StorySection />
      <FounderSection />
      <BeliefsSection />
      <WhoWeServeSection />
      <CtaBand
        eyebrow="Your move"
        title="Come build it with us."
        body="Join a program, bring us your organization, or back the work. Whichever door you pick, we'll meet you there."
        primary={{ href: "/get-involved/enroll", label: "Join a program" }}
        secondary={{ href: "/get-involved/partner", label: "Partner with us" }}
      />
    </>
  );
}
