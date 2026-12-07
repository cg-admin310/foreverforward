// The programs a person can apply to from /get-involved/enroll, and how a
// `?program=` link resolves. Kept out of the client component so the server page
// can read it too.

import { getUmbrellaBySlug, UMBRELLAS } from "@/lib/data/umbrellas";
import type { ProgramType } from "@/types/database";

/**
 * How much the form asks for.
 * - short: drop-ins and one-off events (name, email, phone, ZIP, notes)
 * - adult: cohort programs for adults (the full form)
 * - youth: cohort programs for young people; a parent or guardian fills it in
 */
export type EnrollFormKind = "short" | "adult" | "youth";

// Each maps to a CRM ProgramType (kept stable) while the specific program name
// is passed through as the interest so the admin sees exactly which one they chose.
export type EnrollableProgram = {
  slug: string;
  name: string;
  umbrella: string;
  audience: "adults" | "fathers" | "everyone" | "youth" | "kids";
  blurb: string;
  duration: string;
  format: string;
  icon: string;
  programType: ProgramType;
  formKind: EnrollFormKind;
  /** Youth programs only: what to call the young person in labels. */
  participantNoun?: "child" | "teen";
  /** Youth programs only: the ages, shown in the parent or guardian note. */
  ages?: string;
  /**
   * An instructor-led class with no dates set yet: the sign-up is a show of
   * interest, and we call with the next class dates and place.
   */
  classInterest?: boolean;
  /**
   * Which side of the Enroll page it's on. "program": the in-person programs
   * (events, workshops, labs). "course": a Learning Network course, joined
   * through an open class or this waitlist.
   */
  track: "program" | "course";
  /**
   * Not offered in the chooser any more (its training moved into a Learning
   * Network course), but an old `?program=` link still opens its form.
   */
  hidden?: boolean;
};

export const enrollablePrograms: EnrollableProgram[] = [
  {
    slug: "it-foundations",
    name: "IT & Cybersecurity Foundations",
    umbrella: "Career Forward",
    audience: "adults",
    blurb: "Prepare to sit for the CompTIA Tech+ exam and start a real tech career, help desk to network engineer.",
    duration: "12 weeks",
    format: "Hybrid",
    icon: "certificate",
    programType: "father_forward",
    formKind: "adult",
    track: "course",
    hidden: true,
  },
  {
    slug: "networking-live",
    name: "Networking Live",
    umbrella: "Career Forward",
    audience: "adults",
    blurb: "Build a live network by hand, then tour the Cosm LED dome in Inglewood.",
    duration: "Half-day",
    format: "Hands-on + trip",
    icon: "network",
    programType: "father_forward",
    formKind: "short",
    track: "program",
  },
  {
    slug: "security-path",
    name: "The Security Path",
    umbrella: "Career Forward",
    audience: "adults",
    blurb: "Safety training and a real door into an armed-security career.",
    duration: "One-day",
    format: "Training",
    icon: "bolt",
    programType: "father_forward",
    formKind: "adult",
    track: "program",
  },
  {
    slug: "father-forward",
    name: "Father Forward",
    umbrella: "Career Forward",
    audience: "fathers",
    blurb: "The fathers track: the same free training plus brotherhood, mentorship, and leadership.",
    duration: "Ongoing",
    format: "Fathers track",
    icon: "crew",
    programType: "father_forward",
    formKind: "adult",
    track: "course",
    hidden: true,
  },
  {
    slug: "father-forward-project-class",
    name: "The Father Forward Project",
    umbrella: "Learning Network",
    audience: "adults",
    blurb:
      "The tech running your house and your job, what IT work asks and pays, and a plan for what's next. Tell us you're interested and we'll call you when a class opens near you.",
    duration: "6 sessions",
    format: "Taught as a class",
    icon: "book",
    programType: "father_forward",
    formKind: "short",
    classInterest: true,
    track: "course",
  },
  {
    slug: "future-tech-sessions",
    name: "Future Tech Sessions",
    umbrella: "Future Tech",
    audience: "everyone",
    blurb: "Free hands-on introductions to AI, robots, 3D printing, satellites, and more.",
    duration: "90 minutes",
    format: "Community sites",
    icon: "rocket",
    programType: "father_forward",
    formKind: "short",
    track: "program",
  },
  {
    slug: "future-tech-lab",
    name: "Future Tech Lab",
    umbrella: "Future Tech",
    audience: "youth",
    blurb: "Robots, AI, 3D printing, and a field trip inside a real tech company. Ages 16 and up.",
    duration: "8 weeks",
    format: "Hybrid",
    icon: "robot",
    programType: "tech_ready_youth",
    formKind: "youth",
    participantNoun: "teen",
    ages: "16 and up",
    track: "program",
  },
  {
    slug: "tech-ready-youth-class",
    name: "Tech Ready Youth",
    umbrella: "Learning Network",
    audience: "youth",
    blurb:
      "Take a laptop apart, program a robot, print in 3D and more, ages 13 to 18. Tell us you're interested and we'll call you when a class opens near you.",
    duration: "7 sessions",
    format: "Taught as a class",
    icon: "satellite",
    programType: "tech_ready_youth",
    formKind: "youth",
    participantNoun: "teen",
    ages: "13 to 18",
    classInterest: true,
    track: "course",
  },
  {
    slug: "trade-courses",
    name: "Trade courses (coming soon)",
    umbrella: "Learning Network",
    audience: "adults",
    blurb:
      "HVAC, auto and EV, electrical and security careers are in the works. Tell us which one you want and you'll hear first when its first class opens.",
    duration: "Coming soon",
    format: "Taught as a class",
    icon: "briefcase",
    programType: "father_forward",
    formKind: "short",
    classInterest: true,
    track: "course",
  },
  {
    slug: "stories-from-my-future",
    name: "Stories from My Future",
    umbrella: "For Kids",
    audience: "kids",
    blurb: "Save a spot at the next one: kids 6 to 12 write a story with an AI partner and 3D-print their own hero.",
    duration: "Workshop",
    format: "In-person",
    icon: "spark",
    programType: "stories_from_my_future",
    formKind: "youth",
    participantNoun: "child",
    ages: "6 to 12",
    track: "program",
  },
];

export function getEnrollableProgram(slug: string): EnrollableProgram | undefined {
  return enrollablePrograms.find((p) => p.slug === slug);
}

/** A `?program=` umbrella link: show only that umbrella's programs. */
export type EnrollUmbrellaFilter = { name: string; slugs: string[] };

/**
 * Turns the `?program=` value into a preselected program, an umbrella filter, or
 * neither (unknown or missing slugs fall back to the normal chooser).
 */
export function resolveProgramParam(raw: string | string[] | undefined): {
  program?: string;
  umbrella?: EnrollUmbrellaFilter;
} {
  const value = (Array.isArray(raw) ? raw[0] : raw)?.trim().toLowerCase();
  if (!value) return {};

  if (getEnrollableProgram(value)) return { program: value };

  // Guard with hasOwn: the umbrella lookup is a plain object, so a slug like
  // "constructor" must not match an inherited property.
  const umbrella = Object.hasOwn(UMBRELLAS, value) ? getUmbrellaBySlug(value) : undefined;
  if (umbrella && Array.isArray(umbrella.programs)) {
    // The umbrella's program pages, plus choices filed under it here (like the
    // instructor-led classes), each once.
    const slugs = [
      ...new Set([
        ...umbrella.programs
          .map((p) => p.slug)
          .filter((slug) => Boolean(getEnrollableProgram(slug))),
        ...enrollablePrograms.filter((p) => p.umbrella === umbrella.name).map((p) => p.slug),
      ]),
    ];
    if (slugs.length > 0) return { umbrella: { name: umbrella.name, slugs } };
  }

  return {};
}
