// What a donor, grant writer, family or company can sponsor. Public copy only:
// no prices on the site. Amounts, what each one covers and what a sponsor gets
// back live in the sponsorship packet, which people request on
// /get-involved/sponsor and Forever Forward sends privately.
// Facts follow lib/data/programs.ts; don't promise anything a program doesn't do.

export type SponsorGroup = "person" | "group" | "year";

export interface SponsorOption {
  id: string;
  group: SponsorGroup;
  name: string;
  /** One or two plain sentences: what the sponsorship makes happen. */
  blurb: string;
}

export const SPONSOR_GROUPS: { id: SponsorGroup; title: string; intro: string }[] = [
  {
    id: "person",
    title: "For one person",
    intro: "Put a father, a teen or an adult learner in the room, or send them home with what they need.",
  },
  {
    id: "group",
    title: "For a class or a night",
    intro: "Fund a whole cohort, a session in the neighborhood, or a night out for families.",
  },
  {
    id: "year",
    title: "For the year",
    intro: "Stand behind the work all year, with your name on it if you'd like.",
  },
];

export const SPONSOR_OPTIONS: SponsorOption[] = [
  {
    id: "father-seat",
    group: "person",
    name: "A father's seat",
    blurb: "One father through The Father Forward Project with a Forever Forward instructor and a class, including the visit to a real data center.",
  },
  {
    id: "teen-seat",
    group: "person",
    name: "A teen's seat",
    blurb: "One teen, 13 to 18, through Tech Ready Youth with an instructor and a class, including the data center visit.",
  },
  {
    id: "it-seat",
    group: "person",
    name: "An IT training seat",
    blurb: "One adult through the 12-week IT and Cybersecurity Foundations program, evenings and Saturdays, aligned with the objectives validated by CompTIA Tech+.",
  },
  {
    id: "laptop",
    group: "person",
    name: "A laptop for a learner",
    blurb: "A learner leaves with a laptop of their own, so the practice keeps going at home.",
  },
  {
    id: "father-cohort",
    group: "group",
    name: "A class of The Father Forward Project",
    blurb: "About 12 fathers through the 6-session course with an instructor, a data center visit, and a report on attendance, skill gain and who finished.",
  },
  {
    id: "youth-cohort",
    group: "group",
    name: "A class of Tech Ready Youth",
    blurb: "About 15 teens, 13 to 18, through the 7-session course with an instructor, a data center visit, and the same report on what they learned.",
  },
  {
    id: "press-start-class",
    group: "group",
    name: "A class of Press Start",
    blurb: "Teens 13 to 18 build gaming PCs from parts sponsors fund, cable a network, set up a stream, then run Game Day, an esports tournament for their community.",
  },
  {
    id: "data-center-day",
    group: "group",
    name: "A data center visit",
    blurb: "A cohort's day inside a working data center: getting there and the tour.",
  },
  {
    id: "future-tech-session",
    group: "group",
    name: "A Future Tech Session",
    blurb: "A 90-minute hands-on session at a community site, with robots, AI, 3D printing or space tech. We bring every piece of equipment.",
  },
  {
    id: "movie-night",
    group: "group",
    name: "A Movies on the Menu night",
    blurb: "A free family night: dinner, a movie and time together for the families in our programs.",
  },
  {
    id: "outing",
    group: "group",
    name: "An outing",
    blurb: "A day out for the adults in our programs, on us.",
  },
  {
    id: "stories",
    group: "group",
    name: "Stories from My Future",
    blurb: "Kids 6 to 12 invent a hero, write the story with an AI partner, and take home a 3D-printed figure of their hero.",
  },
  {
    id: "host-visit",
    group: "group",
    name: "Host a data center or workplace visit",
    blurb: "Open your site so a class sees the work up close, with your team as guides.",
  },
  {
    id: "team-volunteers",
    group: "group",
    name: "Send a team of volunteers",
    blurb: "Your people mentor at sessions or help run a night. Anyone working with young people completes a Live Scan background check and mandated-reporter training first.",
  },
  {
    id: "present-chapter",
    group: "year",
    name: "Present a chapter",
    blurb: "For a year, one chapter of a course carries your brand: your logo, colors and business in its 3D labs, and a page in the course with your message and a short video.",
  },
  {
    id: "name-a-cohort",
    group: "year",
    name: "Name a cohort",
    blurb: "Fund a cohort under your name or your company's, visit a session, and get the outcomes report when it ends.",
  },
  {
    id: "year-partner",
    group: "year",
    name: "A year with us",
    blurb: "Cohorts for fathers and teens across the year, sessions in the neighborhood, a chapter in each course in your brand, and a report every quarter.",
  },
  {
    id: "grant",
    group: "year",
    name: "A grant for a program or general support",
    blurb: "Fund a program, an evaluation, or the work as a whole. We send the grant packet: logic models, the evaluation plan, measures and templates.",
  },
];

export const SPONSOR_ROLES: { id: string; label: string }[] = [
  { id: "individual", label: "Someone who wants to give" },
  { id: "parent", label: "A parent or family member" },
  { id: "foundation", label: "A foundation or grant writer" },
  { id: "agency", label: "A public agency or school district" },
  { id: "company", label: "A company or employer" },
  { id: "community", label: "A church or community group" },
  { id: "other", label: "Something else" },
];

export const SPONSOR_TIMEFRAMES: { id: string; label: string }[] = [
  { id: "month", label: "In the next month" },
  { id: "quarter", label: "In the next three months" },
  { id: "year", label: "Later this year" },
  { id: "exploring", label: "Just exploring" },
];

/** What a link can preselect: `?interest=<option id>` or `?program=<program slug>`. */
export const PROGRAM_TO_OPTION: Record<string, string> = {
  "father-forward": "father-cohort",
  "it-foundations": "it-seat",
  "tech-ready-youth": "youth-cohort",
  "future-tech": "future-tech-session",
  "future-tech-sessions": "future-tech-session",
  "stories-from-my-future": "stories",
  "press-start": "press-start-class",
};
