// The Learning Network, in one place: what it is, the courses, Proving Ground
// (the job simulators inside the courses), the trade courses in the works, and
// the two ways a class gets led. The main site (Programs, the menu) and the
// network's own pages read from here so the story stays the same everywhere.
//
// The split the site follows:
// - Programs are the in-person, get-together side: events, outings, workshops,
//   field trips and family tools.
// - The Learning Network is where every course lives. Courses are always taught
//   as a class, by a trained instructor from a partner organization or by
//   Forever Forward. Partner organizations get their courses from us; their own
//   member sites are not listed as separate course catalogs on public pages.

export const LEARNING_NETWORK = {
  name: "The Forever Forward Learning Network",
  short: "Learning Network",
  href: "/network",
  partnerHref: "/network/join-the-network",
  /** One line for menus and cards. */
  line: "Every Forever Forward course, taught as a class by a trained instructor.",
  /** A sentence or two for bridges on other pages. */
  pitch:
    "Courses don't live on the Programs page. They live in the Learning Network: Father Forward and Tech Ready Youth today, with trade courses on the way. Every one is taught as a class, by a trained instructor at a partner organization or by Forever Forward.",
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
  /** Simulators members use in the courses today. */
  live: [
    { name: "Run a data center for a shift", detail: "Keep every server up through a power cut, and swap a failed drive without going down.", icon: "blocks" },
    { name: "Fix a business's outage", detail: "Trace a dead office network back to the break and bring it online.", icon: "network" },
    { name: "Work the repair bench", detail: "Take a laptop apart, find the bad part and tell hardware trouble from software.", icon: "chip" },
    { name: "Program a robot", detail: "Give a robot its steps, run them, and fix what goes wrong.", icon: "robot" },
    { name: "Run a 3D print", detail: "Send a design to the printer and watch it build, layer by layer.", icon: "printer3d" },
    { name: "Connect customers from space", detail: "Link a farm, a ship and a TV station through the right satellite orbit.", icon: "satellite" },
  ],
  /** Simulators being built with the trade courses. Never described as live. */
  coming: [
    { name: "HVAC service call", detail: "Find why a building won't cool, and fix it safely." },
    { name: "Electrical panel", detail: "Read a panel, trace a circuit and work lockout steps." },
    { name: "Auto and EV diagnostics", detail: "Read the codes, test the part, make the repair." },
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
