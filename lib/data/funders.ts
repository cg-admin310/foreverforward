// Content for the "For funders" page. Every figure carries its source, year
// and link; a figure without all three doesn't go on the site. Outcome
// measures match docs/grants/evaluation-plan.md and the Learning Network's
// outcome reports.

export interface SourcedFigure {
  value: string;
  label: string;
  /** What it's compared with, when there's a useful comparison. */
  compare?: string;
  source: string;
  year: string;
  url: string;
}

/** The need, in South LA. Filled only with verified public figures. */
// ACS figures are 5-year estimates (2020-2024) with margins of error of a
// point or two; ZIP figures are ZIP Code Tabulation Areas. Checked against
// data.census.gov and the BLS data API on December 1, 2026.
export const NEED: SourcedFigure[] = [
  {
    value: "13.7%",
    label: "of households in Compton have no internet subscription",
    compare: "6.9% across LA County",
    source: "U.S. Census Bureau, American Community Survey 5-year estimates, table S2801",
    year: "2020–2024",
    url: "https://data.census.gov/table/ACSST5Y2024.S2801?g=160XX00US0615044",
  },
  {
    value: "26.1%",
    label: "of people in South LA's 90044 ZIP code area live below the poverty line",
    compare: "13.7% across LA County",
    source: "U.S. Census Bureau, American Community Survey 5-year estimates, table S1701",
    year: "2020–2024",
    url: "https://data.census.gov/table/ACSST5Y2024.S1701?g=860XX00US90044",
  },
  {
    value: "$53,302",
    label: "median household income in the 90044 ZIP code area",
    compare: "$90,112 across LA County",
    source: "U.S. Census Bureau, American Community Survey 5-year estimates, table S1901",
    year: "2020–2024",
    url: "https://data.census.gov/table/ACSST5Y2024.S1901?g=860XX00US90044",
  },
  {
    value: "20,660",
    label: "computer user support jobs in the Los Angeles metro area, at a median wage of $75,070 a year",
    compare: "the entry-level IT role our training points toward",
    source: "U.S. Bureau of Labor Statistics, Occupational Employment and Wage Statistics",
    year: "May 2025",
    url: "https://www.bls.gov/oes/current/oes_31080.htm",
  },
];

export const WHO_WE_SERVE = [
  { group: "Adults changing careers", detail: "Mothers, fathers and anyone ready for an IT career, many without a four-year degree." },
  { group: "Fathers", detail: "The Father Forward track and a free online course built for working dads." },
  { group: "Teens 13 to 18", detail: "A free online course with hands-on 3D labs, with a parent or guardian's consent." },
  { group: "Kids 6 to 12", detail: "Stories from My Future: kids write a story with an AI partner and 3D-print their hero, with a mentor." },
  { group: "Families and neighbors", detail: "Future Tech Sessions for every age, and free community events." },
  { group: "Organizations and small businesses", detail: "Hands-on AI and tech help, and courses they can run with their own members, free for every learner." },
] as const;

/** How change happens, in four steps (from the logic model). */
export const CHANGE = [
  {
    step: "Bring it to the neighborhood",
    detail: "Hands-on sessions, events and partner organizations put real technology in front of people who rarely get to touch it.",
  },
  {
    step: "Teach it in plain language",
    detail: "Free courses with 3D labs, weekly missions at home and a trained facilitator in the room, at a pace that fits work and family.",
  },
  {
    step: "Train toward a career",
    detail: "Adults prepare for the CompTIA Tech+ exam and meet people who hire for IT work. Teens see a next step: a lab, a class, a club.",
  },
  {
    step: "Help organizations run on it",
    detail: "Local nonprofits and businesses get one real task solved with them, so the people they serve are reached better too.",
  },
] as const;

/**
 * What we measure. Every row names the report that produces it, when it's
 * collected and who collects it (docs/grants/evaluation-plan.md).
 */
export const MEASURES = [
  { outcome: "Enrollment", measure: "Learners enrolled, by class and date range", source: "Outcomes report (CSV or PDF)", when: "Monthly", who: "The organization" },
  { outcome: "People served", measure: "Each person counted once; for youth, age bands", source: "Outcomes report", when: "Monthly", who: "The organization" },
  { outcome: "Instruction", measure: "Sessions held and hours attended per learner", source: "Attendance log", when: "Each session", who: "The facilitator" },
  { outcome: "Skill gain", measure: "Post-test minus pre-test score, per learner and per objective (different questions, same objectives)", source: "Outcomes report", when: "Pre-test in the first session; post-test at the last", who: "Scored automatically" },
  { outcome: "Mastery", measure: "Final exam passed at 70% or higher", source: "Outcomes report", when: "At the last session", who: "Scored automatically" },
  { outcome: "Completion", measure: "Every chapter, lesson and test finished", source: "Outcomes report", when: "Monthly", who: "Recorded automatically" },
  { outcome: "Credential", measure: "Certificate issued (anyone can verify it online); industry credential earned", source: "Certificates; 30 and 90 day follow-up", when: "Course end; 30 and 90 days after", who: "Certificates automatically; follow-ups by the organization" },
  { outcome: "Next step", measure: "Further training, school, or employment in IT", source: "30 and 90 day follow-up", when: "30 and 90 days after the course", who: "The organization" },
  { outcome: "Satisfaction", measure: "End-of-course survey (ratings only for under-18s)", source: "Outcomes report", when: "At the last session", who: "The learner, if they choose to answer" },
] as const;

/** Shown with the measures table and on the one-page PDF. */
export const MEASURES_NOTE = "Skill gain counts only learners who took both checks, the pre-test and the post-test.";

export const CURRICULUM = [
  {
    name: "The Father Forward Project",
    href: "/network/courses/father-forward-project",
    detail: "Six chapters for working fathers: computers, home networks, online safety, AI, and a career, family and money plan.",
  },
  {
    name: "Tech Ready Youth",
    href: "/network/courses/tech-ready-youth",
    detail: "Seven chapters for ages 13 to 18, built like a game, with hands-on 3D labs in every chapter.",
  },
] as const;
