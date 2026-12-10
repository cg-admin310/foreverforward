// Content for the "For funders" page. Every figure carries its source, year
// and link; a figure without all three doesn't go on the site. Outcome
// measures match docs/grants/evaluation-plan.md and the Learning Network's
// outcome reports.

export interface SourcedFigure {
  value: string;
  label: string;
  /** What it's compared with, when there's a useful comparison. */
  compare?: string;
  /** Optional side-by-side bars; `ours` marks the community the figure is about. */
  bars?: { label: string; value: number; display: string; ours?: boolean }[];
  /** Shown on the one-page PDF (two per part fit). */
  pdf?: boolean;
  source: string;
  year: string;
  url: string;
}

export interface StoryPart {
  id: string;
  title: string;
  /** The one sentence the figures prove. */
  point: string;
  figures: SourcedFigure[];
}

/**
 * Why technology, and why here: public figures that tell one story. People in
 * South LA already reach for new technology; learning it opens work and pay;
 * and their experience makes technology better. Each figure was read on its
 * source page on December 3, 2026. ACS figures are 5-year estimates; national
 * figures say so in their label.
 */
export const STORY: StoryPart[] = [
  {
    id: "ready",
    title: "People here are already reaching for it",
    point:
      "Black and Latino adults use AI as often as Americans overall. What holds people back is income, access and someone to learn with, and those are gaps a program can close.",
    figures: [
      {
        value: "49%",
        pdf: true,
        label: "of Black adults and of Hispanic adults in the U.S. use AI chatbots like ChatGPT, Gemini or Copilot",
        bars: [
          { label: "Black adults", value: 49, display: "49%", ours: true },
          { label: "Hispanic adults", value: 49, display: "49%", ours: true },
          { label: "White adults", value: 46, display: "46%" },
        ],
        source: "Pew Research Center, Americans and AI 2026",
        year: "survey of February 2026",
        url: "https://www.pewresearch.org/internet/2026/06/17/racial-and-ethnic-differences-in-how-adults-use-and-view-ai/",
      },
      {
        value: "41%",
        pdf: true,
        label: "of lower-income adults in the U.S. use AI chatbots",
        bars: [
          { label: "Lower income", value: 41, display: "41%", ours: true },
          { label: "Upper income", value: 66, display: "66%" },
        ],
        source: "Pew Research Center, Americans and AI 2026, detailed tables",
        year: "survey of February 2026",
        url: "https://www.pewresearch.org/wp-content/uploads/sites/20/2026/06/PI_2026.06.17_Americans-and-AI_REPORT.pdf",
      },
      {
        value: "42%",
        label: "of low-income Californians are high-skill digital users",
        compare: "About 56% of all Californians surveyed",
        source: "California Department of Technology, 2023 Statewide Digital Equity Survey",
        year: "2023",
        url: "https://broadbandforall.cdt.ca.gov/wp-content/uploads/sites/19/2023/12/2023-Statewide-Digital-Equity-Survey-Final-Remediated-Report.pdf",
      },
      {
        value: "13.7%",
        label: "of households in Compton have no internet subscription",
        compare: "6.9% across LA County",
        source: "U.S. Census Bureau, American Community Survey 5-year estimates, table S2801",
        year: "2020–2024",
        url: "https://data.census.gov/table/ACSST5Y2024.S2801?g=160XX00US0615044",
      },
    ],
  },
  {
    id: "opens",
    title: "What learning it opens up",
    point:
      "Digital skill is now the floor for most work, and it pays. In Los Angeles, the entry-level IT job our training points toward pays well above the area's typical wage, and small businesses that use AI say it helps.",
    figures: [
      {
        value: "92%",
        label: "of U.S. jobs analyzed require digital skills",
        source: "National Skills Coalition, Closing the Digital Skill Divide",
        year: "2023",
        url: "https://nationalskillscoalition.org/news/press-releases/new-report-92-of-jobs-require-digital-skills-one-third-of-workers-have-low-or-no-digital-skills-due-to-historic-underinvestment-structural-inequities/",
      },
      {
        value: "23%",
        pdf: true,
        label: "more pay, on average, in a job that needs even one digital skill",
        compare: "Compared with a job that needs none",
        source: "National Skills Coalition, Closing the Digital Skill Divide",
        year: "2023",
        url: "https://nationalskillscoalition.org/news/press-releases/new-report-92-of-jobs-require-digital-skills-one-third-of-workers-have-low-or-no-digital-skills-due-to-historic-underinvestment-structural-inequities/",
      },
      {
        value: "$75,070",
        pdf: true,
        label: "median yearly pay for computer user support specialists in the Los Angeles area, with 20,660 jobs",
        bars: [
          { label: "IT support", value: 75070, display: "$75,070", ours: true },
          { label: "All jobs", value: 55850, display: "$55,850" },
        ],
        source: "U.S. Bureau of Labor Statistics, Occupational Employment and Wage Statistics, Los Angeles-Long Beach-Anaheim",
        year: "May 2025",
        url: "https://data.bls.gov/oes/#/area/0031080/2025",
      },
      {
        value: "46%",
        label: "of U.S. small businesses with employees use AI, and 71% of those say it raised their productivity",
        source: "Federal Reserve Banks, Small Business Credit Survey, 2026 Report on Employer Firms",
        year: "2026",
        url: "https://www.fedsmallbusiness.org/reports/survey/2026/2026-report-on-employer-firms",
      },
    ],
  },
  {
    id: "brings",
    title: "What our neighborhoods bring back",
    point:
      "Technology works better when the people it serves help build it. Every learner from here who goes into tech brings experience the field is missing.",
    figures: [
      {
        value: "9.5%",
        pdf: true,
        label: "of U.S. computer and math workers are Black, and 8.7% are Hispanic",
        bars: [
          { label: "Black, in tech", value: 9.5, display: "9.5%", ours: true },
          { label: "Black, all jobs", value: 12.7, display: "12.7%" },
          { label: "Hispanic, in tech", value: 8.7, display: "8.7%", ours: true },
          { label: "Hispanic, all jobs", value: 20, display: "20.0%" },
        ],
        source: "U.S. Bureau of Labor Statistics, Current Population Survey, table 11",
        year: "2025",
        url: "https://www.bls.gov/cps/cpsaat11.htm",
      },
      {
        value: "19%",
        pdf: true,
        label: "of U.S. adults say the people designing AI take Black adults' experiences into account at least somewhat well; 17% say so for Hispanic adults",
        compare: "Four in ten say so for White adults",
        source: "Pew Research Center, What the data says about Americans' views of AI",
        year: "2024 survey, published 2026",
        url: "https://www.pewresearch.org/short-reads/2026/03/12/key-findings-about-how-americans-view-artificial-intelligence/",
      },
    ],
  },
];

/** The sentence a funder should leave with, after the figures. */
export const STORY_TAKEAWAY =
  "So support here works three ways at once: it closes a gap of access, not interest; it opens work that pays above the local median; and it puts South LA's experience into the technology everyone uses.";

export const WHO_WE_SERVE = [
  { group: "Adults changing careers", detail: "Mothers, fathers and anyone ready for an IT career, many without a four-year degree." },
  { group: "Fathers", detail: "The Father Forward Project, a course built for working dads and taught as a class." },
  { group: "Teens 13 to 18", detail: "Tech Ready Youth, a course with hands-on job simulators, with a parent or guardian's consent." },
  { group: "Kids 6 to 12", detail: "Stories from My Future: kids write a story with an AI partner and 3D-print their hero, with a mentor." },
  { group: "Families and neighbors", detail: "Future Tech Sessions for every age, and free community events." },
  { group: "Organizations and small businesses", detail: "Hands-on AI and tech help, and courses they can run with their own members, free for every learner." },
] as const;

/** How change happens, in four steps (from the logic model). */
export const CHANGE = [
  {
    step: "Bring it to the neighborhood",
    detail: "Hands-on sessions, events and partner organizations put real technology in people's hands, in the places they already gather.",
  },
  {
    step: "Teach it in plain language",
    detail: "Free courses with 3D labs, weekly missions at home and a trained facilitator in the room, at a pace that fits work and family.",
  },
  {
    step: "Train toward a career",
    detail: "Adults build skills aligned with the objectives validated by CompTIA Tech+ and meet people who hire for IT work. Teens see a next step: a lab, a class, a club.",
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
