// Copy every sponsor proposal shares. Company-specific copy lives in the
// database (see types.ts). Everything here is written to read well after
// machine translation: short sentences, no idioms.

import type { ProposalAddOn, SessionId, TierId } from "./types";

/** Weeks from the printers arriving to the first family group. TJ to confirm. */
export const FIRST_GROUP_WEEKS = 8;

/** How long the partnership runs before renewal, and how long the category is held. */
export const TERM_MONTHS = 12;

export const STATUS_LINE = "We haven't run a group yet. Your printers open the first one.";

export const CATEGORY_LINE = `We're asking a few printer makers. The first to commit becomes our only printer partner for ${TERM_MONTHS} months.`;

export const notEndorsed = (company: string) =>
  `A proposal from Forever Forward. ${company} has not endorsed this page.`;

export interface Tier {
  id: TierId;
  name: string;
  /** "{n} {model}" is filled in from the page's printer. */
  printers: (model: string) => string;
  filament: string;
  /** What it makes possible. */
  unlocks: string;
}

export const TIERS: Record<TierId, Tier> = {
  pilot: {
    id: "pilot",
    name: "First printer",
    printers: (m) => `1 ${m}`,
    filament: "PLA for one group",
    unlocks: "We run the first family group on it and send you the report.",
  },
  starter: {
    id: "starter",
    name: "Starter lab",
    printers: (m) => `4 ${m}`,
    filament: "A season of PLA",
    unlocks: "One group of 10 kids and their parents, with a printer for every two or three kids.",
  },
  full: {
    id: "full",
    name: "Full lab",
    printers: (m) => `8 ${m}`,
    filament: "A year of PLA",
    unlocks: "Two groups at once, or families printing at our community events.",
  },
  mobile: {
    id: "mobile",
    name: "Mobile lab",
    printers: (m) => `4 ${m}, plus cases and a travel kit`,
    filament: "A season of PLA",
    unlocks: "We take the lab to churches, libraries and schools across South LA.",
  },
};

export const SHIP_TO = "One shipping address: our home base in South Los Angeles.";

export const DEFAULT_ADD_ONS: ProposalAddOn[] = [
  { id: "training", label: "Training for our instructors", unlocks: "Your courses, so every adult in the room teaches your printer well." },
  { id: "tools", label: "Access to your tools for families", unlocks: "Parents keep using your app and model library at home." },
  { id: "volunteers", label: "A volunteer day for your team", unlocks: "Your people print with our families, and see the work for themselves." },
  { id: "parts", label: "Spare parts", unlocks: "Nozzles, plates and belts on hand, so a group never stops." },
];

/** What every sponsor gets, on every page. */
export const WHAT_YOU_GET: { title: string; body: string }[] = [
  {
    title: "Your printer in every printer lab",
    body: "Every 3D-printing lab in our free courses shows your printer with your name on it, for as long as we work together.",
  },
  {
    title: "A page of your own in the course",
    body: "Learners meet you on a sponsor page: your message, a link, and a captioned video of up to about 90 seconds. You're also featured on our public sponsors page.",
  },
  {
    title: "Stories you can share",
    body: "Photos and short clips of prints in progress, hands only and with families' OK, for your own channels.",
  },
  {
    title: "Print days with your name",
    body: "Co-branded print days at our community events, and a short report after every group.",
  },
  {
    title: "New makers who know your tools",
    body: "Families leave knowing your printer, your app and your model library, and keep printing at home.",
  },
  {
    title: "A say in year two",
    body: "You help plan what we build next together.",
  },
];

/** What a sponsor approves: the safeguards. */
export const WHAT_YOU_APPROVE: string[] = [
  "Every use of your name, color and printer, before it goes live.",
  `A ${TERM_MONTHS}-month term, renewable, as our only printer partner.`,
  "We do the work: setup, teaching, upkeep, safety and reporting.",
];

/** What it takes from the sponsor. */
export const WHAT_IT_TAKES: string[] = [
  "Ship the printers and filament to one address.",
  "Send your brand kit: logo, colors, a short message, and a video if you'd like.",
  "One call to agree on the details.",
];

/** The first 90 days, in order. */
export const FIRST_90_DAYS: { when: string; what: string }[] = [
  { when: "Week 1", what: "A call, then a one-page agreement." },
  { when: "Weeks 2 to 4", what: "The printers arrive. Our instructors set them up and train on them." },
  { when: "Weeks 4 to 6", what: "Your brand goes live in our printer labs, after you approve it." },
  { when: `By week ${FIRST_GROUP_WEEKS}`, what: "The first group of 10 kids and their parents starts." },
  { when: "Day 90", what: "Your first report: who came, what they made, what we learned." },
];

export interface Session {
  id: SessionId;
  name: string;
  kids: string;
  parents: string;
}

/** Stories from My Future, session by session (lib/data/programs.ts has the public version). */
export const SESSIONS: Session[] = [
  {
    id: "imagine",
    name: "Imagine",
    kids: "Kids learn what every story needs: a hero, a want, a journey.",
    parents: "Parents meet the printer and see a first print start to finish.",
  },
  {
    id: "invent",
    name: "Invent",
    kids: "Each kid invents a hero and draws it by hand.",
    parents: "Parents learn to load filament and level the plate.",
  },
  {
    id: "write",
    name: "Write",
    kids: "Kids write their hero's story with an AI partner, in their own words.",
    parents: "Parents learn to slice a model and send it to the printer.",
  },
  {
    id: "create",
    name: "Create",
    kids: "The drawing becomes a 3D model, and the hero prints.",
    parents: "Parents run the print. Every family takes home a hero and the story.",
  },
];

/** Straight answers to the questions a careful sponsor asks. */
export const STRAIGHT_ANSWERS = (ein: string): { q: string; a: string }[] => [
  {
    q: "Are you a registered nonprofit? Do we get a receipt?",
    a: `Yes. Forever Forward Foundation is a 501(c)(3) nonprofit, EIN ${ein}. We send a receipt for your gift in kind, and our IRS letter if you'd like it.`,
  },
  { q: "Has this program run before?", a: STATUS_LINE },
  {
    q: "When does the first group start?",
    a: `Within ${FIRST_GROUP_WEEKS} weeks of the printers arriving.`,
  },
  {
    q: "What if it doesn't start?",
    a: "We send the printers back, at our cost.",
  },
  {
    q: "Who looks after the printers?",
    a: "Our instructors set them up, maintain them and run every print. Parents learn to run them with an instructor beside them.",
  },
  {
    q: "How do you keep kids safe?",
    a: "Enclosed printers and PLA filament only. An adult at every printer. Everyone who works with kids completes a Live Scan background check and mandated-reporter training first.",
  },
  {
    q: "Whose accounts are used in your apps?",
    a: "A parent's, never a child's. Photos and clips are shared only with a family's OK, and show hands, not faces.",
  },
  { q: "Who else did you ask?", a: CATEGORY_LINE },
];

/** Forever Forward in five facts (all on the public site). */
export const WHO_WE_ARE: string[] = [
  "A 501(c)(3) nonprofit in South Los Angeles, founded in 2023.",
  "We teach technology to fathers, teens and kids, and train adults for IT careers.",
  "Our programs are free for the people in them. Sponsors are the reason.",
  "Two courses taught as classes, with Proving Ground job simulators, one of them for teens 13 to 18.",
  "We build with local organizations, from arts academies to education nonprofits.",
];

/** TJ's note, drafted for his approval. A page can replace it. */
export const NOTE_FROM_TJ =
  "I started Forever Forward to put tomorrow's technology in our community's hands. A printed hero is the first thing a lot of these kids will ever make with a machine. I'd like that machine to be yours, and I'd like to build this with you for years, not for one season.";
