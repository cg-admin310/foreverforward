// Words for a personal sponsorship packet page (/packet/<key>), tuned by who
// asked (SPONSOR_ROLES in lib/data/sponsorship.ts). No amounts here: those are
// private (sponsor_settings). Plain sentences, future tense where nothing has
// run yet, and nothing a program doesn't do.

import type { AmountUnit, PacketAmount } from "./types";

export interface RoleCopy {
  headline: (firstName: string, org?: string) => string;
  sub: string;
  /** Picked when they chose nothing on the form. */
  defaults: string[];
  /** The "For you, specifically" block. */
  block: { title: string; items: { title: string; body: string; href?: string; link?: string }[] };
}

const LIVE_SCAN = "Everyone who works with young people completes a Live Scan background check and mandated-reporter training before their first session.";
const TAX_OWN = "Paying for your own child's or family member's seat is generally not a tax-deductible gift. Sponsoring someone else's seat or a class is. Ask your tax adviser.";

export const ROLE_COPY: Record<string, RoleCopy> = {
  parent: {
    headline: (first) => `${first}, put your child, or another child, in the room.`,
    sub: "Our classes are free for the people in them, and sponsors are the reason. A seat covers the class, the instructor and the visit to a real data center.",
    defaults: ["teen-seat"],
    block: {
      title: "For a parent",
      items: [
        { title: "Your child's seat, or a neighbor's", body: "Sponsor your own child's seat, or a seat for a kid down the street whose family can't. We place it where you ask." },
        { title: "The tax question, plainly", body: TAX_OWN },
        { title: "Who works with the kids", body: LIVE_SCAN },
        { title: "A real class, with job simulators", body: "Tech Ready Youth is taught as a class by a trained instructor, with Proving Ground job simulators built in. Classes Forever Forward leads add a visit to a real data center.", href: "/network/courses/tech-ready-youth", link: "See the course" },
      ],
    },
  },
  individual: {
    headline: () => "One gift, one person, a whole class learning technology.",
    sub: "Our classes are free for the people in them, and sponsors are the reason. Pick a seat, a class or a night, and see what it adds up to.",
    defaults: ["father-seat"],
    block: {
      title: "For someone who wants to give",
      items: [
        { title: "In honor of someone", body: "Give a seat in someone's name. We'll tell the learner who made it possible, if you'd like." },
        { title: "Monthly, if that suits you", body: "Any amount, every month, through our donate page. It adds up to seats over a year.", href: "/get-involved/donate", link: "Give monthly" },
        { title: "If your employer matches gifts", body: "Tell us what their form needs and we'll send it, so your gift goes twice as far." },
      ],
    },
  },
  company: {
    headline: () => "Your name where LA learns technology.",
    sub: "Fund a class under your name, put your brand in our course labs, and bring your team in to help. Every option below can carry your name, or none at all.",
    defaults: ["name-a-cohort", "present-chapter"],
    block: {
      title: "For a company",
      items: [
        { title: "Name a cohort", body: "A whole class under your company's name, a visit to a session, and the outcomes report when it ends." },
        { title: "Your team, in the room", body: "Host a data center or workplace visit, or send volunteers to mentor. " + LIVE_SCAN },
        { title: "Employee matching", body: "If your company matches employee gifts, we'll register wherever you need us to." },
        { title: "A year with us", body: "Cohorts across the year, a chapter in each course in your brand, and a report every quarter." },
      ],
    },
  },
  foundation: {
    headline: () => "A fundable class, ready for your next cycle.",
    sub: "Each class has a public syllabus, set measures and a report at the end. A class can sit inside a grant as a line item with its own outcomes.",
    defaults: ["youth-cohort", "father-cohort"],
    block: {
      title: "For a foundation or grant writer",
      items: [
        { title: "The grant packet", body: "Logic models for each course, the evaluation plan, the measures, a sample outcomes report, and partner and data-sharing templates. Ask and we will send it." },
        { title: "A class as a line item", body: "Each class reports enrollment, hours attended, skill gain from the first check to the last, completion, certificates, and next steps at 30 and 90 days." },
        { title: "Who we are, for your file", body: "The For funders page has our summary, measures and who's accountable, with a one-page PDF.", href: "/for-funders", link: "For funders" },
      ],
    },
  },
  agency: {
    headline: () => "Instructor-led classes your residents or students can join.",
    sub: "We can lead a class for your people, or your staff can run it with our facilitator course. Both come with reports by class and date.",
    defaults: ["father-cohort", "youth-cohort"],
    block: {
      title: "For a public agency or school district",
      items: [
        { title: "Two ways to run it", body: "A Forever Forward instructor leads it at your site, with the data center visit. Or your staff run it themselves after a short facilitator course, at lower cost. Both are quoted for your group." },
        { title: "Reports you can use", body: "Outcomes by class and date range, as a spreadsheet or a one-page PDF. Groups of fewer than five are hidden, and we never collect demographics from anyone under 18." },
        { title: "Youth safety", body: LIVE_SCAN },
      ],
    },
  },
  community: {
    headline: () => "Bring a class to your people.",
    sub: "A Future Tech Session, a family movie night, or a whole class for your members. Tell us what fits your community and we'll shape it.",
    defaults: ["future-tech-session", "movie-night"],
    block: {
      title: "For a church or community group",
      items: [
        { title: "A Future Tech Session at your place", body: "90 minutes, hands on: robots, AI, 3D printing or space tech. We bring every piece of equipment." },
        { title: "A family night", body: "Movies on the Menu: dinner, a movie and time together, free for families." },
        { title: "A class for your members", body: "We lead it at your site, or your staff run it with our facilitator course. A class can carry your community's name." },
      ],
    },
  },
  other: {
    headline: () => "Here's how you can put someone in the room.",
    sub: "Every way to sponsor, in one place. Pick what fits, and see what it adds up to.",
    defaults: [],
    block: {
      title: "Everything, in one place",
      items: [
        { title: "Start small", body: "One seat puts one person in a class with an instructor and the data center visit." },
        { title: "Or go big", body: "A class, a night, or a year of work, with your name on it if you'd like." },
      ],
    },
  },
};

export const roleCopy = (role: string): RoleCopy => ROLE_COPY[role] ?? ROLE_COPY.other;

/** Options counted in people (a stepper); the rest are one each (a checkbox). */
export const STEPPED: Record<string, { noun: [string, string]; max: number }> = {
  "father-seat": { noun: ["father", "fathers"], max: 12 },
  "teen-seat": { noun: ["teen", "teens"], max: 15 },
  "it-seat": { noun: ["adult", "adults"], max: 12 },
  laptop: { noun: ["laptop", "laptops"], max: 20 },
  stories: { noun: ["child", "children"], max: 30 },
};

/** What each pick adds up to, in a phrase ("3 teens through Tech Ready Youth"). */
export function addsUpTo(id: string, qty: number): string | null {
  const n = (one: string, many: string) => `${qty} ${qty === 1 ? one : many}`;
  switch (id) {
    case "father-seat":
      return `${n("father", "fathers")} through The Father Forward Project, with an instructor and the data center visit`;
    case "teen-seat":
      return `${n("teen", "teens")} through Tech Ready Youth, with an instructor and the data center visit`;
    case "it-seat":
      return `${n("adult", "adults")} through the 12-week IT and Cybersecurity Foundations program`;
    case "laptop":
      return `${n("laptop", "laptops")} that learners keep, so the practice keeps going at home`;
    case "stories":
      return `${n("child", "children")} inventing a hero, writing its story and taking home the 3D-printed figure`;
    case "father-cohort":
      return "a class of about 12 fathers, start to finish, with the report at the end";
    case "youth-cohort":
      return "a class of about 15 teens, start to finish, with the report at the end";
    case "data-center-day":
      return "a class's day inside a working data center";
    case "future-tech-session":
      return "a hands-on Future Tech Session in the neighborhood";
    case "movie-night":
      return "a free family night of dinner and a movie";
    case "outing":
      return "a day out for the adults in our programs";
    case "present-chapter":
      return "a chapter of a course in your brand, for a year";
    case "name-a-cohort":
      return "a whole class under your name";
    case "year-partner":
      return "a year of classes, sessions and nights, with a report every quarter";
    case "host-visit":
      return "a class visiting your site, with your team as guides";
    case "team-volunteers":
      return "your team mentoring at sessions";
    case "grant":
      return "a grant shaped around a program or the work as a whole";
    default:
      return null;
  }
}

/** The gift for a pick, in dollars; null when it's a conversation. */
export function giftFor(a: PacketAmount | undefined, qty: number): number | null {
  if (!a || a.amount == null) return null;
  if (a.group && qty >= a.group.size) {
    const groups = Math.floor(qty / a.group.size);
    return groups * a.group.amount + (qty - groups * a.group.size) * a.amount;
  }
  return a.amount * qty;
}

const UNIT: Record<AmountUnit, string> = { each: "each", child: "a child", year: "a year", group: "" };

/** "$N each", "$N a year", "$N a child · $N for a group of 10". */
export function amountLabel(a: PacketAmount | undefined): string | null {
  if (!a) return null;
  if (a.amount == null) return "Let's talk";
  const money = (v: number) => `$${v.toLocaleString("en-US")}`;
  const unit = a.unit ? UNIT[a.unit] : "";
  let s = `${money(a.amount)}${a.note === "and up" ? " and up" : ""}${unit ? ` ${unit}` : ""}`;
  if (a.group) s += ` · ${money(a.group.amount)} for ${a.group.label}`;
  return s;
}

/** Where a pick can be given online right now (the donate page's ?fund= presets). */
export function fundFor(ids: string[]): string | null {
  const map: Record<string, string> = {
    "father-seat": "father-forward",
    "father-cohort": "father-forward",
    "it-seat": "father-forward",
    "teen-seat": "tech-ready-youth",
    "youth-cohort": "tech-ready-youth",
    stories: "stories-from-my-future",
    "movie-night": "making-moments",
    outing: "making-moments",
  };
  for (const id of ids) if (map[id]) return map[id];
  return null;
}

/** Where a class's money goes, in plain parts (from the sponsorship packet). */
export const WHERE_IT_GOES: { title: string; body: string }[] = [
  { title: "An instructor", body: "About three hours for each session, with the preparation." },
  { title: "Food", body: "A meal or snacks at every session. People learn better fed." },
  { title: "Materials", body: "Printed worksheets and everything the hands-on labs need." },
  { title: "The data center visit", body: "Getting the class there and back, and the tour." },
  { title: "Certificates", body: "For everyone who finishes, verifiable online." },
  { title: "Coordination and the report", body: "About a fifth: scheduling, follow-ups at 30 and 90 days, and the outcomes report you receive." },
];

export const PACKET_STATUS = "We haven't run a funded class yet. Your gift can open the first one.";

/** The questions a giver asks before saying yes, on a packet and on the giving list. */
export function answers(ein: string): { q: string; a: string }[] {
  return [
    { q: "Is my gift tax-deductible?", a: `Forever Forward Foundation is a 501(c)(3) nonprofit, EIN ${ein}. Every gift gets a receipt, deductible to the extent the law allows. Paying for your own child's or family member's seat is generally not a deductible gift; ask your tax adviser.` },
    { q: "Do I have to give one of these amounts?", a: "No. They're suggested gifts, so you can see what things cost. Any amount helps, and you can give online right now." },
    { q: "Has a funded class run yet?", a: PACKET_STATUS },
    { q: "Who works with young people?", a: "Our staff and trained mentors, always supervised. Everyone who works with anyone under 18 completes a Live Scan background check and mandated-reporter training first." },
    { q: "What do you share about the learners?", a: "Only numbers, with no names. Journals in the course are private, and nothing that identifies a learner is shared without their OK, or a parent's for teens." },
    { q: "What if a class doesn't fill?", a: "We hold your gift for the next class of the same kind, or put it where you choose. You'll hear from us either way." },
  ];
}
