"use client";

import { useRef, useState } from "react";
import { Trap } from "@/components/forms/trap";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Send,
  CheckCircle2,
  GraduationCap,
  Handshake,
  Heart,
  Calendar,
  Laptop,
  Users,
  Building2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CtaBand, EASE, Eyebrow } from "@/components/marketing/blocks";
import { routeFormSubmission } from "@/lib/actions/lead-routing";
import { cn } from "@/lib/utils";
import { CONTACT_INFO } from "@/lib/constants";
import { OutsideFrame } from "@/components/site/outside-frame";
import { PrivacyLine } from "@/components/site/privacy-line";

// Map embed built from the real street address (no hand-entered coordinates).
const MAP_EMBED_URL = `https://www.google.com/maps?q=${encodeURIComponent(CONTACT_INFO.address)}&output=embed`;

const contactInfo = [
  {
    icon: MapPin,
    label: "Address",
    value: "6111 S Gramercy Pl, Suite 4",
    detail: "Los Angeles, CA 90047",
    href: "https://maps.google.com/?q=6111+S+Gramercy+Pl+Los+Angeles+CA+90047",
  },
  {
    icon: Phone,
    label: "Phone",
    value: "(323) 970-7083",
    detail: "Mon-Fri 9am-5pm PT",
    href: "tel:+13239707083",
  },
  {
    icon: Mail,
    label: "Email",
    value: "hello@4everforward.net",
    detail: "We usually reply within a few business days",
    href: "mailto:hello@4everforward.net",
  },
];

const inquiryTypes = [
  { value: "general", label: "General Inquiry" },
  { value: "programs", label: "Programs & Enrollment" },
  { value: "events", label: "Events & Making Moments" },
  { value: "volunteer", label: "Volunteering" },
  { value: "partnership", label: "Partner With Us / Tech for Organizations" },
  { value: "donation", label: "Donations" },
  { value: "sponsorship", label: "Sponsorship" },
  { value: "referral", label: "Referring someone we serve" },
  { value: "matching_gift", label: "Matching gift or volunteer grant" },
  { value: "grants_agency", label: "Grants or a public agency" },
  { value: "media", label: "Media & Press" },
];

const quickLinks = [
  {
    title: "Enroll in a program",
    description: "Classes, events and workshops, free for the people in them",
    href: "/get-started",
    icon: GraduationCap,
    color: "gold",
  },
  {
    title: "Find a class",
    description: "Open classes in the Learning Network",
    href: "/network#upcoming",
    icon: Laptop,
    color: "olive",
  },
  {
    title: "Tech for Organizations",
    description: "IT, AI, and custom tools for your mission",
    href: "/programs/tech-for-organizations",
    icon: Building2,
    color: "gold",
  },
  {
    title: "Volunteer",
    description: "Teach, mentor, or crew an event",
    href: "/get-involved/volunteer",
    icon: Users,
    color: "olive",
  },
  {
    title: "Make a donation",
    description: "Put someone in the room: a class, a lab, a movie night",
    href: "/get-involved/donate",
    icon: Heart,
    color: "gold",
  },
  {
    title: "Attend an event",
    description: "Movies on the Menu, Future Tech Sessions, and more",
    href: "/events",
    icon: Calendar,
    color: "olive",
  },
  {
    title: "Sponsor",
    description: "Request our sponsorship packet",
    href: "/get-involved/sponsor",
    icon: Sparkles,
    color: "gold",
  },
  {
    title: "Partner with us",
    description: "Courses, sessions, and classes for your members",
    href: "/get-involved/partner",
    icon: Handshake,
    color: "olive",
  },
];

export function ContactContentPremium() {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    inquiryType: "",
    subject: "",
    message: "",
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
      const result = await routeFormSubmission({
        formType: "contact",
        formData: {
          fax_number: trap.current?.value || undefined,
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          phone: formData.phone || undefined,
          inquiryType: formData.inquiryType,
          topic: inquiryTypes.find((t) => t.value === formData.inquiryType)?.label,
          subject: formData.subject,
          message: formData.message,
          source: "contact_form",
        },
      });

      if (result.success) {
        setIsSubmitted(true);
      } else {
        setError("That didn't go through, and nothing was sent. Please try again, or call or email us.");
      }
    } catch {
      setError("That didn't go through, and nothing was sent. Please try again, or call or email us.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* Hero: light split screen */}
      <section className="relative overflow-hidden bg-[#F5F7FC] ff-light bg-warm-glow">
        <div className="absolute inset-0 bg-dots opacity-60" aria-hidden />
        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 sm:px-6 lg:grid-cols-[1fr_1fr] lg:gap-14 lg:px-8 lg:py-28">
          <div className="max-w-lg">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE }}
            >
              <Eyebrow>Contact Forever Forward</Eyebrow>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1, ease: EASE }}
              className="mt-5 text-4xl sm:text-5xl lg:text-6xl font-bold text-[#0F1E45] leading-[1.06] tracking-tight"
            >
              Tell us{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D98A1C] via-[#F2A93B] to-[#D98A1C]">
                what you need.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3, ease: EASE }}
              className="mt-6 text-lg text-[var(--ff-muted)] leading-relaxed"
            >
              Ready to train for a new career? Curious about AI, robots, or 3D
              printing? Running an organization that needs its tech to work? Have
              a kid who won&apos;t stop talking about robots? Whatever brings you
              here, talk to us.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.5, ease: EASE }}
              className="mt-8 space-y-3"
            >
              {contactInfo.map((info) => (
                <a
                  key={info.label}
                  href={info.href}
                  target={info.label === "Address" ? "_blank" : undefined}
                  rel={info.label === "Address" ? "noopener noreferrer" : undefined}
                  className="flex items-center gap-4 p-4 rounded-2xl bg-white ff-light border border-[#D5DBEA] hover:border-[#F2A93B]/60 hover:shadow-[0_14px_40px_rgba(15,30,69,0.07)] transition-all group"
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#FEF4E2] ff-light border border-[#F2A93B]/30 flex items-center justify-center flex-shrink-0 group-hover:bg-[#F2A93B]/20 transition-colors">
                    <info.icon className="h-6 w-6 text-[var(--ff-accent)]" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-[#0F1E45] break-words">{info.value}</p>
                    <p className="text-sm text-[var(--ff-subtle)]">{info.detail}</p>
                  </div>
                </a>
              ))}
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.15, ease: EASE }}
            className="relative"
          >
            <div className="relative aspect-[4/5] sm:aspect-[4/3] lg:aspect-[4/5] overflow-hidden rounded-[2rem] border border-[#D5DBEA] shadow-[0_24px_70px_rgba(15,30,69,0.12)]">
              <Image
                src="/images/community/about-hero.jpg"
                alt="Neighbors of all ages at a lively Saturday learning day in a neighborhood tech hub"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
            <div className="absolute -bottom-5 left-5 right-5 sm:left-6 sm:right-auto sm:max-w-[280px] rounded-2xl border border-[#D5DBEA] bg-white ff-light p-5 shadow-[0_14px_40px_rgba(15,30,69,0.10)]">
              <div className="text-[var(--ff-accent)] text-3xl font-serif leading-none mb-2" aria-hidden>&ldquo;</div>
              <p className="text-[#0F1E45] font-medium text-sm leading-relaxed">
                Every message is read by a real person on our team.
              </p>
              <p className="text-[var(--ff-subtle)] text-xs mt-3">The Forever Forward Team</p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Form Section */}
      <section className="py-20 lg:py-28 bg-white ff-light">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16">
            {/* Form */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FEF4E2] ff-light text-[var(--ff-accent)] text-sm font-semibold mb-6">
                <Send className="h-4 w-4" />
                Send a message
              </span>

              <h2 className="text-3xl sm:text-4xl font-bold text-[#0F1E45] mb-3">
                How can we help?
              </h2>
              <p className="text-[var(--ff-muted)] mb-8">
                Programs, events, volunteering, partnerships, tech help for your
                organization, or just a question. Pick a topic and tell us a little.
              </p>

              {isSubmitted ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-[#F5F7FC] ff-light rounded-3xl p-10 text-center border border-[#D5DBEA]"
                >
                  <div className="w-20 h-20 rounded-full bg-[#E8EEFB] ff-light flex items-center justify-center mx-auto mb-6">
                    <CheckCircle2 className="h-10 w-10 text-[var(--ff-secondary)]" />
                  </div>
                  <h3 className="text-2xl font-bold text-[#0F1E45] mb-3">Got it. Thank you.</h3>
                  <p className="text-[var(--ff-muted)] leading-relaxed">
                    A real person on our team will get back to you, usually within a few business days.
                  </p>
                </motion.div>
              ) : (
                <form method="post"
                  onSubmit={handleSubmit}
                  className="bg-[#F5F7FC] ff-light rounded-3xl p-6 sm:p-8 border border-[#D5DBEA]"
                >
                  <div className="space-y-6">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="cf-first-name" className="block text-sm font-medium text-[#0F1E45] mb-2">
                          First Name *
                        </label>
                        <Input
 id="cf-first-name"
                          value={formData.firstName}
                          onChange={(e) =>
                            setFormData({ ...formData, firstName: e.target.value })
                          }
                          className="h-12"
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor="cf-last-name" className="block text-sm font-medium text-[#0F1E45] mb-2">
                          Last Name *
                        </label>
                        <Input
 id="cf-last-name"
                          value={formData.lastName}
                          onChange={(e) =>
                            setFormData({ ...formData, lastName: e.target.value })
                          }
                          className="h-12"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="cf-email" className="block text-sm font-medium text-[#0F1E45] mb-2">
                          Email *
                        </label>
                        <Input
 id="cf-email"
                          type="email"
                          value={formData.email}
                          onChange={(e) =>
                            setFormData({ ...formData, email: e.target.value })
                          }
                          className="h-12"
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor="cf-phone" className="block text-sm font-medium text-[#0F1E45] mb-2">
                          Phone
                        </label>
                        <Input
 id="cf-phone"
                          type="tel"
                          value={formData.phone}
                          onChange={(e) =>
                            setFormData({ ...formData, phone: e.target.value })
                          }
                          className="h-12"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="cf-inquiry-type" className="block text-sm font-medium text-[#0F1E45] mb-2">
                        What can we help you with? *
                      </label>
                      <select
 id="cf-inquiry-type"
                        value={formData.inquiryType}
                        onChange={(e) =>
                          setFormData({ ...formData, inquiryType: e.target.value })
                        }
                        className="w-full h-12 rounded-lg border border-[#CBD2E3] bg-white ff-light px-4 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ff-ring)] focus:border-[var(--ff-ring)]"
                        required
                      >
                        <option value="">Select an option</option>
                        {inquiryTypes.map((type) => (
                          <option key={type.value} value={type.value}>
                            {type.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="cf-subject" className="block text-sm font-medium text-[#0F1E45] mb-2">
                        Subject *
                      </label>
                      <Input
 id="cf-subject"
                        value={formData.subject}
                        onChange={(e) =>
                          setFormData({ ...formData, subject: e.target.value })
                        }
                        placeholder="Brief summary of your inquiry"
                        className="h-12"
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="cf-message" className="block text-sm font-medium text-[#0F1E45] mb-2">
                        Message *
                      </label>
                      <textarea
 id="cf-message"
                        value={formData.message}
                        onChange={(e) =>
                          setFormData({ ...formData, message: e.target.value })
                        }
                        rows={5}
                        placeholder="Tell us what's on your mind..."
                        className="w-full rounded-lg border border-[#CBD2E3] bg-white ff-light px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ff-ring)] focus:border-[var(--ff-ring)] resize-none"
                        required
                      />
                    </div>

                    {error && (
                      <p role="alert" className="rounded-xl border border-[#B42318]/30 bg-[#FEF3F2] ff-light px-4 py-3 text-sm font-medium text-[#B42318]">
                        {error}
                      </p>
                    )}
                    <Trap ref={trap} />
                    <Button type="submit" disabled={isSubmitting} className="w-full h-12" size="lg">
                      {isSubmitting ? (
                        "Sending..."
                      ) : (
                        <>
                          <Send className="mr-2 h-4 w-4" />
                          Send message
                        </>
                      )}
                    </Button>
                    <PrivacyLine className="text-center" />
                  </div>
                </form>
              )}
            </motion.div>

            {/* Right Side - Map + Office Info */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-8"
            >
              {/* Map */}
              <div>
                <h3 className="text-xl font-bold text-[#0F1E45] mb-4">Visit our office</h3>
                <div className="aspect-video rounded-3xl overflow-hidden bg-[#ECEFF7] ff-light border border-[#D5DBEA] relative">
                  <OutsideFrame
                    src={MAP_EMBED_URL}
                    title={`Map of the Forever Forward office at ${CONTACT_INFO.address}`}
                    from="Google Maps"
                    button="Show the map"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              </div>

              {/* Office Hours */}
              <div className="bg-[#E8EEFB] ff-light rounded-3xl p-6 border border-[#2B4C9B]/20">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#2B4C9B]/20 flex items-center justify-center flex-shrink-0">
                    <Clock className="h-6 w-6 text-[var(--ff-secondary)]" />
                  </div>
                  <div>
                    <h3 className="font-bold text-[#0F1E45] mb-2">Office hours</h3>
                    <div className="text-sm text-[var(--ff-muted)] space-y-1">
                      <p>Monday - Friday: 9:00 AM - 5:00 PM PT</p>
                      <p>Saturday: By appointment only</p>
                      <p>Sunday: Closed</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Links */}
              <div>
                <h3 className="text-xl font-bold text-[#0F1E45] mb-4">Or go straight there</h3>
                <div className="grid grid-cols-2 gap-3">
                  {quickLinks.map((link) => (
                    <Link
                      key={link.title}
                      href={link.href}
                      className="p-4 rounded-2xl bg-white ff-light border border-[#D5DBEA] hover:border-[#F2A93B]/60 hover:shadow-md transition-all group"
                    >
                      <div
                        className={cn(
                          "w-10 h-10 rounded-lg flex items-center justify-center mb-3",
                          link.color === "gold"
                            ? "bg-[#FEF4E2] ff-light group-hover:bg-[#F2A93B]/20"
                            : "bg-[#E8EEFB] ff-light group-hover:bg-[#2B4C9B]/20"
                        )}
                      >
                        <link.icon
                          className={cn(
                            "h-5 w-5",
                            link.color === "gold" ? "text-[var(--ff-accent)]" : "text-[var(--ff-secondary)]"
                          )}
                        />
                      </div>
                      <h4 className="font-semibold text-[#0F1E45] text-sm mb-1 group-hover:text-[var(--ff-accent)] transition-colors">
                        {link.title}
                      </h4>
                      <p className="text-xs text-[var(--ff-subtle)]">{link.description}</p>
                    </Link>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Closing CTA (the page's one dark accent) */}
      <CtaBand
        eyebrow="Ready when you are"
        title="You don't need it all figured out."
        body="Come to an event, join a class, or just call. Bring your questions; we'll take it from there."
        primary={{ href: "/get-started", label: "Get started" }}
        secondary={{ href: "/events", label: "See upcoming events" }}
      />
    </>
  );
}
