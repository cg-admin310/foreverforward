"use client";

/**
 * Partner — "Join forces with us."
 * Light-first community design: the free-courses offer, Tech for
 * Organizations (IT and AI help, Future Tech Sessions, cohort sponsorship,
 * hiring graduates, facility visits), partner lanes, the organizations we
 * actually work with, and the conversation-starter form (submission logic
 * unchanged). Only confirmed partners are named here.
 */

import { useState } from "react";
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
import { ORG_SERVICES } from "@/lib/constants";
import { routeFormSubmission } from "@/lib/actions/lead-routing";

/* ----------------------------------------------------------------------------
 * Data — titles align with the form's select options; values stay untouched
 * ------------------------------------------------------------------------- */

const PARTNER_TYPES: {
  icon: FFIconName;
  title: string;
  who: string;
  text: string;
}[] = [
  {
    icon: "crew",
    title: "Community Organizations",
    who: "Nonprofits, churches, community groups",
    text: "Join forces with us. Get IT and AI help through Tech for Organizations, host Future Tech Sessions for your members, and build community tech projects together.",
  },
  {
    icon: "briefcase",
    title: "Employers & Trade Programs",
    who: "Companies, unions, trade schools",
    text: "Hire Career Forward graduates, host apprenticeships in IT and the skilled trades, or open your facility for a visit so learners see the work up close.",
  },
  {
    icon: "spark",
    title: "Sponsors",
    who: "Companies, foundations, individuals",
    text: "Sponsor a training cohort, a run of Future Tech Sessions, a youth robotics build, or a community movie night. You see exactly where every dollar lands.",
  },
  {
    icon: "book",
    title: "Schools",
    who: "K-12, colleges, after-school programs",
    text: "Host hands-on future tech workshops on your campus. We bring the robots, printers, and satellite trackers. You bring the students.",
  },
];

/** The concrete ways an organization can work with us. */
const ORG_WAYS: { icon: FFIconName; title: string; text: string }[] = [
  {
    icon: "network",
    title: "Get IT and AI help",
    text: "Systems that work, AI that saves your team real hours, and custom tools built for your mission.",
  },
  {
    icon: "robot",
    title: "Host Future Tech Sessions",
    text: "We bring AI, robots, drones, and 3D printing to your hall, campus, or center for your people to try hands-on.",
  },
  {
    icon: "certificate",
    title: "Sponsor a training cohort",
    text: "Underwrite free Career Forward training in tech and the trades for adults in your community.",
  },
  {
    icon: "briefcase",
    title: "Meet our learners",
    text: "Talk with people in our IT training about entry-level and apprenticeship roles.",
  },
  {
    icon: "compass",
    title: "Host a facility visit",
    text: "Open your doors so learners of all ages can see real tech and trades work happening.",
  },
];

/**
 * Organizations we actually work with, and what we do with them. Plain text
 * cards: only A New Day Foundation has a logo file we're cleared to show.
 * Add an organization here only once the work is real.
 */
const PARTNERS: { name: string; work: string; logo?: string; url?: string }[] = [
  {
    name: "A New Day Foundation",
    work: "Programs, website, member management system, and tech workshops for kids.",
    logo: "/images/partners/a-new-day-foundation.png",
    url: "https://anewdayfoundation.net/",
  },
  {
    name: "Eve's Garden of Wellness",
    work: "Website and member portal.",
  },
  {
    name: "Julia Lee Performing Arts Academy",
    work: "Emerging-tech programs for children.",
  },
  {
    name: "Data Driven Educators (starting)",
    work: "An ABA clinic in Riverside: internal tools and a website.",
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
          <Eyebrow>Partner With Us</Eyebrow>
          <h1 className="mt-5 text-4xl sm:text-5xl lg:text-[4rem] font-bold text-[#0F1E45] leading-[1.04] tracking-tight">
            Join forces{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D98A1C] via-[#F2A93B] to-[#D98A1C]">
              with us.
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-lg sm:text-xl text-[var(--ff-muted)] leading-relaxed">
            Nonprofits, churches, schools, employers, and sponsors. Get IT and AI
            help for your organization, bring Future Tech Sessions to your people,
            sponsor a cohort, or meet the people in our training. When one
            organization levels up, everyone it serves rises with it.
          </p>
          <p className="mt-4 text-sm text-[var(--ff-subtle)] tracking-wide">
            501(c)(3) nonprofit · Greater Los Angeles
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-4">
            <a
              href="#partner-form"
              className="group inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] text-[#0F1E45] font-semibold shadow-[0_8px_30px_rgba(242,169,59,0.25)] hover:shadow-[0_10px_40px_rgba(242,169,59,0.45)] transition-shadow"
            >
              Start the Conversation
              <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </a>
            <SecondaryButton href="/programs/tech-for-organizations">
              Tech for Organizations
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
 * 1b. The free-courses offer
 * ------------------------------------------------------------------------- */

function CoursesOffer() {
  return (
    <section className="relative bg-white ff-light pt-16 sm:pt-20">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col gap-6 rounded-3xl border border-[#F2A93B]/40 bg-[#FEF4E2] ff-light p-7 sm:p-9 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--ff-accent)]">
                Free for your members
              </p>
              <h2 className="mt-3 text-2xl sm:text-3xl font-semibold text-[#0F1E45] tracking-tight">
                Run our free courses with your members.
              </h2>
              <p className="mt-2 text-[var(--ff-muted)] leading-relaxed">
                Facilitator guide, class tools and outcome reports included.
              </p>
            </div>
            <div className="shrink-0">
              <PrimaryButton href="/network/join-the-network">
                Bring the courses to your organization
              </PrimaryButton>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 2. Tech for Organizations — what organizations get, and how to work with us
 * ------------------------------------------------------------------------- */

function OrgPartnership() {
  return (
    <section className="relative bg-white ff-light py-24 sm:py-28 overflow-hidden">
      <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <Reveal>
            <SectionHeading
              eyebrow="Tech for Organizations"
              title="We help organizations"
              highlight="power up."
              intro="So many organizations do heroic work with tools that hold them back. We roll up our sleeves: IT that works, AI put to work on real tasks, modern systems, and custom tools built for your mission."
            />
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {ORG_SERVICES.map((svc) => (
                <li key={svc.id} className="flex items-start gap-2.5 text-sm text-[#333333]">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ff-accent)]" strokeWidth={3} />
                  <span>
                    <span className="font-semibold text-[#0F1E45]">{svc.name}.</span>{" "}
                    {svc.description}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <PrimaryButton href="/programs/tech-for-organizations">
                See Tech for Organizations
              </PrimaryButton>
            </div>
          </Reveal>

          <div>
            <Reveal>
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--ff-accent)]">
                Five ways your organization can work with us
              </p>
            </Reveal>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {ORG_WAYS.map((way, i) => (
                <Reveal
                  key={way.title}
                  delay={(i % 2) * 0.06}
                  className={i === ORG_WAYS.length - 1 ? "sm:col-span-2" : undefined}
                >
                  <div className="h-full rounded-3xl border border-[#D5DBEA] bg-[#F5F7FC] ff-light p-6 transition-all hover:border-[#F2A93B]/60 hover:bg-white hover:shadow-[0_14px_40px_rgba(15,30,69,0.07)]">
                    <IconChip icon={way.icon} />
                    <h3 className="mt-4 text-lg font-semibold text-[#0F1E45]">{way.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--ff-muted)]">{way.text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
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
            eyebrow="Four Ways In"
            title="Pick your lane, or"
            highlight="invent a fifth."
            intro="Every partnership starts the same way: what are you great at, and what could we build together for the community?"
          />
        </Reveal>

        <div className="mt-12 grid sm:grid-cols-2 gap-5">
          {PARTNER_TYPES.map((type, i) => (
            <Reveal key={type.title} delay={(i % 2) * 0.08}>
              <div className="group relative h-full bg-white ff-light rounded-3xl p-7 sm:p-9 border border-[#D5DBEA] hover:shadow-[0_18px_50px_rgba(15,30,69,0.08)] hover:border-[#F2A93B]/60 transition-all duration-300 overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FEF4E2] ff-light border border-[#F2A93B]/25 text-[var(--ff-accent)]">
                    <FFIcon name={type.icon} className="h-7 w-7" />
                  </span>
                  <span className="text-outline-gold font-bold text-4xl sm:text-5xl leading-none select-none">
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
                <a
                  href="#partner-form"
                  className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--ff-accent)] group-hover:text-[#0F1E45] transition-colors"
                >
                  Talk about this lane
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </a>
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
            eyebrow="Our Partners"
            title="Organizations"
            highlight="we work with."
            intro="The organizations we build with today, and what we do together."
          />
        </Reveal>

        <div className="mt-12 grid sm:grid-cols-2 gap-5">
          {PARTNERS.map((partner, i) => (
            <Reveal key={partner.name} delay={(i % 2) * 0.06}>
              <div className="flex h-full items-start gap-5 rounded-3xl border border-[#D5DBEA] bg-[#F5F7FC] ff-light p-6 sm:p-7">
                {partner.logo && (
                  <Image
                    src={partner.logo}
                    alt=""
                    width={96}
                    height={48}
                    className="h-12 w-auto shrink-0 object-contain"
                  />
                )}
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
          ))}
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

function PartnerForm() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    organization: "",
    title: "",
    partnershipType: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Split name into first and last
      const nameParts = formData.name.trim().split(" ");
      const firstName = nameParts[0] || "";
      const lastName = nameParts.slice(1).join(" ") || "";

      const result = await routeFormSubmission({
        formType: "partner",
        formData: {
          firstName,
          lastName,
          email: formData.email,
          organization: formData.organization,
          title: formData.title || undefined,
          partnershipType: formData.partnershipType,
          message: formData.message,
          source: "partner_form",
        },
      });

      if (result.success) {
        setIsSubmitted(true);
      } else {
        console.error("Failed to create lead:", result.error);
        setIsSubmitted(true);
      }
    } catch (error) {
      console.error("Error submitting form:", error);
      setIsSubmitted(true);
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
            <Eyebrow>Step One</Eyebrow>
          </div>
          <h2 className="mt-6 font-semibold text-[#0F1E45] text-3xl sm:text-5xl leading-[1.12] tracking-tight">
            Start the{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D98A1C] to-[#F2A93B]">
              conversation.
            </span>
          </h2>
          <p className="mt-4 text-[var(--ff-muted)] text-base sm:text-lg max-w-xl mx-auto">
            Tell us what your organization does and what you need: IT help, a
            Future Tech Session, a cohort to sponsor, roles to fill. We&apos;ll
            bring ideas, and probably snacks.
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
              Let&apos;s build something.
            </h3>
            <p className="mt-3 text-[var(--ff-muted)] max-w-md mx-auto">
              We&apos;ll read your inquiry and reach out within a few business days.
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
                  <label className={labelClass}>Your Name</label>
                  <input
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
                  <label className={labelClass}>Email</label>
                  <input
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
                  <label className={labelClass}>Organization</label>
                  <input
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
                  <label className={labelClass}>Your Title</label>
                  <input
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
                <label className={labelClass}>Partnership Interest</label>
                <select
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
                  <option value="community_org">Community Organization</option>
                  <option value="employer">Employer / Trade Program</option>
                  <option value="sponsor">Sponsor</option>
                  <option value="school">School</option>
                  <option value="other">Other / Not Sure</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Your Partnership Ideas</label>
                <textarea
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
                    Submit Partnership Inquiry
                    <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
              <p className="text-center text-xs text-[var(--ff-subtle)]">
                501(c)(3) nonprofit. We reply to every inquiry, usually within a
                few business days.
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
              <a
                href="#partner-form"
                className="group relative block h-full rounded-3xl overflow-hidden border border-[#F2A93B]/30 bg-gradient-to-br from-[#F2A93B] to-[#D98A1C] p-8 sm:p-10 min-h-[15rem] hover:shadow-[0_0_80px_rgba(242,169,59,0.35)] transition-shadow"
              >
                <p className="text-[#0F1E45]/70 text-xs font-semibold tracking-[0.3em] uppercase">
                  For Organizations
                </p>
                <h2 className="mt-3 font-bold text-[#0F1E45] text-2xl sm:text-3xl leading-tight max-w-md">
                  Start the conversation.
                </h2>
                <p className="mt-2 text-[#0F1E45]/75 max-w-md">
                  Two minutes, one form, zero sales pitch. Tell us who you are and
                  what you need, and we&apos;ll take it from there.
                </p>
                <span className="mt-5 inline-flex items-center gap-2 font-semibold text-[#0F1E45]">
                  Go to the form
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </span>
              </a>
            </Reveal>

            <Reveal delay={0.08}>
              <Link
                href="/get-involved/donate"
                className="group relative block h-full rounded-3xl overflow-hidden border border-white/15 bg-white/[0.04] backdrop-blur p-8 sm:p-10 min-h-[15rem] hover:border-[#F2A93B]/50 transition-colors"
              >
                <p className="text-[#FFC85C] text-xs font-semibold tracking-[0.3em] uppercase">
                  For Believers
                </p>
                <h2 className="mt-3 font-bold text-white text-2xl sm:text-3xl leading-tight max-w-md">
                  Sponsor something real.
                </h2>
                <p className="mt-2 text-white/65 max-w-md">
                  Fund a community movie night, a youth robotics build, or an adult&apos;s
                  first step into a new career. Every dollar is tax-deductible.
                </p>
                <span className="mt-5 inline-flex items-center gap-2 font-semibold text-[#FFC85C]">
                  Make it happen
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

export function PartnerContent() {
  return (
    <>
      <PartnerHero />
      <CoursesOffer />
      <OrgPartnership />
      <PartnerLanes />
      <OrganizationsWeWorkWith />
      <PartnerForm />
      <PartnerCTA />
    </>
  );
}
