// The programs a person can apply to from /get-involved/enroll, and how a
// `?program=` link resolves. Kept out of the client component so the server page
// can read it too.

import { getUmbrellaBySlug, UMBRELLAS } from "@/lib/data/umbrellas";
import { ageFrom } from "@/lib/age";
import { CONTACT_INFO } from "@/lib/constants";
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
  /** Youth programs only: the youngest and oldest the form takes, and where to send anyone else. */
  ageLimits?: { min: number; max: number; tooYoung: string; tooOld: string };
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
    umbrella: "Learning Network",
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
    slug: "father-forward",
    name: "Father Forward",
    umbrella: "Learning Network",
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
    blurb: "Robots, AI, 3D printing and satellites, ending with a gaming tournament. Ages 16 and up.",
    duration: "8 weeks",
    format: "In person",
    icon: "robot",
    programType: "tech_ready_youth",
    formKind: "youth",
    participantNoun: "teen",
    ages: "16 and up",
    ageLimits: {
      min: 16,
      max: 19,
      tooYoung: "Future Tech Lab is for ages 16 and up. Ages 13 to 15 can join Tech Ready Youth in LULA.",
      tooOld: "This form is for teens 16 to 19.",
    },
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
    ageLimits: {
      min: 6,
      max: 12,
      tooYoung: "Stories from My Future is for kids 6 to 12.",
      tooOld: "Stories from My Future is for kids 6 to 12. Teens have their own classes in LULA.",
    },
    track: "program",
  },
];

/** What's wrong with a birth date for this program, in words for the person filling in the form. Null when it fits. */
export function birthDateProblem(program: EnrollableProgram, born: string): string | null {
  const age = ageFrom(born);
  if (age === null) return "Enter a real date of birth, in the past";
  const call = `Check the year, or call us at ${CONTACT_INFO.phone} and we'll help.`;
  const limits = program.ageLimits;
  if (limits && age < limits.min) return `${limits.tooYoung} ${call}`;
  if (limits && age > limits.max) return `${limits.tooOld} ${call}`;
  if (program.formKind === "adult" && age < 18) return `This form is for adults 18 and older. ${call}`;
  return null;
}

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
