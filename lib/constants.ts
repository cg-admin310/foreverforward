// Forever Forward Brand Constants

export const BRAND_COLORS = {
  black: "#1A1A1A",
  blackSoft: "#2D2D2D",
  blackLight: "#444444",
  gold: "#C9A84C",
  goldLight: "#E8D48B",
  goldDark: "#A68A2E",
  goldBg: "#FBF6E9",
  olive: "#5A7247",
  oliveLight: "#7A9A63",
  oliveDark: "#3D5030",
  oliveBg: "#EFF4EB",
  offwhite: "#FAFAF8",
  warm: "#F5F3EF",
  textMedium: "#555555",
  textLight: "#888888",
  border: "#DDDDDD",
} as const;

// The one-line mission that anchors every page.
export const MISSION = {
  headline: "The future belongs to our community.",
  statement:
    "Forever Forward introduces underserved communities to the technologies and trades shaping tomorrow, and trains people to use them. Real tools in real hands, in Black and brown neighborhoods first, so our community doesn't just watch the future happen. We build it.",
  short:
    "We introduce our community to the technologies and trades shaping tomorrow, then train people to master them.",
  founderNote:
    "I'm a Black father, born in Compton in the late 1900s. I started with what I knew and built forward from there.",
  mantra: "Progress over perfection.",
} as const;

// The five pillars everything on the site rolls up to.
export const PILLARS = [
  {
    id: "careers",
    kicker: "For Adults",
    name: "Career Forward",
    headline: "Real training. Real credentials. Real careers.",
    who: "Mothers, fathers, and anyone ready for a better-paying career.",
    description:
      "Free, hands-on training in the tech and trades that pay well and can't be outsourced. Earn a CompTIA Tech+, build a real network with your own hands, open a door into security work, and get ready for HVAC, auto, and the skilled trades. Built around work and family, never the other way around.",
    outcomes: ["A recognized credential", "Hands-on skills you can use Monday", "Introductions to employers"],
    icon: "briefcase",
    image: "/images/community/career-forward.jpg",
    href: "/programs/career-forward",
  },
  {
    id: "future-tech",
    kicker: "For Everyone",
    name: "Future Tech",
    headline: "See tomorrow's tech. Then learn to use it.",
    who: "Every age, every background. No experience required.",
    description:
      "AI, robots, 3D printing, rockets in low Earth orbit, the storage that will hold tomorrow's data. We bring the future into the neighborhood, show exactly how it works, and teach you to use it, so the next wave of technology lands with our community in the room.",
    outcomes: ["Hands-on demos, not lectures", "Plain-language explanations", "A clear next step to go deeper"],
    icon: "rocket",
    image: "/images/community/future-tech.jpg",
    href: "/programs/future-tech",
  },
  {
    id: "youth",
    kicker: "For Kids & Youth",
    name: "Tech-Ready Youth",
    headline: "The first time a kid sees the future, everything changes.",
    who: "Kids and teens who are curious about how things work.",
    description:
      "Robots they program, AI they direct, designs they 3D-print, stories they write and hold in their hands. Young people stop watching the future happen and start building it.",
    outcomes: ["Projects they built themselves", "A look inside a real tech company", "Confidence to create"],
    icon: "robot",
    image: "/images/future/pillar-future-tech.jpg",
    href: "/programs/tech-ready-youth",
  },
  {
    id: "orgs",
    kicker: "For Organizations",
    name: "Tech for Organizations",
    headline: "We help organizations power up.",
    who: "Nonprofits, churches, schools, and community groups.",
    description:
      "IT that works, AI that saves real hours, and custom tools built for your mission. We modernize systems, train your team, and partner with you to build the tech projects your community needs.",
    outcomes: ["IT and devices that just work", "AI put to work on real tasks", "Custom solutions, built with you"],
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
      "Movie nights with dinner on us, grown-folks outings, and takeovers of the fun spots. Strong communities are built in moments, so we make them on purpose, all year long.",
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
    tagline: "Grown-folks time, on the calendar.",
    description:
      "Fishing trips, golf, range days, and game nights for moms, dads, and adults. Good company, a few new skills, and zero agenda.",
    href: "/events/off-the-clock",
    image: "/images/events/otc-hero.jpg",
  },
  {
    id: "family-takeovers",
    name: "Family Takeovers",
    audience: "The Whole Crew",
    flagship: false,
    tagline: "We take over the fun spots.",
    description:
      "Trampoline parks, paintball, bowling, theme parks, block parties. We rent it out, you show up.",
    href: "/events/family-takeovers",
    image: "/images/events/ft-hero.jpg",
  },
] as const;

// Career tracks inside Career Forward. IT is live; the trades are next.
export const CAREER_PATHWAYS = [
  {
    id: "it",
    name: "IT & Cybersecurity",
    status: "open" as const,
    detail:
      "CompTIA Tech+ certification, networks, data centers, and security. The runway from help desk to network and systems engineer.",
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
  headline: "We help organizations power up.",
  description:
    "So many organizations do heroic work with tools that hold them back. We roll up our sleeves and help: modern systems, IT that just works, AI put to work on real tasks, and custom tools built for your mission. When one organization levels up, everyone it serves rises with it.",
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
    description: "Practical AI for grant writing, intake, scheduling, and reporting. Real hours back every week.",
  },
  {
    id: "solutions",
    name: "Custom Solutions",
    icon: "blocks",
    description: "Small apps, portals, and automations built around how your team actually works.",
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
    tagline: "Real training. Real credentials. Real careers.",
    audience: "adults" as const,
    duration: "Ongoing",
    format: "Courses & Training",
    description:
      "Free training in tech and the trades for mothers, fathers, and anyone ready for a better career: a CompTIA Tech+ course, hands-on networking, the security path, and the Father Forward track. HVAC, auto, and the trades are coming next.",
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
    format: "Two Programs",
    description:
      "The umbrella over how we spark the next generation. Future Tech Lab puts robotics, AI, and 3D printing in their hands with a real tech-company field trip. Stories from My Future turns their imagination into a story and a 3D-printed hero.",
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
    tagline: "We help organizations power up.",
    audience: "organizations" as const,
    duration: "Ongoing",
    format: "Partnership",
    description:
      "IT, AI, and custom solutions for nonprofits, churches, schools, and community groups, plus partners to build community tech projects with.",
    icon: "network",
  },
];

export const CONTACT_INFO = {
  founder: "Thomas TJ Wilform",
  address: "6111 S Gramercy Pl, Suite 4, Los Angeles, CA 90047",
  phone: "(951) 877-5196",
  email: "4ever4wardfoundation@gmail.com",
  website: "forever4ward.org",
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
    blurb: "Movie nights, community outings, and family takeovers, free for the neighborhood.",
  },
] as const;

export type DonationFundId = (typeof DONATION_FUNDS)[number]["id"];

export const SOCIAL_LINKS = {
  instagram: "https://instagram.com/foreverforward",
  facebook: "https://facebook.com/foreverforward",
  linkedin: "https://linkedin.com/company/foreverforward",
  youtube: "https://youtube.com/@foreverforward",
} as const;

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
