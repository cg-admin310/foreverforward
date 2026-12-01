"use client";

/**
 * Forever Forward — Tech for Organizations.
 * The fourth pillar: IT, AI, custom solutions, and community tech projects for
 * nonprofits, churches, schools, and community groups. Light-first, with the
 * dark image hero and the closing CTA band as the only dark accents.
 */

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, ChevronDown, ChevronRight } from "lucide-react";
import { COMMUNITY_TECH, ORG_SERVICES, PILLARS } from "@/lib/constants";
import {
  EASE,
  Eyebrow,
  SectionHeading,
  Reveal,
  PrimaryButton,
  SecondaryButton,
  IconChip,
  OutcomeStrip,
  Steps,
  CtaBand,
} from "@/components/marketing/blocks";

export interface OrgFaq {
  q: string;
  a: string;
}

const ORG_PILLAR = PILLARS.find((p) => p.id === "orgs");

const WHO_WE_SERVE = [
  {
    name: "Nonprofits",
    icon: "crew",
    line: "Small teams doing big work, with tools that should keep up with them.",
  },
  {
    name: "Churches",
    icon: "spark",
    line: "Ministries, members, and media that need tech that just works on Sunday and every day after.",
  },
  {
    name: "Schools",
    icon: "book",
    line: "Staff, classrooms, and families who deserve modern, dependable tools.",
  },
  {
    name: "Community Groups",
    icon: "network",
    line: "Associations, block clubs, and volunteer crews getting organized and staying connected.",
  },
  {
    name: "Small Organizations",
    icon: "briefcase",
    line: "Mission-driven teams with no IT department and no time to become one.",
  },
] as const;

const HOW_WE_WORK = [
  {
    title: "Listen to your mission",
    body: "We start with your people, your goals, and the pain points slowing your team down, before we touch a single setting.",
  },
  {
    title: "Build or fix it with you",
    body: "We set up, repair, modernize, or build the tech side by side with your team, explained in plain language the whole way.",
  },
  {
    title: "Train your team and stay close",
    body: "Your staff and volunteers learn the tools hands-on, and we stay in your corner as your organization grows.",
  },
] as const;

const PROOF = [
  {
    name: "Marigold",
    badge: "Built by Forever Forward",
    tagline: "Their plan. Your language.",
    description:
      "Free IEP help for parents. Marigold decodes a child's IEP into plain language and connects families to matched therapies and programs.",
    image: "/images/programs/marigold-hero.jpg",
    imageAlt: "A parent and child understanding an IEP together with Marigold",
    href: "/programs/marigold",
    meta: "Free, always",
  },
  {
    name: "CommonGround",
    badge: "A Forever Forward Partner",
    tagline: "Less conflict. More childhood.",
    description:
      "A co-parenting app that cools tense messages, keeps the schedule straight, splits shared costs, and keeps kids out of the middle.",
    image: "/images/programs/commonground-hero.jpg",
    imageAlt: "A father laughing with his child, co-parenting at peace",
    href: "/programs/commonground",
    meta: "Free to start",
  },
] as const;

const PARTNER_WAYS = [
  {
    title: "Host a Future Tech Session",
    body: "Bring hands-on AI, robots, 3D printing, and satellites to your members, congregation, or staff. Tell us your audience and we bring the gear and the people.",
    href: "/programs/future-tech-sessions",
    cta: "See Future Tech Sessions",
    icon: "rocket",
  },
  {
    title: "Build a community tech project",
    body: "From a youth lab to a neighborhood-wide rollout, we plan it with you and build it together.",
    href: "/get-involved/partner",
    cta: "Start a project",
    icon: "blocks",
  },
  {
    title: "Put your people in the room",
    body: "Sponsor a Career Forward or Tech-Ready Youth cohort, send a speaker, or host a visit.",
    href: "/get-involved/partner",
    cta: "Become a partner",
    icon: "crew",
  },
] as const;

/* ----------------------------------------------------------------------------
 * 1. Hero
 * ------------------------------------------------------------------------- */

function Hero() {
  return (
    <section className="relative overflow-hidden bg-[#0A1533] ff-dark">
      <Image
        src="/images/community/tech-for-orgs.jpg"
        alt="A nonprofit team working alongside a tech partner, reviewing dashboards on laptops"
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
              <Link href="/programs" className="transition-colors hover:text-[#FFC85C]">
                Programs
              </Link>
            </li>
            <li aria-hidden>
              <ChevronRight className="h-3.5 w-3.5" />
            </li>
            <li aria-current="page" className="text-white/90">
              Tech for Organizations
            </li>
          </ol>
        </motion.nav>

        <motion.div
          className="mt-8"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
        >
          <Eyebrow light>{COMMUNITY_TECH.kicker} · For Nonprofits &amp; Community Groups</Eyebrow>
        </motion.div>

        <motion.h1
          className="mt-5 max-w-4xl text-5xl font-bold leading-[0.98] tracking-tight text-white sm:text-7xl lg:text-[5.5rem]"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.18, ease: EASE }}
        >
          We help organizations{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#F2A93B] via-[#FFC85C] to-[#F2A93B]">
            power up.
          </span>
        </motion.h1>

        <motion.p
          className="mt-6 max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.32, ease: EASE }}
        >
          {COMMUNITY_TECH.description}
        </motion.p>

        <motion.div
          className="mt-8 flex flex-col gap-3 sm:flex-row"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.45, ease: EASE }}
        >
          <PrimaryButton href="/get-involved/partner">Partner with us</PrimaryButton>
          <SecondaryButton href="/contact" light>
            Talk to our team
          </SecondaryButton>
        </motion.div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 2. Who we serve
 * ------------------------------------------------------------------------- */

function WhoWeServe() {
  return (
    <section className="relative bg-[#F5F7FC] ff-light pb-20 sm:pb-28">
      {ORG_PILLAR && (
        <div className="relative z-10 mx-auto -mt-16 max-w-6xl px-5 sm:px-6 lg:px-8">
          <Reveal>
            <OutcomeStrip
              items={ORG_PILLAR.outcomes}
              className="bg-white ff-light shadow-[0_24px_60px_rgba(15,30,69,0.10)] lg:[&_ul]:grid-cols-3"
            />
          </Reveal>
        </div>
      )}

      <div className="mx-auto mt-20 max-w-6xl px-5 sm:mt-28 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Who We Serve"
          title="For the organizations that"
          highlight="hold a community together."
          intro="If your team is doing heroic work with tools that hold you back, you're who we built this for."
        />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {WHO_WE_SERVE.map((who, i) => (
            <Reveal key={who.name} delay={(i % 5) * 0.05}>
              <div className="h-full rounded-3xl border border-[#D5DBEA] bg-white ff-light p-6">
                <IconChip icon={who.icon} />
                <h3 className="mt-4 text-lg font-semibold text-[#0F1E45]">{who.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ff-muted)]">{who.line}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 3. What we do
 * ------------------------------------------------------------------------- */

function Services() {
  return (
    <section className="relative overflow-hidden bg-[#ECEFF7] ff-light py-20 sm:py-28">
      <div className="absolute inset-0 bg-dots opacity-60" aria-hidden />
      <div className="relative mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="What We Do"
          title="Everything you need to"
          highlight="power up."
          intro="Start with the one that's hurting most. Most organizations end up using a few."
        />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ORG_SERVICES.map((service, i) => (
            <Reveal key={service.id} delay={(i % 3) * 0.06}>
              <div className="h-full rounded-3xl border border-[#D5DBEA] bg-white ff-light p-6 transition-all duration-300 hover:border-[#F2A93B]/60 hover:shadow-[0_14px_40px_rgba(15,30,69,0.07)] sm:p-7">
                <IconChip icon={service.icon} />
                <h3 className="mt-4 text-lg font-semibold text-[#0F1E45]">{service.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ff-muted)]">{service.description}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 4. How we work
 * ------------------------------------------------------------------------- */

function HowWeWork() {
  return (
    <section className="relative bg-[#F5F7FC] ff-light py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="How We Work"
          title="Listen. Build."
          highlight="Stay in your corner."
          intro="No jargon and no disappearing act. We work with your team, not around it."
        />
        <div className="mt-12">
          <Steps steps={HOW_WE_WORK} />
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 5. Proof — real tools you can open today
 * ------------------------------------------------------------------------- */

function Proof() {
  return (
    <section className="relative bg-warm-glow py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Proof of What We Build"
          title="We don't just talk tech."
          highlight="We build it."
          intro="Marigold is a free tool Forever Forward built for parents. CommonGround is a co-parenting app we proudly partner with. Both are ready for families today."
        />
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {PROOF.map((item, i) => (
            <Reveal key={item.name} delay={i * 0.08}>
              <Link
                href={item.href}
                className="group flex h-full flex-col overflow-hidden rounded-3xl border border-[#D5DBEA] bg-white ff-light transition-all duration-300 hover:border-[#F2A93B]/60 hover:shadow-[0_18px_50px_rgba(15,30,69,0.08)]"
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  <Image
                    src={item.image}
                    alt={item.imageAlt}
                    fill
                    sizes="(max-width: 768px) 100vw, 560px"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <span className="absolute left-4 top-4 rounded-full bg-white/90 ff-light px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#0F1E45]">
                    {item.badge}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-6 sm:p-8">
                  <h3 className="text-2xl font-semibold text-[#0F1E45] transition-colors group-hover:text-[var(--ff-accent)]">
                    {item.name}
                  </h3>
                  <p className="mt-1.5 text-sm font-semibold text-[var(--ff-accent)] sm:text-base">
                    {item.tagline}
                  </p>
                  <p className="mt-4 text-base leading-relaxed text-[var(--ff-muted)]">{item.description}</p>
                  <div className="mt-auto flex items-center justify-between gap-4 pt-6">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F1E45] transition-colors group-hover:text-[var(--ff-accent)]">
                      See {item.name}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </span>
                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ff-secondary)]">
                      {item.meta}
                    </span>
                  </div>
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
 * 6. Build together — community tech projects
 * ------------------------------------------------------------------------- */

function BuildTogether() {
  return (
    <section className="relative bg-[#F5F7FC] ff-light py-20 sm:py-28">
      <div className="mx-auto grid max-w-6xl items-start gap-10 px-5 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:gap-14 lg:px-8">
        <Reveal className="lg:sticky lg:top-28">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl lg:aspect-[4/5]">
            <Image
              src="/images/community/future-tech-sessions.jpg"
              alt="An instructor demonstrating a drone and a robot to adults and elders in a fellowship hall"
              fill
              sizes="(max-width: 1024px) 100vw, 520px"
              className="object-cover"
            />
          </div>
        </Reveal>

        <div>
          <SectionHeading
            eyebrow="Build Together"
            title="Partner with us on"
            highlight="community tech projects."
            intro="When one organization levels up, everyone it serves rises with it. Here's how we team up."
          />
          <div className="mt-10 space-y-4">
            {PARTNER_WAYS.map((way, i) => (
              <Reveal key={way.title} delay={i * 0.06}>
                <div className="flex gap-4 rounded-3xl border border-[#D5DBEA] bg-white ff-light p-6">
                  <IconChip icon={way.icon} />
                  <div>
                    <h3 className="text-lg font-semibold text-[#0F1E45]">{way.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--ff-muted)]">{way.body}</p>
                    <Link
                      href={way.href}
                      className="group mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ff-secondary)] transition-colors hover:text-[var(--ff-secondary)]"
                    >
                      {way.cta}
                      <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 7. FAQ
 * ------------------------------------------------------------------------- */

function Faq({ faqs }: { faqs: OrgFaq[] }) {
  return (
    <section className="relative overflow-hidden bg-[#ECEFF7] ff-light py-20 sm:py-28">
      <div className="absolute inset-0 bg-dots opacity-60" aria-hidden />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-5 sm:px-6 lg:grid-cols-[1fr_1.4fr] lg:gap-16 lg:px-8">
        <SectionHeading
          eyebrow="Real Talk"
          title="The questions"
          highlight="organizations ask first."
          intro="Don't see yours? Ask us directly."
        />
        <div className="space-y-3">
          {faqs.map((faq, i) => (
            <Reveal key={faq.q} delay={i * 0.04}>
              <details
                className="group rounded-3xl border border-[#D5DBEA] bg-white ff-light p-6 open:border-[#F2A93B]/50"
                open={i === 0}
              >
                <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-base font-semibold leading-snug text-[#0F1E45] sm:text-lg [&::-webkit-details-marker]:hidden">
                  {faq.q}
                  <ChevronDown
                    className="mt-1 h-5 w-5 shrink-0 text-[var(--ff-accent)] transition-transform group-open:rotate-180"
                    aria-hidden
                  />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-[var(--ff-muted)] sm:text-base">{faq.a}</p>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * Page
 * ------------------------------------------------------------------------- */

export function TechForOrganizationsContent({ faqs }: { faqs: OrgFaq[] }) {
  return (
    <>
      <Hero />
      <WhoWeServe />
      <Services />
      <HowWeWork />
      <Proof />
      <BuildTogether />
      <Faq faqs={faqs} />
      <CtaBand
        eyebrow="Tech for Organizations"
        title="Let's power up your organization."
        body="Tell us about your mission and what's getting in the way. We'll listen first, then help you build what's next."
        primary={{ href: "/get-involved/partner", label: "Partner with us" }}
        secondary={{ href: "/contact", label: "Contact us" }}
      />
    </>
  );
}
