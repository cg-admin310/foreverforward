// Public figures about IT jobs and credentials, for The Father Forward Project
// and the public syllabus. Every number here comes from a government or
// CompTIA page, carries its source and the date it was checked, and is shown
// to learners as a range or a median, never as a promise of pay.
//
// Before a cohort starts or a grant goes out, re-check each `source` page and
// update `checked`: BLS publishes new wage figures every spring. The content
// check script fails if a figure has no source or a `checked` date older than
// 18 months.

export interface CareerFigure {
  /** What the number is, in plain words. */
  label: string;
  value: string;
  /** Who published it and which release. */
  publisher: string;
  source: string;
  /** YYYY-MM-DD the source page was read. */
  checked: string;
}

export interface CareerRole {
  key: "help-desk" | "network-support" | "systems-admin";
  /** The rung on the course's career ladder. */
  rung: string;
  /** The federal occupation this maps to (Standard Occupational Classification). */
  soc: string;
  socTitle: string;
  pay: CareerFigure;
  outlook?: CareerFigure;
  /** What the job usually asks for to get in the door, from the same source. */
  entry: string;
}

const OOH_SUPPORT = "https://www.bls.gov/ooh/computer-and-information-technology/computer-support-specialists.htm";
const OOH_ADMIN = "https://www.bls.gov/ooh/computer-and-information-technology/network-and-computer-systems-administrators.htm";
const CHECKED = "2026-11-30";

export const CAREER_ROLES: CareerRole[] = [
  {
    key: "help-desk",
    rung: "Help desk",
    soc: "15-1232",
    socTitle: "Computer User Support Specialists",
    pay: {
      label: "Median yearly pay, United States",
      value: "$61,860",
      publisher: "US Bureau of Labor Statistics, Occupational Outlook Handbook (May 2025 wages)",
      source: OOH_SUPPORT,
      checked: CHECKED,
    },
    outlook: {
      label: "Projected change in the number of computer support jobs, 2025 to 2035",
      value: "down 3%",
      publisher: "US Bureau of Labor Statistics, Occupational Outlook Handbook",
      source: OOH_SUPPORT,
      checked: CHECKED,
    },
    entry: "Many employers ask for some college or a certification rather than a four-year degree; requirements vary by employer.",
  },
  {
    key: "network-support",
    rung: "Network technician",
    soc: "15-1231",
    socTitle: "Computer Network Support Specialists",
    pay: {
      label: "Median yearly pay, United States",
      value: "$76,220",
      publisher: "US Bureau of Labor Statistics, Occupational Outlook Handbook (May 2025 wages)",
      source: OOH_SUPPORT,
      checked: CHECKED,
    },
    entry: "Usually experience in support work plus networking knowledge; many employers ask for an associate degree or certifications.",
  },
  {
    key: "systems-admin",
    rung: "Systems and network administrator",
    soc: "15-1244",
    socTitle: "Network and Computer Systems Administrators",
    pay: {
      label: "Median yearly pay, United States",
      value: "$99,130",
      publisher: "US Bureau of Labor Statistics, Occupational Outlook Handbook (May 2025 wages)",
      source: OOH_ADMIN,
      checked: CHECKED,
    },
    outlook: {
      label: "Projected change in the number of these jobs, 2025 to 2035",
      value: "down 4%",
      publisher: "US Bureau of Labor Statistics, Occupational Outlook Handbook",
      source: OOH_ADMIN,
      checked: CHECKED,
    },
    entry: "The usual entry route listed is a bachelor's degree, though many people reach it by moving up from support roles with experience and certifications.",
  },
];

/** Pay in the Los Angeles area, for the help-desk rung. */
export const LA_HELP_DESK: CareerFigure = {
  label: "Average yearly pay, computer user support specialists, Los Angeles-Long Beach-Anaheim",
  value: "$73,780",
  publisher: "US Bureau of Labor Statistics, Occupational Employment and Wage Statistics (May 2023)",
  source: "https://www.bls.gov/oes/2023/may/oes_31080.htm",
  checked: CHECKED,
};

/** What a learner should know about the certification, from CompTIA. */
export const TECH_PLUS = {
  name: "CompTIA Tech+",
  exam: "FC0-U71",
  format: "Up to 70 questions, 60 minutes, passing score 650 on a scale of 100 to 900",
  domains: [
    "IT concepts and terminology",
    "Infrastructure",
    "Applications and software",
    "Software development concepts",
    "Data and database fundamentals",
    "Security",
  ],
  cost: "Check CompTIA's store for the current voucher price. Students can often get a discount with verification, and many training programs cover the voucher.",
  next: "Most help-desk job posts ask for CompTIA A+, and network roles often ask for Network+. CompTIA Tech+ is a first step that shows you know the basics.",
  source: "https://www.comptia.org/en-us/certifications/tech/",
  checked: CHECKED,
};

export const ALL_FIGURES: CareerFigure[] = [
  ...CAREER_ROLES.flatMap((r) => (r.outlook ? [r.pay, r.outlook] : [r.pay])),
  LA_HELP_DESK,
];
