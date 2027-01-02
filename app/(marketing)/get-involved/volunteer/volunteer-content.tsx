"use client";

/**
 * Volunteer — "Got skills? Got a Saturday?"
 * Light-first community design: a hero, four ways to show up (teach sessions,
 * mentor learners of all ages, crew events, lend tech or trade skills), a slim
 * "what it takes" strip, and the sign-up form (submission logic unchanged).
 */

import { PrivacyLine } from "@/components/site/privacy-line";
import { useRef, useState } from "react";
import { Trap } from "@/components/forms/trap";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { FFIcon, type FFIconName } from "@/components/shared/ff-icons";
import {
  EASE,
  Eyebrow,
  IconChip,
  Reveal,
  SecondaryButton,
  SectionHeading,
} from "@/components/marketing/blocks";
import { routeFormSubmission } from "@/lib/actions/lead-routing";

/* ----------------------------------------------------------------------------
 * Data — role titles double as the submitted interest values. Do not rename.
 * ------------------------------------------------------------------------- */

const VOLUNTEER_ROLES: {
  icon: FFIconName;
  title: string;
  commitment: string;
  text: string;
}[] = [
  {
    icon: "compass",
    title: "Career Pathway Mentor",
    commitment: "2-4 hours/week",
    text: "Mentor learners of all ages. Walk beside an adult on the IT or trades pathway, or encourage a young builder: real talk, resume help, and someone in their corner.",
  },
  {
    icon: "crew",
    title: "Event Crew",
    commitment: "Flexible",
    text: "Help run Movies on the Menu, Future Tech Sessions, robot races, and community pop-ups. You keep the joy on schedule.",
  },
  {
    icon: "book",
    title: "Instructor / Guest Speaker",
    commitment: "By session",
    text: "Teach a hands-on session or tell your career story. Technicians, tradespeople, engineers, and creators all welcome.",
  },
  {
    icon: "chip",
    title: "Tech Volunteer",
    commitment: "Project-based",
    text: "Lend your tech skills: dev, design, data, IT, or AI. Help build community apps and help local organizations get their tech working.",
  },
];

/* ----------------------------------------------------------------------------
 * 1. Hero
 * ------------------------------------------------------------------------- */

function VolunteerHero() {
  return (
    <section className="relative overflow-hidden bg-[#F5F7FC] ff-light bg-warm-glow">
      <div className="absolute inset-0 bg-dots opacity-60" aria-hidden />
      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:px-8 lg:py-28">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE }}
        >
          <Eyebrow>Volunteer with us</Eyebrow>
          <h1 className="mt-5 text-4xl sm:text-5xl lg:text-[4rem] font-bold text-[#0F1E45] leading-[1.04] tracking-tight">
            Got a Saturday?{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D98A1C] via-[#F2A93B] to-[#D98A1C]">
              Volunteer in LA.
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-lg sm:text-xl text-[var(--ff-muted)] leading-relaxed">
            Teach a session, mentor a learner, crew a family night or lend
            your tech skills. Someone here will be able to do something new
            because you showed up.
          </p>
          <p className="mt-4 text-sm text-[var(--ff-subtle)] tracking-wide">
            We train you. Looking for paid work instead?{" "}
            <Link href="/work-with-us" className="font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4">
              See the roles we&apos;re filling
            </Link>
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-4">
            <a
              href="#volunteer-form"
              className="group inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] text-[#0F1E45] font-semibold shadow-[0_8px_30px_rgba(242,169,59,0.25)] hover:shadow-[0_10px_40px_rgba(242,169,59,0.45)] transition-shadow"
            >
              Sign up to volunteer
              <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </a>
            <SecondaryButton href="#roles">See the Roles</SecondaryButton>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.1, ease: EASE }}
          className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border border-[#D5DBEA] shadow-[0_24px_70px_rgba(15,30,69,0.12)]"
        >
          <Image
            src="/images/community/future-tech-sessions.jpg"
            alt="A presenter pointing to a drawing of a satellite on a projector screen while a room of adults and kids listens from folding chairs"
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
 * 2. Ways to show up
 * ------------------------------------------------------------------------- */

function VolunteerRoles() {
  return (
    <section id="roles" className="relative bg-white ff-light py-24 sm:py-28 overflow-hidden scroll-mt-20">
      <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="Ways to show up"
            title="No perfection required."
            highlight="Just presence."
            intro="Pick what fits your skills and your calendar. Every role puts you in the room with people building something new."
          />
        </Reveal>

        <div className="mt-12 grid sm:grid-cols-2 gap-5">
          {VOLUNTEER_ROLES.map((role, i) => (
            <Reveal key={role.title} delay={(i % 2) * 0.08}>
              <div className="group relative h-full bg-[#F5F7FC] ff-light rounded-3xl p-7 sm:p-9 border border-[#D5DBEA] hover:bg-white hover:shadow-[0_18px_50px_rgba(15,30,69,0.08)] hover:border-[#F2A93B]/60 transition-all duration-300 overflow-hidden">
                <div className="flex items-center justify-between gap-4">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FEF4E2] ff-light border border-[#F2A93B]/25 text-[var(--ff-accent)]">
                    <FFIcon name={role.icon} className="h-7 w-7" />
                  </span>
                  <span className="inline-flex items-center rounded-full border border-[#2B4C9B]/30 bg-[#E8EEFB] ff-light px-3 py-1.5 text-[11px] font-semibold tracking-wide uppercase text-[var(--ff-secondary)]">
                    {role.commitment}
                  </span>
                </div>
                <h3 className="mt-6 text-xl sm:text-2xl font-semibold text-[#0F1E45] tracking-tight">
                  {role.title}
                </h3>
                <p className="mt-3 text-[var(--ff-muted)] text-sm sm:text-base leading-relaxed">
                  {role.text}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 3. What it takes — slim strip
 * ------------------------------------------------------------------------- */

const TAKES: { icon: FFIconName; text: string }[] = [
  { icon: "route", text: "Event crew can give a few hours a month; mentors, a few hours a week. We schedule around your actual life." },
  { icon: "certificate", text: "We train you. A record doesn't rule you out of work with adults; anyone working with young people under 18 completes a Live Scan background check and mandated-reporter training first." },
  { icon: "crew", text: "You're never solo. There's always a crew beside you." },
];

function WhatItTakes() {
  return (
    <section className="relative bg-[#F5F7FC] ff-light py-20 sm:py-24 overflow-hidden">
      <div className="absolute inset-0 bg-dots opacity-50" aria-hidden />
      <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="What it takes"
            title="You show up."
            highlight="We handle the rest."
          />
        </Reveal>

        <div className="mt-10 grid sm:grid-cols-3 gap-4">
          {TAKES.map((item, i) => (
            <Reveal key={item.text} delay={i * 0.08}>
              <div className="flex h-full items-start gap-4 rounded-3xl border border-[#D5DBEA] bg-white ff-light p-6">
                <IconChip icon={item.icon} className="h-11 w-11" />
                <p className="text-[var(--ff-muted)] text-sm sm:text-base leading-relaxed">
                  {item.text}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 4. The form — field names and values unchanged
 * ------------------------------------------------------------------------- */

const fieldClass =
  "w-full rounded-xl border border-[#D5DBEA] bg-white ff-light px-4 py-3 text-sm text-[#0F1E45] placeholder:text-[var(--ff-subtle)]/70 focus:outline-none focus:border-[var(--ff-ring)] focus:ring-2 focus:ring-[var(--ff-ring)]/25 transition-colors";

const labelClass =
  "block text-[11px] font-semibold tracking-[0.14em] uppercase text-[var(--ff-muted)] mb-2";

function VolunteerForm() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    employer: "",
    interests: [] as string[],
    availability: "",
    experience: "",
  });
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
        formType: "volunteer",
        formData: {
          fax_number: trap.current?.value || undefined,
          firstName,
          lastName,
          email: formData.email,
          phone: formData.phone || undefined,
          employer: formData.employer.trim() || undefined,
          skills: formData.interests,
          availability: formData.availability,
          message: formData.experience,
          source: "volunteer_form",
        },
      });

      if (result.success) {
        setIsSubmitted(true);
      } else {
        console.error("Failed to create lead:", result.error);
        setError("That didn't go through, and nothing was sent. Please try again, or reach us through the contact page.");
      }
    } catch (err) {
      console.error("Error submitting form:", err);
      setError("That didn't go through, and nothing was sent. Please try again, or reach us through the contact page.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleInterest = (role: string) => {
    setFormData((prev) => ({
      ...prev,
      interests: prev.interests.includes(role)
        ? prev.interests.filter((r) => r !== role)
        : [...prev.interests, role],
    }));
  };

  return (
    <section id="volunteer-form" className="relative bg-[#ECEFF7] ff-light bg-warm-glow py-24 sm:py-32 overflow-hidden scroll-mt-20">
      <div className="absolute inset-0 bg-dots opacity-50" aria-hidden />
      <div className="relative max-w-3xl mx-auto px-5 sm:px-6 lg:px-8">
        <div className="text-center">
          <div className="flex justify-center">
            <Eyebrow>Roll call</Eyebrow>
          </div>
          <h2 className="mt-6 font-semibold text-[#0F1E45] text-3xl sm:text-5xl leading-[1.12] tracking-tight">
            Sign up to{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D98A1C] to-[#F2A93B]">
              volunteer.
            </span>
          </h2>
          <p className="mt-4 text-[var(--ff-muted)] text-base sm:text-lg max-w-xl mx-auto">
            Tell us who you are and what you&apos;re good at. We&apos;ll find you a spot.
          </p>
        </div>

        {isSubmitted ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="mt-12 bg-white ff-light rounded-3xl p-10 sm:p-12 text-center border border-[#F2A93B]/30 shadow-[0_12px_48px_rgba(242,169,59,0.14)]"
          >
            <div className="w-16 h-16 rounded-full bg-[#E8EEFB] ff-light border border-[#2B4C9B]/30 flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-8 w-8 text-[var(--ff-secondary)]" />
            </div>
            <h3 className="mt-5 text-2xl font-semibold text-[#0F1E45] tracking-tight">
              Good looking out.
            </h3>
            <p className="mt-3 text-[var(--ff-muted)] max-w-md mx-auto">
              We&apos;ll read your application and reach out within a week to find
              where you fit best. In the meantime, guard that Saturday.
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
                  <label htmlFor="vf-name" className={labelClass}>Full Name</label>
                  <input
 id="vf-name"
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
                  <label htmlFor="vf-email" className={labelClass}>Email</label>
                  <input
 id="vf-email"
                    className={fieldClass}
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="vf-phone" className={labelClass}>Phone Number</label>
                <input
                  id="vf-phone"
                  className={fieldClass}
                  type="tel"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  placeholder="Optional"
                />
              </div>

              <div>
                <label htmlFor="vf-employer" className={labelClass}>
                  Employer (for volunteer grants or a company team)
                </label>
                <input
                  id="vf-employer"
                  autoComplete="organization"
                  className={fieldClass}
                  value={formData.employer}
                  onChange={(e) =>
                    setFormData({ ...formData, employer: e.target.value })
                  }
                  placeholder="Optional"
                />
              </div>

              <fieldset>
                <legend className={labelClass}>
                  Areas of Interest (select all that apply)
                </legend>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {VOLUNTEER_ROLES.map((role) => {
                    const selected = formData.interests.includes(role.title);
                    return (
                      <button
                        key={role.title}
                        type="button"
                        onClick={() => toggleInterest(role.title)}
                        aria-pressed={selected}
                        className={cn(
                          "flex items-center gap-3 p-3.5 rounded-xl border text-left text-sm font-medium transition-all",
                          selected
                            ? "border-[#F2A93B] bg-[#FEF4E2] ff-light text-[#0F1E45] shadow-[0_4px_16px_rgba(242,169,59,0.18)]"
                            : "border-[#CBD2E3] text-[var(--ff-muted)] hover:border-[#F2A93B]/60"
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors",
                            selected
                              ? "bg-[#F2A93B]/15 border-[#F2A93B]/40 text-[var(--ff-accent)]"
                              : "bg-[#F5F7FC] ff-light border-[#CBD2E3] text-[var(--ff-subtle)]"
                          )}
                        >
                          <FFIcon name={role.icon} className="h-4.5 w-4.5" />
                        </span>
                        {role.title}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <label htmlFor="vf-availability" className={labelClass}>Availability</label>
                <select
 id="vf-availability"
                  value={formData.availability}
                  onChange={(e) =>
                    setFormData({ ...formData, availability: e.target.value })
                  }
                  className={fieldClass}
                  required
                >
                  <option value="">Select your availability</option>
                  <option value="weekday-mornings">Weekday mornings</option>
                  <option value="weekday-evenings">Weekday evenings</option>
                  <option value="weekends">Weekends</option>
                  <option value="flexible">Flexible</option>
                </select>
              </div>

              <div>
                <label htmlFor="vf-experience" className={labelClass}>Relevant Experience</label>
                <textarea
 id="vf-experience"
                  value={formData.experience}
                  onChange={(e) =>
                    setFormData({ ...formData, experience: e.target.value })
                  }
                  rows={4}
                  placeholder="What do you do (tech, a trade, teaching, events), and what makes you want to do this with us?"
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
                    Submit application
                    <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
              <PrivacyLine className="text-center">We only use this to place you as a volunteer.</PrivacyLine>
              <p className="text-center text-xs text-[var(--ff-subtle)]">
                501(c)(3) nonprofit. Live Scan and mandated-reporter training for anyone working with young people, and we train
                every volunteer before day one.
              </p>
            </div>
          </motion.form>
        )}
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * 5. Closing CTA pair (the one dark accent on the page)
 * ------------------------------------------------------------------------- */

function VolunteerCTA() {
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
                href="#volunteer-form"
                className="group relative block h-full rounded-3xl overflow-hidden border border-[#F2A93B]/30 bg-gradient-to-br from-[#F2A93B] to-[#D98A1C] p-8 sm:p-10 min-h-[15rem] hover:shadow-[0_0_80px_rgba(242,169,59,0.35)] transition-shadow"
              >
                <p className="text-[#0F1E45]/70 text-xs font-semibold tracking-[0.3em] uppercase">
                  For doers
                </p>
                <h2 className="mt-3 font-bold text-[#0F1E45] text-2xl sm:text-3xl leading-tight max-w-md">
                  Give us that Saturday.
                </h2>
                <p className="mt-2 text-[#0F1E45]/75 max-w-md">
                  Two minutes to sign up. Then you get to watch someone build
                  their first robot or wire their first network, and know you
                  helped.
                </p>
                <span className="mt-5 inline-flex items-center gap-2 font-semibold text-[#0F1E45]">
                  Sign up to volunteer
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </span>
              </a>
            </Reveal>

            <Reveal delay={0.08}>
              <Link
                href="/contact"
                className="group relative block h-full rounded-3xl overflow-hidden border border-white/15 bg-white/[0.04] backdrop-blur p-8 sm:p-10 min-h-[15rem] hover:border-[#F2A93B]/50 transition-colors"
              >
                <p className="text-[#FFC85C] text-xs font-semibold tracking-[0.3em] uppercase">
                  For tradespeople
                </p>
                <h2 className="mt-3 font-bold text-white text-2xl sm:text-3xl leading-tight max-w-md">
                  Know a trade? Help us build the next track.
                </h2>
                <p className="mt-2 text-white/65 max-w-md">
                  HVAC techs, plumbers, electricians, mechanics, welders: your
                  know-how could become a whole career pathway for adults in LA.
                </p>
                <span className="mt-5 inline-flex items-center gap-2 font-semibold text-[#FFC85C]">
                  Talk to us
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </span>
              </Link>
            </Reveal>
          </div>

          <p className="relative mt-8 text-center text-white/55 text-sm">
            Not sure where you&apos;d fit?{" "}
            <Link href="/contact" className="text-[#FFC85C] hover:underline">
              Talk to us
            </Link>{" "}
            and we&apos;ll help you find your spot.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * Page
 * ------------------------------------------------------------------------- */

export function VolunteerContent() {
  return (
    <>
      <VolunteerHero />
      <VolunteerRoles />
      <WhatItTakes />
      <VolunteerForm />
      <VolunteerCTA />
    </>
  );
}
