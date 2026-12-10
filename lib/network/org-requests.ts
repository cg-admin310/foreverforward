// Shapes and copy for organizations asking to join the network. Kept out of
// the server action file, which may only export async functions.

import { CATALOG_COURSES } from "@/lib/data/learning-network";

export interface OrgRequestInput {
  orgName: string;
  contactName: string;
  contactEmail: string;
  about?: string;
  audience?: string;
  expectedLearners?: number;
  /** Who should lead their classes. */
  lead?: LeadPreference;
  /** Course slugs they're interested in (see REQUEST_COURSES). */
  courses?: string[];
  /** Interested in Proving Ground (Quest headsets in class). */
  wantsHeadsets?: boolean;
  /** Wants to borrow laptops for class. Kept in the request's note (no column of its own). */
  wantsLaptops?: boolean;
  agreed: boolean;
  /** A hidden field people never see; only bots fill it in. */
  website?: string;
}

export type LeadPreference = "own" | "forever_forward" | "not_sure";

/** The ways an organization can run a class, as the request form offers them. */
export const LEAD_OPTIONS: { value: LeadPreference; title: string; body: string }[] = [
  {
    value: "own",
    title: "We'll lead it",
    body: "Your staff lead the class after a short facilitator course, with session plans and worksheets ready to go.",
  },
  {
    value: "forever_forward",
    title: "Forever Forward leads it",
    body: "One of our instructors teaches the class at your site.",
  },
  { value: "not_sure", title: "Not sure yet", body: "We'll talk it through with you." },
];

export const LEAD_LABEL: Record<LeadPreference, string> = {
  own: "Their own staff lead it",
  forever_forward: "Forever Forward leads it",
  not_sure: "Not sure yet",
};

/**
 * The courses an organization can ask for, by course slug: the two open now,
 * then the catalog in the works (lib/data/learning-network). Asking for a
 * course in the works tells us what to build and open first.
 */
export type RequestCourseStatus = "open" | "led" | "self";
export const REQUEST_COURSES: { slug: string; title: string; who: string; status: RequestCourseStatus }[] = [
  { slug: "father-forward-project", title: "The Father Forward Project", who: "For fathers and father figures", status: "open" },
  { slug: "tech-ready-youth", title: "Tech Ready Youth", who: "For ages 13 to 18", status: "open" },
  ...CATALOG_COURSES.filter((c) => !c.ffOnly).map((c) => ({ slug: c.slug, title: c.name, who: c.who, status: c.format })),
];

/** Fired on window by "Add to my request" links; the request form adds the course (detail: slug). */
export const ADD_COURSE_EVENT = "ff:add-course";

/** A course's name for emails and the review screen. */
export function requestCourseTitle(slug: string): string {
  return REQUEST_COURSES.find((c) => c.slug === slug)?.title ?? slug;
}

/** An organization already in the network asking for more courses, or for an instructor. */
export interface MoreCoursesInput {
  orgId: string;
  courses: string[];
  lead?: LeadPreference;
  note?: string;
}

/** The partner terms in plain words, shown before someone asks to join. */
export const PARTNER_TERMS: { title: string; body: string }[] = [
  {
    title: "Learners never pay",
    body: "Your learners never pay for Forever Forward's courses, and you may not charge them. For your organization, we send a quote, whether your staff lead the class or one of our instructors does, and a sponsor can cover it.",
  },
  {
    title: "You run the room",
    body: "You name a lead contact. When your own staff lead the class, at least one of them takes the short facilitator course first. You provide the space and devices, or device access.",
  },
  {
    title: "Teens need extra care",
    body: "To serve 13 to 17-year-olds you turn on teen membership, every teen needs a parent or guardian's OK, and you follow your own safeguarding policy.",
  },
  {
    title: "Learners own their accounts",
    body: "You see your learners' progress, scores and attendance. Nobody but the learner sees their private journal. Demographics, if you collect them, are only ever shown as totals.",
  },
  {
    title: "The content stays as it is",
    body: "You can't copy, edit or resell the courses. You can print the guide and worksheets for your classes and say you offer them in partnership with Forever Forward.",
  },
  {
    title: "Grants",
    body: "Either of us can name the other in a grant application with written OK, and you can use the network's reports as evidence.",
  },
];
