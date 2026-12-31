// The Learning Network, in one place: what it is, the courses, Proving Ground
// (the job simulators inside the courses), the trade courses in the works, and
// the two ways a class gets led. The main site (Programs, the menu) and the
// network's own pages read from here so the story stays the same everywhere.
//
// The split the site follows:
// - Programs are the in-person, get-together side: events, outings, workshops,
//   field trips and family tools.
// - The Learning Network is where every course lives. Programs are taught as a
//   class, by a trained instructor from a partner organization or by Forever
//   Forward. Short courses in the catalog are self-paced, most with a class
//   version (see CATALOG_COURSES). Partner organizations get their courses from us; their own
//   member sites are not listed as separate course catalogs on public pages.

export const LEARNING_NETWORK = {
  name: "The Forever Forward Learning Network",
  short: "Learning Network",
  href: "/network",
  partnerHref: "/network/join-the-network",
  /** One line for menus and cards. */
  line: "Every Forever Forward course in one place: classes taught in person, with short self-paced courses on the way.",
  /** A sentence or two for bridges on other pages. */
  pitch:
    "The Learning Network is where young adults and adults take our courses. The Father Forward Project is taught as a class by a trained instructor. Courses on money, family, health and work are on the way, some of them self-paced. Teens take their classes in LULA.",
} as const;

/**
 * Proving Ground: the job simulators. Two forms: labs built into every course,
 * and the virtual data center on Meta Quest 3 headsets that an instructor runs
 * in class (formerly "Headset practice"; page at /proving-ground).
 */
export const PROVING_GROUND = {
  name: "Proving Ground",
  href: "/proving-ground",
  tagline: "Practice the job before you get the job.",
  line: "Job simulators for tech and the trades: in every course, and on headsets in class.",
  description:
    "Proving Ground is where a lesson turns into a shift on the job. In every course, members guess what will happen, do the work with their own hands on screen, and see proof it worked. In class, they can put on a Meta Quest 3 headset and do the job in a virtual data center while the instructor runs it. Mistakes are safe here. That's the point.",
  /** Jobs in the headset data center (keep in step with /proving-ground). */
  headsetJobs: ["Power up the rack", "Cable the network", "Helpdesk tickets", "The drive swap", "Server out, fix it, rack it"],
  /** Simulators built into the courses. `isNew`: the Press Start labs. */
  live: [
    { name: "Run a data center for a shift", detail: "Keep every server up through a power cut, and swap a failed drive without going down.", icon: "blocks" },
    { name: "Fix a business's outage", detail: "Trace a dead office network back to the break and bring it online.", icon: "network" },
    { name: "Work the repair bench", detail: "Take a laptop apart, find the bad part and tell hardware trouble from software.", icon: "chip" },
    { name: "Program a robot", detail: "Give a robot its steps, run them, and fix what goes wrong.", icon: "robot" },
    { name: "Run a 3D print", detail: "Send a design to the printer and watch it build, layer by layer.", icon: "printer3d" },
    { name: "Connect customers from space", detail: "Link a farm, a ship and a TV station through the right satellite orbit.", icon: "satellite" },
    {
      name: "Build a gaming PC",
      detail: "Pin the lag, the long loads and the slowdown on the right part, then put the rig back together.",
      icon: "chip",
      isNew: true,
    },
    {
      name: "Run the LAN",
      detail: "Get a late rig into the match, fix two rigs fighting over one address, and keep guests on their own network.",
      icon: "network",
      isNew: true,
    },
    {
      name: "Go live",
      detail: "Keep a tournament stream steady when the crowd fills the Wi-Fi and the venue line starts dropping.",
      icon: "broadcast",
      isNew: true,
    },
  ],
  /** Simulators being built with the trade courses. Never described as live. */
  coming: [
    { name: "Low voltage and network cabling", detail: "Run cable through a ceiling, land it on a patch panel and test every line.", clip: "/videos/proving-ground/low-voltage" },
    { name: "HVAC service call", detail: "Find why a building won't cool, and fix it safely.", clip: "/videos/proving-ground/hvac" },
    { name: "Electrical panel", detail: "Read a panel, trace a circuit and work lockout steps.", clip: "/videos/proving-ground/electrical" },
    { name: "Auto and EV diagnostics", detail: "Read the codes, test the part, make the repair.", clip: "/videos/proving-ground/ev" },
  ],
} as const;

/** The two courses the network offers today. Facts match scripts/network-content. */
export const NETWORK_COURSES = [
  {
    slug: "father-forward-project",
    name: "The Father Forward Project",
    who: "Fathers and other adults",
    line: "The tech running your house and your job, what IT work asks and pays, and a plan for your career, your family and your money.",
    length: "6 class sessions",
    image: "/images/community/home-hero.jpg",
  },
  {
    slug: "tech-ready-youth",
    name: "Tech Ready Youth",
    who: "Teens 13 to 18",
    line: "Take a laptop apart, connect a ship from space, train an AI, program a robot and print in 3D. A level every chapter, and a machine that lights up as you clear each challenge.",
    length: "7 class sessions",
    image: "/images/programs/try-robotics.jpg",
  },
] as const;

/**
 * Trade and career courses in the works. Shown as "coming soon" only: nobody
 * can register until a course has class dates, so never add a sign-up here.
 */
export const COMING_COURSES = [
  {
    name: "On Post: Security Careers",
    detail: "Security officer training: what the job asks, California's guard card, and the steps to every next level of the work.",
  },
  { name: "HVAC & Building Systems", detail: "Heating, cooling and the systems that keep every building running." },
  { name: "Auto & EV Mechanics", detail: "Diagnostics, repair and the electric-vehicle skills shops are hiring for." },
  { name: "Electrical & Skilled Trades", detail: "Apprenticeship-ready basics for the trades that keep a city standing." },
] as const;

/** Who leads a class. Both are quoted privately; learners never pay. */
export const WHO_LEADS = [
  {
    title: "Your instructor, trained by us",
    body: "Someone from your organization takes our short facilitator course, then leads each session from a ready-made plan. The lower-cost way to run it.",
  },
  {
    title: "A Forever Forward instructor",
    body: "One of our instructors teaches the class at your site. More hands-on time, and it includes a visit to a real data center.",
  },
] as const;

/**
 * The wider catalog: the courses being built for the network after Father
 * Forward and Tech Ready Youth. None has class dates yet, so the site shows
 * them as "In the works" and never offers a sign-up. Source of truth: the
 * Learning Network catalog blueprints (00 Catalog overview, "Instructor-led or
 * self-paced"). Keep the two in step.
 *
 * - "led": an instructor-led program, like Father Forward. Partners get their
 *   staff trained to lead it. No self-paced version.
 * - "self": self-paced. A learner does it alone, with no class version.
 *   Partners hand it to their members, and their staff get helper notes for
 *   anyone who gets stuck.
 */
export type CatalogFormat = "led" | "self";
export type CatalogSubject = "money" | "family" | "health" | "work";

export const CATALOG_SUBJECTS: { id: CatalogSubject; label: string }[] = [
  { id: "money", label: "Money" },
  { id: "family", label: "Family and youth" },
  { id: "health", label: "Health" },
  { id: "work", label: "Work and business" },
];

export type CatalogCourse = {
  name: string;
  /** Stable id, used in partner requests. Never change one once it is live. */
  slug: string;
  subject: CatalogSubject;
  /** How it's taught. One or the other, never both. */
  format: CatalogFormat;
  who: string;
  length: string;
  /** What you walk out with. */
  promise: string;
  /** One line on why it's taught this way. */
  why: string;
  /**
   * Forever Forward leads it before partners can (as with Press Start, which
   * is now published on its own, unshared). Left out of the partner catalog and the request form.
   */
  ffOnly?: boolean;
};

export const CATALOG_COURSES: CatalogCourse[] = [
  // Money
  {
    name: "Pull Your Report",
    slug: "pull-your-report",
    subject: "money",
    format: "self",
    who: "Any adult",
    length: "About an hour",
    promise: "Your reports from all three credit bureaus pulled and read line by line, and a dispute sent for anything wrong. In one sitting.",
    why: "One private job, done with your own reports, the night you sit down to it.",
  },
  {
    name: "Before You Sign",
    slug: "before-you-sign",
    subject: "money",
    format: "self",
    who: "Anyone about to sign a lease or a car deal",
    length: "About 45 minutes",
    promise: "The lease or car deal in front of you read line by line, and you know what to cross out, what to ask for, and who to call.",
    why: "The paper usually can't wait for the next class.",
  },
  {
    name: "Student Debt, Sorted",
    slug: "student-debt-sorted",
    subject: "money",
    format: "self",
    who: "Adults with student loans, including anyone in default",
    length: "About an hour",
    promise: "Every loan you owe listed in one place, and the repayment option that fits your pay, chosen or started.",
    why: "Private, and done on the official site.",
  },
  {
    name: "First Paycheck",
    slug: "first-paycheck",
    subject: "money",
    format: "self",
    who: "Teens 14 to 18 with a first job, or about to start one",
    length: "About 45 minutes",
    promise: "Your first pay stub read, your pay checked, and your money given a place to go before it's gone.",
    why: "Done with your own pay stub, the week it comes.",
  },
  {
    name: "Claim What's Yours",
    slug: "claim-whats-yours",
    subject: "money",
    format: "self",
    who: "Working adults and families",
    length: "About an hour, January to April",
    promise: "Your papers ready and a free tax appointment booked, so you file free with every credit you qualify for.",
    why: "A checklist and a booking. Volunteers at a free tax site do the return.",
  },
  {
    name: "Money Forward",
    slug: "money-forward",
    subject: "money",
    format: "led",
    who: "Working adults, especially anyone living paycheck to paycheck",
    length: "6 class sessions",
    promise: "Bills covered, a cushion started, and a plan that shrinks your debt, built to hold up even in a short month.",
    why: "Money is easier to face, and to stick with, in a group.",
  },
  {
    name: "Credit Comeback",
    slug: "credit-comeback",
    subject: "money",
    format: "led",
    who: "Adults with thin or damaged credit",
    length: "6 class sessions",
    promise: "Your reports cleaned up with letters you wrote, the credit-building tool that fits your life, and a 12-month plan on one page.",
    why: "Dispute letters and a 12-month plan go better with help.",
  },
  {
    name: "Keys",
    slug: "keys",
    subject: "money",
    format: "led",
    who: "Adults who want to own a home in the next one to three years",
    length: "6 class sessions",
    promise: "A mortgage-ready checklist with your own numbers, the help programs you qualify for, and a first meeting booked with a HUD-approved housing counselor.",
    why: "A housing counselor joins the last session.",
  },
  {
    name: "Built to Last",
    slug: "built-to-last",
    subject: "money",
    format: "led",
    who: "Adults and elders",
    length: "6 class sessions",
    promise: "Beneficiaries named, retirement money found and its fees checked, family papers in one folder, and a written plan for the family home or land.",
    why: "Family conversations, large print, and time to ask.",
  },
  {
    name: "Money Moves",
    slug: "money-moves",
    subject: "money",
    format: "led",
    who: "Teens 13 to 18",
    length: "6 class sessions",
    promise: "Your own account, money moving into savings on its own, and a written plan for after high school.",
    why: "Taught through youth programs and schools.",
  },
  // Family and youth
  {
    name: "Mother Forward",
    slug: "mother-forward",
    subject: "family",
    format: "led",
    who: "Mothers and other women raising children",
    length: "6 class sessions, with child care in the room",
    promise: "Child care help applied for, your rights at work in writing, hands-on practice with the tools IT jobs run on, and a dated first step back to work.",
    why: "The companion to Father Forward, taught the same way.",
  },
  {
    name: "In Your Corner",
    slug: "in-your-corner",
    subject: "family",
    format: "led",
    who: "Parents and caregivers of children in kindergarten to grade 12",
    length: "5 class sessions, in English and Spanish",
    promise: "Where your child stands in grades, attendance and tests, alerts that text you when something slips, and a plan for your next school meeting.",
    why: "You practice the school meeting out loud before the real one.",
  },
  {
    name: "Launch Year",
    slug: "launch-year",
    subject: "family",
    format: "led",
    who: "Teens 15 to 18 and their families",
    length: "6 class sessions",
    promise: "Your first choice for the year after high school, applications done or dated, aid booked, and a backup plan your family has seen.",
    why: "Teens and families working to real deadlines together.",
  },
  {
    name: "Count the Real Cost",
    slug: "count-the-real-cost",
    subject: "family",
    format: "led",
    who: "High school seniors and their families",
    length: "Two class sessions: File It, then Compare It",
    promise: "Your college aid form filed, and your offers compared by what you'd really pay.",
    why: "The aid form and the offers go better with help in the room.",
  },
  {
    name: "Money Sprouts",
    slug: "money-sprouts",
    subject: "family",
    format: "led",
    who: "Children 8 to 12, with a parent or caregiver",
    length: "6 family sessions",
    promise: "A goal picked, saved for week by week on a chart at home, and reached, with your grown-up beside you.",
    why: "Kids and their adults learn it side by side.",
  },
  {
    name: "Hang Up, Look Up",
    slug: "hang-up-look-up",
    subject: "family",
    format: "led",
    who: "Older adults, and families who come together",
    length: "Two 75-minute sessions, in English and Spanish",
    promise: "A plan for the next scam call, two-step sign-in on your email with a spare key kept safe, and a credit freeze if you want one.",
    why: "Locking accounts goes better with a helper beside you.",
  },
  {
    name: "Code Starters",
    slug: "code-starters",
    subject: "family",
    format: "led",
    who: "Children 8 to 12, with an adult welcome",
    length: "5 sessions, or a one-day camp",
    promise: "Program a robot, fix your own bugs, and build a small game. The first step toward Tech Ready Youth.",
    why: "Kids, robots and a mentor in the room.",
  },
  // Health
  {
    name: "Know Your Numbers",
    slug: "know-your-numbers",
    subject: "health",
    format: "led",
    who: "Adults",
    length: "6 class sessions, with a clinical partner",
    promise: "Your blood pressure known, your blood sugar checked or the test asked for, and your next visit booked with your questions written down.",
    why: "Blood pressure is taken in the room, with a clinical partner.",
  },
  {
    name: "Heavy Days",
    slug: "heavy-days",
    subject: "health",
    format: "led",
    who: "Adults, with a teen version for ages 13 to 17",
    length: "6 class sessions",
    promise: "A written plan for hard days, the numbers for help saved in your phone, and a real route to a counselor if you need more.",
    why: "A licensed partner is on call for every class.",
  },
  // Work and business
  {
    name: "Own It",
    slug: "own-it",
    subject: "work",
    format: "led",
    who: "Adults with a side hustle, a skill or an idea. Teens take the Young Founders track",
    length: "6 class sessions",
    promise: "An offer with a price that pays you, a list of your first customers, and your first permit filed or started.",
    why: "Your group pressure-tests your price. Teens end with a pitch day.",
  },
  {
    name: "Fresh Start",
    slug: "fresh-start",
    subject: "work",
    format: "led",
    who: "Adults home from jail or prison, and their families",
    length: "6 class sessions",
    promise: "Health coverage and food help applied for, your ID and papers in hand or ordered, record clearing started, and employers who hire people with records.",
    why: "A benefits helper and a legal partner join the class.",
  },
  {
    name: "First Ticket",
    slug: "first-ticket",
    subject: "work",
    format: "led",
    who: "Graduates of Father Forward, Mother Forward or Fresh Start",
    length: "6 class sessions, with a training partner",
    promise: "Take a help desk call, write the ticket and trace the problem, with a dated study plan for your first IT certification.",
    why: "Runs with a training partner or employer, and headset practice.",
  },
  {
    name: "Get Hired",
    slug: "get-hired",
    subject: "work",
    format: "led",
    who: "Anyone finishing a career course",
    length: "3 class sessions",
    promise: "A resume a hiring manager marked up, an interview practiced out loud, a job scam you can spot, and your first 90 days planned.",
    why: "You can't practise an interview alone.",
  },
  {
    name: "Try the Job",
    slug: "try-the-job",
    subject: "work",
    format: "self",
    who: "Adults, and older teens for care and the trades",
    length: "About 45 minutes each",
    promise: "A look inside care work, green jobs, the trades and security: one path picked, a training program and its next start date.",
    why: "Short, so you can try more than one.",
  },
  {
    name: "Use It, Check It",
    slug: "use-it-check-it",
    subject: "work",
    format: "self",
    who: "Adults",
    length: "Two parts, about an hour each",
    promise: "One real task at work or at home done with an AI tool, and every answer checked before it counts.",
    why: "Your own task, on your own device and time.",
  },
];

/**
 * "Coming up" on /network: the courses Forever Forward is marketing the next
 * enrollment for. None has dates on the site until a class is set, so each
 * says "Enrollment opens soon" and offers first notice instead of a sign-up.
 * Open classes (lib/network/open-classes) show above these when there are any.
 */
interface UpcomingEnrollment {
  slug: string;
  name: string;
  who: string;
  length: string;
  line: string;
  image: string;
  /** A public syllabus page, for the courses open now. */
  href?: string;
  isNew?: boolean;
}

export const UPCOMING_ENROLLMENTS: UpcomingEnrollment[] = [
  {
    slug: "father-forward-project",
    name: "The Father Forward Project",
    who: "Fathers and other adults",
    length: "6 class sessions",
    line: "Learn the tech running your home and your job, see what IT work pays, and leave with a plan for your family and your money.",
    image: "/images/community/home-hero.jpg",
    href: "/network/courses/father-forward-project",
  },
];

/**
 * The classes for teens. Families find these in LULA (/lula/courses), never on
 * the Learning Network's public pages, which are for young adults and adults.
 * Partner organizations can still teach them to their own teens.
 */
export const TEEN_CLASSES: UpcomingEnrollment[] = [
  {
    slug: "tech-ready-youth",
    name: "Tech Ready Youth",
    who: "Teens 13 to 18",
    length: "7 class sessions",
    line: "Take a laptop apart, connect a ship from space, program a robot and print in 3D.",
    image: "/images/programs/try-robotics.jpg",
    href: "/lula/courses/tech-ready-youth",
  },
  {
    slug: "press-start",
    name: "Press Start",
    who: "Teens 13 to 18",
    length: "8 sessions, then Game Day",
    line: "Build a gaming PC, cable a LAN, set up a live stream, then run a real esports tournament for your community.",
    image: "/images/network/labs/gaming-pc.jpg",
    href: "/lula/courses/press-start",
    isNew: true,
  },
];

const TEEN_CLASS_SLUGS = new Set(TEEN_CLASSES.map((c) => c.slug));
export const isTeenClass = (slug: string) => TEEN_CLASS_SLUGS.has(slug);

/** Courses in the works for kids and teens: listed in LULA and for partners, not in the adult catalog. */
export const K12_CATALOG = ["money-sprouts", "code-starters", "money-moves", "first-paycheck", "launch-year", "count-the-real-cost"];

/** Who a course is for on the adult pages, when the shared line also names a teen version. */
export const ADULT_WHO: Record<string, string> = {
  "heavy-days": "Adults",
  "own-it": "Adults with a side hustle, a skill or an idea",
  "try-the-job": "Adults trying out a new line of work",
};

/** The catalog as learners see it: young adults and adults. Partners see every course. */
export const adultCatalog = () =>
  CATALOG_COURSES.filter((c) => !K12_CATALOG.includes(c.slug)).map((c) => (ADULT_WHO[c.slug] ? { ...c, who: ADULT_WHO[c.slug] } : c));

/** What someone can ask to hear first about when they join the network as a member. */
export const FIRST_NOTICE_OPTIONS: { id: string; label: string }[] = [
  { id: "father-forward-project", label: "Father Forward" },
  { id: "mother-forward", label: "Mother Forward" },
  { id: "self-paced", label: "Self-paced courses" },
];

/** The self-paced courses named on /network (a taste, not the list). */
export const SELF_PACED_PICKS = ["pull-your-report", "before-you-sign", "student-debt-sorted", "claim-whats-yours"] as const;

/**
 * The courses named in "More on the way" on /network. The rest are on
 * /network/courses.
 */
export const MORE_ON_THE_WAY = ["mother-forward", "own-it", "credit-comeback", "keys", "heavy-days", "get-hired"] as const;

/**
 * Proving Ground on the public pages: stills captured from the real labs, plus
 * one trades tile marked "Coming" (a photo, since those simulators are still being built).
 */
export const LAB_STILLS: { src: string; name: string; subject: string; alt: string }[] = [
  {
    src: "/images/network/labs/data-center.jpg",
    name: "Run a data center for a shift",
    subject: "IT",
    alt: "A 3D data center in the lab: server racks, cooling units, UPS batteries and a generator, wired together",
  },
  {
    src: "/images/network/labs/credit-report.jpg",
    name: "Read a credit report",
    subject: "Money",
    alt: "The Read It lab showing a sample credit report, with accounts to tap and check",
  },
  {
    src: "/images/network/labs/orbit-globe.jpg",
    name: "Connect customers from space",
    subject: "Networks",
    alt: "A 3D Earth with satellites in low and high orbit and a ground station",
  },
  {
    src: "/images/future/program-trades-pathway.jpg",
    name: "Auto and EV diagnostics",
    subject: "Trades · Coming",
    alt: "A trainee and a mechanic diagnosing an electric vehicle's battery with a tablet",
  },
  {
    src: "/images/network/labs/network-map.jpg",
    name: "Fix an office outage",
    subject: "IT",
    alt: "A 3D office floor plan with network cables running from the closet to every desk",
  },
  {
    src: "/images/network/labs/printer-3d.jpg",
    name: "Run a 3D print",
    subject: "Make",
    alt: "A 3D printer on a workbench building a part layer by layer",
  },
  {
    src: "/images/network/labs/laptop.jpg",
    name: "Work the repair bench",
    subject: "Hardware",
    alt: "A laptop in the lab showing its system details before it is taken apart",
  },
];

export function catalogCourse(slug: string): CatalogCourse | undefined {
  return CATALOG_COURSES.find((c) => c.slug === slug);
}
