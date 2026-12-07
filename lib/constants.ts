// Forever Forward Brand Constants

export const BRAND_COLORS = {
  black: "#0F1E45",
  blackSoft: "#1B2D5C",
  blackLight: "#33447A",
  gold: "#F2A93B",
  goldLight: "#FFC85C",
  goldDark: "#D98A1C",
  goldBg: "#FEF4E2",
  olive: "#2B4C9B",
  oliveLight: "#5B7FD1",
  oliveDark: "#1F3A7A",
  oliveBg: "#E8EEFB",
  offwhite: "#F5F7FC",
  warm: "#ECEFF7",
  textMedium: "#4A5677",
  textLight: "#5B6785",
  border: "#CBD2E3",
} as const;

// The mission and vision. This is the only place they're worded: every page,
// the site metadata, structured data and the footer read from here.
export const MISSION = {
  headline: "The future belongs to our community.",
  statement:
    "Forever Forward puts tomorrow's technology in our community's hands. We teach people to use it, train them for careers in it, and help local organizations and businesses run on it.",
  vision:
    "A South LA where every family, business and organization builds with technology instead of just buying it.",
  short:
    "We put tomorrow's technology in our community's hands: we teach people to use it, train them for careers in it, and help local organizations run on it.",
  /** For search results and share cards (under 160 characters). */
  meta:
    "Free tech courses and career training for families, and hands-on AI help for organizations and small businesses in South Los Angeles.",
  founderNote: "You don't have to know everything to start. Start with what you know, and keep building forward.",
  mantra: "Progress over perfection.",
} as const;

// The five pillars everything on the site rolls up to. Programs are the
// in-person, get-together side; every course lives in the Learning Network.
export const PILLARS = [
  {
    id: "careers",
    kicker: "For Adults",
    name: "Career Forward",
    headline: "Get in the room where the jobs are.",
    who: "Mothers, fathers, and anyone ready for a better-paying career.",
    description:
      "Career events, workshops and field trips that put you face to face with the work: wire a live network and tour the Cosm dome, step inside a real data center, and meet the people who hire. The training itself happens in the Learning Network.",
    outcomes: ["Field trips inside real tech workplaces", "Hands-on workshops, not lectures", "Introductions to people who hire"],
    icon: "briefcase",
    image: "/images/community/career-forward.jpg",
    href: "/programs/career-forward",
  },
  {
    id: "future-tech",
    kicker: "For Everyone",
    name: "Future Tech",
    headline: "See tomorrow's tech. Then get your hands on it.",
    who: "Every age, every background. No experience required.",
    description:
      "AI, robots, 3D printing, satellites and the storage that will hold tomorrow's data, brought to churches, community centers and schools. Hands-on sessions for every age and an eight-week lab for young people, so the next wave of technology lands with our community in the room.",
    outcomes: ["Hands-on demos, not lectures", "Plain-language explanations", "A clear next step to go deeper"],
    icon: "rocket",
    image: "/images/community/future-tech.jpg",
    href: "/programs/future-tech",
  },
  {
    id: "learning",
    kicker: "Courses",
    name: "Learning Network",
    headline: "Every course we make, taught as a class.",
    who: "Teens 13 to 18, adults, and the organizations that serve them.",
    description:
      "Father Forward and Tech Ready Youth, with HVAC, auto and the trades on the way. Every course is led by a trained instructor, at a partner organization or by Forever Forward, with Proving Ground job simulators built in.",
    outcomes: ["Instructor-led classes", "Job simulators in every course", "Partner organizations trained to teach"],
    icon: "book",
    image: "/images/future/program-it-pathway.jpg",
    href: "/network",
  },
  {
    id: "orgs",
    kicker: "For Organizations",
    name: "Tech for Organizations",
    headline: "AI and tech help for local organizations and businesses.",
    who: "Nonprofits, churches, schools, community groups and small businesses.",
    description:
      "Bring us one task that eats your week. We build the fix with your team, put AI to work where it saves real hours, and leave you able to run it. Websites, member systems, custom tools and training.",
    outcomes: ["One real task, solved with you", "AI put to work on real tasks", "Your team able to run it"],
    icon: "network",
    image: "/images/community/tech-for-orgs.jpg",
    href: "/programs/tech-for-organizations",
  },
  {
    id: "moments",
    kicker: "For Everybody",
    name: "Making Moments",
    headline: "Joy is a strategy.",
    who: "Families, couples, grown folks, and the whole neighborhood.",
    description:
      "Dinner-and-a-movie nights, hair days for dads and their kids, grown-folks outings and takeovers of the fun spots. Strong communities are built in moments, so we make them on purpose, all year long.",
    outcomes: ["Free community events", "New people in your corner", "Memories that last"],
    icon: "spark",
    image: "/images/future/pillar-moments.jpg",
    href: "/events",
  },
] as const;

// Making Moments — the event series under one roof.
export const EVENT_SERIES = [
  {
    id: "motm",
    name: "Movies on the Menu",
    audience: "Everybody",
    flagship: true,
    isNew: false,
    tagline: "Dinner. A movie. Your people.",
    description:
      "Our flagship night: chef-made dinner, a movie under the stars, and your people front and center. Families, couples, neighbors. Free, always.",
    href: "/events/movies-on-the-menu",
    image: "/images/motm/motm-hero.jpg",
  },
  {
    id: "off-the-clock",
    name: "Off the Clock",
    audience: "Grown Folks",
    flagship: false,
    isNew: false,
    tagline: "Grown-folks time, on the calendar.",
    description:
      "Fishing trips, golf, and game nights for moms, dads, and adults. Good company, a few new skills, and zero agenda.",
    href: "/events/off-the-clock",
    image: "/images/events/otc-hero.jpg",
  },
  {
    id: "family-takeovers",
    name: "Family Takeovers",
    audience: "The Whole Crew",
    flagship: false,
    isNew: false,
    tagline: "We take over the fun spots.",
    description:
      "Trampoline parks, paintball, bowling, theme parks, block parties. We rent it out, you show up.",
    href: "/events/family-takeovers",
    image: "/images/events/ft-hero.jpg",
  },
  {
    id: "crown-work",
    name: "Crown Work",
    audience: "Dads + Kids",
    flagship: false,
    isNew: true,
    tagline: "A hair day for dads and their kids.",
    description:
      "A barber and a stylist show dads, granddads and uncles how to wash, keep up and style their kids' hair. Free line-ups and ponytails for the kids, and games for everybody.",
    href: "/events/crown-work",
    image: "/images/events/crown-work-hero.jpg",
  },
] as const;

// Career tracks the Learning Network's courses lead toward. IT is open; the trades are next.
export const CAREER_PATHWAYS = [
  {
    id: "it",
    name: "IT & Cybersecurity",
    status: "open" as const,
    detail:
      "Learning Network courses that introduce all six CompTIA Tech+ exam areas, plus networks, data centers and security basics. The first step toward help desk, network and systems work.",
  },
  {
    id: "auto",
    name: "Auto & EV Mechanics",
    status: "coming" as const,
    detail: "Diagnostics, repair, and the electric-vehicle skills every shop is racing to hire for.",
  },
  {
    id: "hvac",
    name: "HVAC & Building Systems",
    status: "coming" as const,
    detail: "Install and service the heating and cooling that keeps every building running.",
  },
  {
    id: "trades",
    name: "Plumbing & Skilled Trades",
    status: "coming" as const,
    detail: "Apprenticeship-ready fundamentals in the trades that keep every city standing.",
  },
] as const;

// The technologies we put in front of the community. `learn` is the practical
// "what you'll actually be able to do" line used on utility grids.
export const FUTURE_TECH = [
  {
    id: "ai",
    name: "AI",
    icon: "chip",
    line: "Command it. Don't just scroll past it.",
    learn: "Use AI to write, plan, research, and build, in your own words.",
    field: "Intelligence",
  },
  {
    id: "robotics",
    name: "Robotics",
    icon: "robot",
    line: "Code that gets up and moves.",
    learn: "Program a robot to sense the world and act on it.",
    field: "Machines",
  },
  {
    id: "printing",
    name: "3D Printing",
    icon: "printer3d",
    line: "An idea you can hold by dinnertime.",
    learn: "Design an object on a screen and print it for real.",
    field: "Fabrication",
  },
  {
    id: "orbit",
    name: "Rockets & Low Earth Orbit",
    icon: "satellite",
    line: "The internet lives overhead now.",
    learn: "Track the satellites crossing your sky and see how space internet works.",
    field: "Space",
  },
  {
    id: "storage",
    name: "Future Storage",
    icon: "blocks",
    line: "Where tomorrow's memories will live.",
    learn: "Understand the cloud, data, and the new ways the world stores information.",
    field: "Data",
  },
  {
    id: "everyday",
    name: "Phones, Networks & Smart Homes",
    icon: "network",
    line: "Make the tech you already own work for you.",
    learn: "Secure your phone, fix your Wi-Fi, and set up a home that runs smarter.",
    field: "Everyday",
  },
] as const;

// Tech for Organizations: how we help nonprofits and community groups.
// (Key kept as COMMUNITY_TECH for existing consumers.)
export const COMMUNITY_TECH = {
  kicker: "Tech for Organizations",
  headline: "AI and tech help for local organizations and businesses.",
  description:
    "Bring us one task that eats your week. We'll sit down with your team, build the fix with you, often with AI doing the heavy lifting, and leave you able to run it yourselves. For nonprofits, churches, schools, community groups and small businesses around Los Angeles.",
} as const;

// What Tech for Organizations actually delivers.
export const ORG_SERVICES = [
  {
    id: "it",
    name: "IT That Just Works",
    icon: "network",
    description: "Networks, devices, phones, email, accounts, and security, set up right and kept running.",
  },
  {
    id: "ai",
    name: "AI, Put to Work",
    icon: "chip",
    description: "Practical AI for grant writing, intake, scheduling, follow-ups and reporting, set up with your team and your tools.",
  },
  {
    id: "solutions",
    name: "Websites and Member Systems",
    icon: "blocks",
    description: "Websites, member portals, sign-ups and small apps built around how your team actually works.",
  },
  {
    id: "modernize",
    name: "Modernize Your Systems",
    icon: "route",
    description: "Move off spreadsheets and aging tools onto modern platforms your whole team can use.",
  },
  {
    id: "training",
    name: "Train Your Team",
    icon: "crew",
    description: "Hands-on sessions so your staff and volunteers feel confident with the tools you rely on.",
  },
  {
    id: "projects",
    name: "Build Together",
    icon: "rocket",
    description: "Partner with us on community tech projects, from a youth lab to a neighborhood-wide rollout.",
  },
] as const;

export const PROGRAMS = [
  {
    slug: "career-forward",
    name: "Career Forward",
    tagline: "Get in the room where the jobs are.",
    audience: "adults" as const,
    duration: "Ongoing",
    format: "Events, workshops & field trips",
    description:
      "Career events, workshops and field trips for mothers, fathers and anyone ready for a better career: build a live network, step inside a real data center, and meet the people who hire. The courses live in the Learning Network.",
    icon: "briefcase",
  },
  {
    slug: "future-tech",
    name: "Future Tech",
    tagline: "See tomorrow's tech. Then learn to use it.",
    audience: "everyone" as const,
    duration: "Ongoing",
    format: "Sessions & Labs",
    description:
      "AI, robots, 3D printing, satellites, and future storage, brought into the neighborhood and explained in plain language, with a clear path to go deeper.",
    icon: "rocket",
  },
  {
    slug: "tech-ready-youth",
    name: "Tech-Ready Youth",
    tagline: "The Future, in Their Hands.",
    audience: "youth" as const,
    duration: "Ongoing",
    format: "In person and online",
    description:
      "Three ways in, by age. Stories from My Future (6 to 12) turns a kid's imagination into a story and a 3D-printed hero. Tech Ready Youth (13 to 18) is our instructor-led course in the Learning Network. Future Tech Lab (16 and up) puts robotics, AI and 3D printing in their hands.",
    icon: "robot",
  },
  {
    slug: "stories-from-my-future",
    name: "Stories from My Future",
    tagline: "Dream it. Write it. Hold it.",
    audience: "kids" as const,
    duration: "Workshop",
    format: "In-person",
    description:
      "A guided creative writing adventure. With a mentor's help, kids invent a hero, build a full story with an AI writing partner, then draw their character and 3D-print it to take home, along with their digital story.",
    icon: "spark",
  },
  {
    slug: "tech-for-organizations",
    name: "Tech for Organizations",
    tagline: "AI and tech help for local organizations and businesses.",
    audience: "organizations" as const,
    duration: "Ongoing",
    format: "Partnership",
    description:
      "Hands-on AI and tech help for nonprofits, churches, schools, community groups and small businesses: websites, member systems, custom tools, and training your team to run them.",
    icon: "network",
  },
];

export const CONTACT_INFO = {
  founder: "Thomas TJ Wilform",
  address: "6111 S Gramercy Pl, Suite 4, Los Angeles, CA 90047",
  phone: "(323) 970-7083",
  email: "hello@4everforward.net",
  website: "4everforward.net",
  ein: "87-0944016",
} as const;

// Donation designations. Every dollar is tagged with a fund so giving can be
// tracked per program in Stripe and in the admin Donations module.
export const DONATION_FUNDS = [
  // NOTE: ids map to Stripe products (STRIPE_FUND_PRODUCT_*). Change labels only.
  {
    id: "general",
    label: "Where It's Needed Most",
    blurb: "Trust us to put it exactly where the community needs it most: training, tech sessions, events, and the people in them.",
  },
  {
    id: "father-forward",
    label: "Career Forward",
    blurb: "Put an adult through free training toward a CompTIA Tech+ or a trade, and a career that changes what their family can do.",
  },
  {
    id: "tech-ready-youth",
    label: "Tech-Ready Youth",
    blurb: "Give a young person real access to robotics, AI, and 3D printing, plus a look inside a real tech company.",
  },
  {
    id: "stories-from-my-future",
    label: "Stories from My Future",
    blurb: "Kids invent a hero, write a full story with an AI partner, and 3D-print their character to keep.",
  },
  {
    id: "making-moments",
    label: "Making Moments",
    blurb: "Movie nights, hair days for dads and kids, community outings, and family takeovers, free for the neighborhood.",
  },
] as const;

export type DonationFundId = (typeof DONATION_FUNDS)[number]["id"];

// Add real profile URLs here; icons show only for links that exist
export const SOCIAL_LINKS: Partial<Record<"instagram" | "facebook" | "linkedin" | "youtube", string>> = {};

// These are our GOALS - what we're working toward
export const IMPACT_GOALS = [
  { label: "Adults to Train", value: 500, suffix: "+", current: 0 },
  { label: "Youth to Reach", value: 5000, suffix: "+", current: 0 },
  { label: "Events Annually", value: 50, suffix: "+", current: 0 },
  { label: "Partner Organizations", value: 25, suffix: "+", current: 0 },
] as const;

// Legacy export for backward compatibility
export const IMPACT_STATS = IMPACT_GOALS;

export const USER_ROLES = [
  "super_admin",
  "case_worker",
  "sales_lead",
  "technician",
  "event_coordinator",
] as const;

export const LEAD_TYPES = [
  "program",
  "msp",
  "event",
  "volunteer",
  "partner",
  "donor",
] as const;

export const LEAD_STATUSES = [
  "new",
  "contacted",
  "qualified",
  "converted",
  "lost",
] as const;

export const PARTICIPANT_STATUSES = [
  "applicant",
  "under_review",
  "enrolled",
  "active",
  "graduate",
  "alumni",
  "workforce",
] as const;

export const MSP_PIPELINE_STAGES = [
  { id: "new_lead", label: "New Lead", color: "gray" },
  { id: "discovery", label: "Discovery", color: "blue" },
  { id: "assessment", label: "Assessment", color: "purple" },
  { id: "proposal", label: "Proposal Sent", color: "yellow" },
  { id: "negotiation", label: "Negotiation", color: "orange" },
  { id: "contract", label: "Contract Sent", color: "pink" },
  { id: "onboarding", label: "Onboarding", color: "cyan" },
  { id: "active", label: "Active Client", color: "green" },
] as const;

export const BLOG_CATEGORIES = [
  { slug: "fatherhood", name: "Fatherhood & Leadership" },
  { slug: "tech-careers", name: "Tech Careers" },
  { slug: "family", name: "Family Activities" },
  { slug: "future-tech", name: "Future Tech" },
  { slug: "community", name: "Community Stories" },
  { slug: "ai-innovation", name: "AI & Innovation" },
] as const;

export const RESOURCE_CATEGORIES = [
  "housing",
  "legal",
  "financial",
  "mental_health",
  "childcare",
  "employment",
  "education",
] as const;

export const EVENT_TYPES = [
  "movies_on_menu",
  "workshop",
  "orientation",
  "community",
  "job_fair",
] as const;
