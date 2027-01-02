"use client";

/**
 * Partner — "Bring Forever Forward to your organization."
 * Light-first community design: three ways to work with us (our courses,
 * a Future Tech session, tech help), each with what it takes; the host
 * checklist; more ways in for employers, sponsors and
 * schools; the organizations we actually work with; and the form. Only
 * confirmed partners are named here.
 */

import { PrivacyLine } from "@/components/site/privacy-line";
import { useRef, useState } from "react";
import { Trap } from "@/components/forms/trap";
import { EXPERIENCES } from "@/lib/data/experiences";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { FFIcon, type FFIconName } from "@/components/shared/ff-icons";
import {
  EASE,
  Eyebrow,
  IconChip,
  PrimaryButton,
  Reveal,
  SecondaryButton,
  SectionHeading,
} from "@/components/marketing/blocks";
import { routeFormSubmission } from "@/lib/actions/lead-routing";

/* ----------------------------------------------------------------------------
 * Data — titles align with the form's select options; values stay untouched
 * ------------------------------------------------------------------------- */

const PARTNER_TYPES: {
  icon: FFIconName;
  title: string;
  who: string;
  text: string;
  link?: { label: string; href: string };
}[] = [
  {
    icon: "briefcase",
    title: "Employers & Trade Programs",
    who: "Companies, unions, trade schools",
    text: "Hire people who finish our courses, host apprenticeships in IT and the skilled trades, or open your facility for a visit so learners see the work up close.",
  },
  {
    icon: "spark",
    title: "Sponsors",
    who: "Companies, foundations, individuals",
    text: "Sponsor a training cohort, a run of Future Tech Sessions, a youth robotics build, or a community movie night. Tell us what you'd like to support and we'll send our sponsorship packet.",
    link: { label: "Request our sponsorship packet", href: "/get-involved/sponsor" },
  },
  {
    icon: "book",
    title: "Schools",
    who: "K-12, colleges, after-school programs",
    text: "Host hands-on future tech workshops on your campus. We bring the robots, printers, and satellite trackers. You bring the students.",
  },
];

/** The three ways an organization works with us, each with what it takes. */
const OFFERS: {
  icon: FFIconName;
  title: string;
  text: string;
  takes: string;
  cta: { label: string; href: string };
}[] = [
  {
    icon: "book",
    title: "Teach our courses",
    text: "Your members take our courses through your own page. Your staff lead the classes after a short training, or one of our instructors comes to you. Learners never pay.",
    takes: "A lead contact, someone to lead the class (the training takes about 50 minutes, online), a room, and devices or printed worksheets.",
    cta: { label: "Join the Learning Network", href: "/network/join-the-network" },
  },
  {
    icon: "robot",
    title: "Have us bring a program",
    text: "Proving Ground job training, Story Time with Sprig, the Escape Room Tower or a Future Tech session. We carry in the equipment, set up the room and run it.",
    takes: "A room and the basics in the host checklist below.",
    cta: { label: "See what we bring", href: "/experiences" },
  },
  {
    icon: "network",
    title: "Get tech help",
    text: "Bring us the one task that eats your week. We build the fix with your team and stay until you can run it.",
    takes: "A first conversation about the task, and the person on your team who will use the fix.",
    cta: { label: "See Tech for Organizations", href: "/programs/tech-for-organizations" },
  },
];

/** What a host organization provides for a Future Tech session. */
const HOST_CHECKLIST = [
  "A room that fits your group, with tables and chairs",
  "Power outlets near the tables (extension cords are fine)",
  "Wi-Fi we can connect to, or a heads-up if there isn't any",
  "A screen, a TV or a blank wall for a projector",
  "Someone from your team who knows the space and can open up",
  "For groups under 18: one of your staff in the room the whole time",
];

/**
 * Organizations we actually work with, and what we do with them. Plain text
 * cards, no logos.
 * Add an organization here only once the work is real.
 */
const PARTNERS: { name: string; work: string; url?: string }[] = [
  {
    name: "A New Day Foundation",
    work: "Programs, website, member management system, and tech workshops for kids.",
    url: "https://www.anewdayfoundation.net/",
  },
  {
    name: "An IT services partner",
    work: "Managed IT, phones, security and network cabling for businesses.",
  },
  {
    name: "Eve's Garden of Wellness",
    work: "Website and member portal.",
    url: "https://www.evesgardenofwellness.org/",
  },
  {
    name: "Julia Lee Performing Arts Academy",
    work: "Emerging-tech programs for children.",
  },
  {
    name: "Data Driven Educators",
    work: "An ABA clinic in Riverside: website and internal tools.",
    url: "https://www.datadrivenedu.com/",
  },
  {
    name: "Jaden's Place",
    work: "Website and AI tools.",
    url: "https://www.jadensplace2014.org/",
  },
  {
    name: "Carson Arts Foundation",
    work: "Website and AI tools.",
    url: "https://www.carsonartsfoundation.org/",
  },
];

/* ----------------------------------------------------------------------------
 * 1. Hero
 * ------------------------------------------------------------------------- */

function PartnerHero() {
  return (
    <section className="relative overflow-hidden bg-[#F5F7FC] ff-light bg-warm-glow">
      <div className="absolute inset-0 bg-dots opacity-60" aria-hidden />
      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:px-8 lg:py-28">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE }}
        >
          <Eyebrow>Partner with us</Eyebrow>
          <h1 className="mt-5 text-4xl sm:text-5xl lg:text-[4rem] font-bold text-[#0F1E45] leading-[1.04] tracking-tight">
            Bring Forever Forward{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D98A1C] via-[#F2A93B] to-[#D98A1C]">
              to your organization.
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-lg sm:text-xl text-[var(--ff-muted)] leading-relaxed">
            For nonprofits, churches, schools and employers in Los Angeles. Host
            a Future Tech session, co-run a program with us, or get the tech help
            that frees up your week. Want to teach our courses to your own
            members? That runs through the Learning Network.
          </p>
          <p className="mt-4 text-sm text-[var(--ff-subtle)] tracking-wide">
            501(c)(3) nonprofit · Live Scan for everyone who works with teens · Greater Los Angeles
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-4">
            <a
              href="#partner-form"
              className="group inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] text-[#0F1E45] font-semibold shadow-[0_8px_30px_rgba(242,169,59,0.25)] hover:shadow-[0_10px_40px_rgba(242,169,59,0.45)] transition-shadow"
            >
              Start the conversation
              <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </a>
            <SecondaryButton href="/network/join-the-network">
              Teach our courses
            </SecondaryButton>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.1, ease: EASE }}
          className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border border-[#D5DBEA] shadow-[0_24px_70px_rgba(15,30,69,0.12)]"
        >
          <Image
            src="/images/community/tech-for-orgs.jpg"
            alt="A nonprofit team working with a tech partner, reviewing dashboards together"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        </motion.div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 2. Three ways to work with us, and the host checklist
 * ------------------------------------------------------------------------- */

function ThreeOffers() {
  return (
    <section aria-labelledby="offers" className="relative bg-white ff-light py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <Reveal>
          <h2 id="offers" className="max-w-3xl text-3xl font-bold tracking-tight text-[#0F1E45] sm:text-5xl">
            Three ways to partner.
          </h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[var(--ff-muted)]">
            Each one says what it takes from your side, so you know before we talk. Your people get to try
            the tools that are changing work, close to home.
          </p>
        </Reveal>
        <ol className="mt-12 grid gap-5 lg:grid-cols-3">
          {OFFERS.map((o, i) => (
            <Reveal as="li" key={o.title} delay={i * 0.06} className="flex h-full flex-col rounded-3xl border border-[#D5DBEA] bg-[#F5F7FC] ff-light p-7">
                <IconChip icon={o.icon} />
                <h3 className="mt-5 text-xl font-semibold leading-snug text-[#0F1E45]">{o.title}</h3>
                <p className="mt-2 leading-relaxed text-[var(--ff-muted)]">{o.text}</p>
                <dl className="mt-6 space-y-4 border-t border-[#D5DBEA] pt-5 text-sm">
                  <div>
                    <dt className="font-semibold text-[#0F1E45]">What it takes</dt>
                    <dd className="mt-1 leading-relaxed text-[var(--ff-muted)]">{o.takes}</dd>
                  </div>
                </dl>
                <div className="mt-auto pt-7">
                  <PrimaryButton href={o.cta.href}>{o.cta.label}</PrimaryButton>
                </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

function HostChecklist() {
  return (
    <section aria-labelledby="host" className="relative bg-white ff-light pb-20 sm:pb-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <Reveal>
          <div className="grid gap-8 rounded-3xl border border-[#F2A93B]/40 bg-[#FEF4E2] ff-light p-7 sm:p-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <h2 id="host" className="text-2xl font-bold tracking-tight text-[#0F1E45] sm:text-3xl">
                Hosting a session? Here&apos;s what you provide.
              </h2>
              <p className="mt-3 leading-relaxed text-[var(--ff-muted)]">
                We bring the tech and run the session. We&apos;ll confirm what your space needs on the first call.
              </p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {HOST_CHECKLIST.map((item) => (
                <li key={item} className="flex gap-2.5 text-[15px] leading-relaxed text-[#1B2D5C]">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-[#8A5300]" strokeWidth={3} aria-hidden />
                  {item}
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
 * 3. Partner lanes
 * ------------------------------------------------------------------------- */

function PartnerLanes() {
  return (
    <section className="relative bg-[#F5F7FC] ff-light py-24 sm:py-28 overflow-hidden">
      <div className="absolute inset-0 bg-dots opacity-50" aria-hidden />
      <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="More ways in"
            title="Employers, sponsors"
            highlight="and schools."
            intro="Every partnership starts the same way: what are you great at, and what could we build together for the community?"
          />
        </Reveal>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {PARTNER_TYPES.map((type, i) => (
            <Reveal key={type.title} delay={(i % 2) * 0.08}>
              <div className="group relative h-full bg-white ff-light rounded-3xl p-7 sm:p-9 border border-[#D5DBEA] hover:shadow-[0_18px_50px_rgba(15,30,69,0.08)] hover:border-[#F2A93B]/60 transition-all duration-300 overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FEF4E2] ff-light border border-[#F2A93B]/25 text-[var(--ff-accent)]">
                    <FFIcon name={type.icon} className="h-7 w-7" />
                  </span>
                  <span className="text-outline-gold font-bold text-4xl sm:text-5xl leading-none select-none" aria-hidden>
                    0{i + 1}
                  </span>
                </div>
                <h3 className="mt-6 text-xl sm:text-2xl font-semibold text-[#0F1E45] tracking-tight">
                  {type.title}
                </h3>
                <p className="mt-1 text-sm">
                  <span className="font-semibold text-[var(--ff-secondary)]">Who:</span>{" "}
                  <span className="text-[var(--ff-subtle)]">{type.who}</span>
                </p>
                <p className="mt-3 text-[var(--ff-muted)] text-sm sm:text-base leading-relaxed">
                  {type.text}
                </p>
                {type.link ? (
                  <Link
                    href={type.link.href}
                    className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--ff-accent)] group-hover:text-[#0F1E45] transition-colors"
                  >
                    {type.link.label}
                    <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                ) : (
                  <a
                    href="#partner-form"
                    className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--ff-accent)] group-hover:text-[#0F1E45] transition-colors"
                  >
                    Talk about this lane
                    <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </a>
                )}
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 4. Organizations we work with
 * ------------------------------------------------------------------------- */

function OrganizationsWeWorkWith() {
  return (
    <section className="relative bg-white ff-light py-24 sm:py-28 overflow-hidden">
      <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="Our partners"
            title="Organizations"
            highlight="we work with."
            intro="The organizations we build with today, and what we do together."
          />
        </Reveal>

        <div className="mt-12 grid sm:grid-cols-2 gap-5">
          {PARTNERS.map((partner, i) => {
            return (
            <Reveal key={partner.name} delay={(i % 2) * 0.06}>
              <div className="flex h-full flex-col gap-4 rounded-3xl border border-[#D5DBEA] bg-[#F5F7FC] ff-light p-6 sm:p-7">
                <div>
                  <h3 className="text-lg font-semibold text-[#0F1E45]">
                    {partner.url ? (
                      <a
                        href={partner.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-[var(--ff-accent)] transition-colors"
                      >
                        {partner.name}
                      </a>
                    ) : (
                      partner.name
                    )}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--ff-muted)]">{partner.work}</p>
                </div>
              </div>
            </Reveal>
            );
          })}
        </div>

        <div className="mt-8">
          <Link
            href="/our-work"
            className="group inline-flex items-center gap-2 text-sm font-semibold text-[var(--ff-accent)] hover:text-[#0F1E45] transition-colors"
          >
            See the work
            <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 5. The form — field names and values unchanged
 * ------------------------------------------------------------------------- */

const fieldClass =
  "w-full rounded-xl border border-[#D5DBEA] bg-white ff-light px-4 py-3 text-sm text-[#0F1E45] placeholder:text-[var(--ff-subtle)]/70 focus:outline-none focus:border-[var(--ff-ring)] focus:ring-2 focus:ring-[var(--ff-ring)]/25 transition-colors";

const labelClass =
  "block text-[11px] font-semibold tracking-[0.14em] uppercase text-[var(--ff-muted)] mb-2";

const SEND_FAILED =
  "That didn't go through, and nothing was sent. Please try again, or email us using the contact page.";

/** Choices that ask for dates, group size and ages. */
const SCHEDULED_TYPES = new Set(["host_session", "instructor_class", ...EXPERIENCES.map((e) => e.id)]);

function PartnerForm({ initialType = "" }: { initialType?: string }) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    organization: "",
    title: "",
    partnershipType: initialType,
    preferredDates: "",
    groupSize: "",
    ages: "",
    message: "",
  });
  const isScheduled = SCHEDULED_TYPES.has(formData.partnershipType);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const trap = useRef<HTMLInputElement>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      // Split name into first and last
      const nameParts = formData.name.trim().split(" ");
      const firstName = nameParts[0] || "";
      const lastName = nameParts.slice(1).join(" ") || "";

      const result = await routeFormSubmission({
        formType: "partner",
        formData: {
          fax_number: trap.current?.value || undefined,
          firstName,
          lastName,
          email: formData.email,
          organization: formData.organization,
          title: formData.title || undefined,
          partnershipType: formData.partnershipType,
          ...(isScheduled
            ? {
                preferredDates: formData.preferredDates.trim() || undefined,
                groupSize: formData.groupSize.trim() || undefined,
                ages: formData.ages.trim() || undefined,
              }
            : {}),
          message: formData.message,
          source: "partner_form",
        },
      });

      if (result.success) {
        setIsSubmitted(true);
      } else {
        console.error("Failed to create lead:", result.error);
        setError(SEND_FAILED);
      }
    } catch (err) {
      console.error("Error submitting form:", err);
      setError(SEND_FAILED);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="partner-form" className="relative bg-[#ECEFF7] ff-light bg-warm-glow py-24 sm:py-32 overflow-hidden scroll-mt-20">
      <div className="absolute inset-0 bg-dots opacity-50" aria-hidden />
      <div className="relative max-w-3xl mx-auto px-5 sm:px-6 lg:px-8">
        <div className="text-center">
          <div className="flex justify-center">
            <Eyebrow>Step one</Eyebrow>
          </div>
          <h2 className="mt-6 font-semibold text-[#0F1E45] text-3xl sm:text-5xl leading-[1.12] tracking-tight">
            Start the{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D98A1C] to-[#F2A93B]">
              conversation.
            </span>
          </h2>
          <p className="mt-4 text-[var(--ff-muted)] text-base sm:text-lg max-w-xl mx-auto">
            Tell us what your organization does and what you need: a session
            to host, a program to run together, IT help, roles to fill.
            We&apos;ll bring ideas, and probably snacks.
          </p>
        </div>

        {isSubmitted ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="mt-12 bg-white ff-light rounded-3xl p-10 sm:p-12 text-center border border-[#F2A93B]/30 shadow-[0_12px_48px_rgba(242,169,59,0.14)]"
          >
            <div className="w-16 h-16 rounded-full bg-[#FEF4E2] ff-light border border-[#F2A93B]/30 flex items-center justify-center mx-auto">
              <FFIcon name="spark" className="h-8 w-8 text-[var(--ff-accent)]" />
            </div>
            <h3 className="mt-5 text-2xl font-semibold text-[#0F1E45] tracking-tight">
              It&apos;s in. Thank you.
            </h3>
            <p className="mt-3 text-[var(--ff-muted)] max-w-md mx-auto">
              We&apos;ll read it and reach out within a few business days.
              Real people, real replies. That&apos;s the policy.
            </p>
          </motion.div>
        ) : (
          <motion.form
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-10%" }}
            transition={{ duration: 0.8, ease: EASE }}
            onSubmit={handleSubmit}
            className="mt-12 bg-white ff-light rounded-3xl p-6 sm:p-10 border border-[#D5DBEA] shadow-[0_8px_40px_rgba(0,0,0,0.06)]"
          >
            <div className="space-y-6">
              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="pf-name" className={labelClass}>Your Name</label>
                  <input
                    id="pf-name"
                    autoComplete="name"
                    className={fieldClass}
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="First and last"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="pf-email" className={labelClass}>Email</label>
                  <input
                    id="pf-email"
                    autoComplete="email"
                    className={fieldClass}
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    placeholder="you@yourorg.org"
                    required
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="pf-org" className={labelClass}>Organization</label>
                  <input
                    id="pf-org"
                    autoComplete="organization"
                    className={fieldClass}
                    value={formData.organization}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        organization: e.target.value,
                      })
                    }
                    placeholder="Who you're with"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="pf-title" className={labelClass}>Your Title</label>
                  <input
                    id="pf-title"
                    autoComplete="organization-title"
                    className={fieldClass}
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                    placeholder="Optional"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="pf-type" className={labelClass}>Partnership Interest</label>
                <select
                  id="pf-type"
                  value={formData.partnershipType}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      partnershipType: e.target.value,
                    })
                  }
                  className={fieldClass}
                  required
                >
                  <option value="">Select a partnership type</option>
                  <option value="offer_courses">Offer our courses to our members</option>
                  <option value="host_session">Host a Future Tech Session at our site</option>
                  {EXPERIENCES.map((e) => (
                    <option key={e.id} value={e.id}>
                      Bring us {e.name}
                    </option>
                  ))}
                  <option value="instructor_class">Have a Forever Forward instructor teach a class for our members</option>
                  <option value="refer_people">Refer people we serve to your programs</option>
                  <option value="community_org">Community Organization</option>
                  <option value="employer">Employer / Trade Program</option>
                  <option value="sponsor">Sponsor</option>
                  <option value="school">School</option>
                  <option value="other">Other / Not Sure</option>
                </select>
                {formData.partnershipType === "offer_courses" && (
                  <p className="mt-3 rounded-xl border border-[#F2A93B]/40 bg-[#FEF4E2] ff-light px-4 py-3 text-sm leading-relaxed text-[#1B2D5C]">
                    Teaching our courses runs through the Learning Network.{" "}
                    <Link
                      href="/network/join-the-network"
                      className="font-semibold text-[var(--ff-accent)] underline underline-offset-2"
                    >
                      Join the Learning Network
                    </Link>
                    . You can still send this form if you have questions.
                  </p>
                )}
              </div>

              {isScheduled && (
                <fieldset className="space-y-5">
                  <legend className="text-sm text-[var(--ff-muted)]">
                    A few details help us plan. All optional.
                  </legend>
                  <div>
                    <label htmlFor="pf-dates" className={labelClass}>Preferred dates or season</label>
                    <input
                      id="pf-dates"
                      className={fieldClass}
                      value={formData.preferredDates}
                      onChange={(e) =>
                        setFormData({ ...formData, preferredDates: e.target.value })
                      }
                      placeholder="Optional, e.g. Saturday mornings this spring"
                    />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="pf-size" className={labelClass}>Expected group size</label>
                      <input
                        id="pf-size"
                        className={fieldClass}
                        inputMode="numeric"
                        value={formData.groupSize}
                        onChange={(e) =>
                          setFormData({ ...formData, groupSize: e.target.value })
                        }
                        placeholder="Optional"
                      />
                    </div>
                    <div>
                      <label htmlFor="pf-ages" className={labelClass}>Ages</label>
                      <input
                        id="pf-ages"
                        className={fieldClass}
                        value={formData.ages}
                        onChange={(e) =>
                          setFormData({ ...formData, ages: e.target.value })
                        }
                        placeholder="Optional, e.g. adults, or teens 13 to 18"
                      />
                    </div>
                  </div>
                </fieldset>
              )}

              <div>
                <label htmlFor="pf-ideas" className={labelClass}>Your Partnership Ideas</label>
                <textarea
                  id="pf-ideas"
                  value={formData.message}
                  onChange={(e) =>
                    setFormData({ ...formData, message: e.target.value })
                  }
                  rows={4}
                  placeholder="What does your organization do, and what could we build together? IT help, a tech session, sponsorship, hiring, a visit..."
                  className={fieldClass}
                  required
                />
              </div>

              {error && (
                <p role="alert" className="rounded-xl border border-[#B42318]/30 bg-[#FEF3F2] ff-light px-4 py-3 text-sm font-medium text-[#B42318]">
                  {error}
                </p>
              )}
              <Trap ref={trap} />
              <button
                type="submit"
                disabled={isSubmitting}
                className="group w-full inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] text-[#0F1E45] font-semibold shadow-[0_0_30px_rgba(242,169,59,0.25)] hover:shadow-[0_0_50px_rgba(242,169,59,0.4)] transition-shadow disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    Submit partnership inquiry
                    <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
              <PrivacyLine className="text-center" />
              <p className="text-center text-xs text-[var(--ff-subtle)]">
                501(c)(3) nonprofit. We usually reply within a few business days.
              </p>
            </div>
          </motion.form>
        )}
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 6. Closing CTA pair (the one dark accent on the page)
 * ------------------------------------------------------------------------- */

function PartnerCTA() {
  return (
    <section className="relative bg-[#F5F7FC] ff-light py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-[#0A1533] ff-dark p-6 sm:p-10">
          <div className="absolute inset-0 bg-starfield opacity-50" aria-hidden />
          <div
            className="aurora-blob absolute -top-32 right-1/4 w-[30rem] h-[30rem] rounded-full bg-[#F2A93B]/12"
            aria-hidden
          />
          <div className="relative grid lg:grid-cols-2 gap-6">
            <Reveal>
              <Link
                href="/network/join-the-network"
                className="group relative block h-full rounded-3xl overflow-hidden border border-[#F2A93B]/30 bg-gradient-to-br from-[#F2A93B] to-[#D98A1C] p-8 sm:p-10 min-h-[15rem] hover:shadow-[0_0_80px_rgba(242,169,59,0.35)] transition-shadow"
              >
                <p className="text-[#0F1E45]/70 text-xs font-semibold tracking-[0.3em] uppercase">
                  For teaching organizations
                </p>
                <h2 className="mt-3 font-bold text-[#0F1E45] text-2xl sm:text-3xl leading-tight max-w-md">
                  Teach our courses.
                </h2>
                <p className="mt-2 text-[#0F1E45]/75 max-w-md">
                  We train your staff to lead the classes, send the materials, and
                  set you up with your own course page. Learners never pay.
                </p>
                <span className="mt-5 inline-flex items-center gap-2 font-semibold text-[#0F1E45]">
                  Join the Learning Network
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </span>
              </Link>
            </Reveal>

            <Reveal delay={0.08}>
              <Link
                href="/get-involved/sponsor"
                className="group relative block h-full rounded-3xl overflow-hidden border border-white/15 bg-white/[0.04] backdrop-blur p-8 sm:p-10 min-h-[15rem] hover:border-[#F2A93B]/50 transition-colors"
              >
                <p className="text-[#FFC85C] text-xs font-semibold tracking-[0.3em] uppercase">
                  For sponsors
                </p>
                <h2 className="mt-3 font-bold text-white text-2xl sm:text-3xl leading-tight max-w-md">
                  Sponsor a class.
                </h2>
                <p className="mt-2 text-white/65 max-w-md">
                  Fund a class of fathers or teens, a Future Tech session, or a
                  family movie night, with your name on it if you like. Gifts are
                  tax-deductible.
                </p>
                <span className="mt-5 inline-flex items-center gap-2 font-semibold text-[#FFC85C]">
                  Request our sponsorship packet
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </span>
              </Link>
            </Reveal>
          </div>

          <p className="relative mt-8 text-center text-white/55 text-sm">
            Forms not your thing?{" "}
            <Link href="/contact" className="text-[#FFC85C] hover:underline">
              Contact us
            </Link>{" "}
            and let&apos;s just talk.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * Page
 * ------------------------------------------------------------------------- */

export function PartnerContent({ initialType = "" }: { initialType?: string }) {
  return (
    <>
      <PartnerHero />
      <ThreeOffers />
      <HostChecklist />
      <PartnerLanes />
      <OrganizationsWeWorkWith />
      {/* Keyed so a hop to a different ?interest= starts the form fresh. */}
      <PartnerForm key={initialType || "none"} initialType={initialType} />
      <PartnerCTA />
    </>
  );
}
