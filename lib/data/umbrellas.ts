// Umbrella programs. Career Forward, Future Tech, and Tech-Ready Youth are not
// single classes; each is an umbrella over several distinct programs (which live
// in lib/data/programs.ts as ProgramDetail entries and get their own pages).
// An umbrella page introduces the umbrella and links out to each program.

/**
 * A free online course from the Learning Network that goes with a program or
 * umbrella. Links to the course's public syllabus page.
 */
export interface OnlineCourseLink {
  /** Course name, e.g. "The Father Forward Project". */
  name: string;
  /** Small badge, e.g. "Free Online Course · Ages 13 to 18". */
  kind: string;
  /** One line under the name. */
  tagline: string;
  /** What you do in it, in plain words. */
  blurb: string;
  /** Plain-words audience. */
  who: string;
  /** Extra line, e.g. the parent's OK needed for under-18s. */
  fineprint?: string;
  /** One sentence on how this relates to the in-person program with a similar name. */
  nameNote?: string;
  /** The course's public syllabus page. */
  href: string;
  linkLabel: string;
  /** FFIconName. */
  icon: string;
  /** Used when it renders as a full card with an image. */
  image?: string;
  imageAlt?: string;
}

// ---------------------------------------------------------------------------
// Free online courses (Learning Network signature courses with a public
// syllabus). Facts come from scripts/network-content/*.ts.
// ---------------------------------------------------------------------------

export const FATHER_FORWARD_PROJECT: OnlineCourseLink = {
  name: "The Father Forward Project",
  kind: "Free Online Course",
  tagline: "A free online course. Get on the list for the next class.",
  blurb:
    "Learn the technology running your house and your job in interactive labs: fix a business's outage, run a data center through a power cut, sort real messages from scams. See what IT work asks and pays, and build a plan for your career, your family, and your money. Six chapters, about seven hours. Take it at your own pace, or with a Forever Forward instructor: the same course, with more time together and a visit to a real data center.",
  who: "Fathers and other adults",
  nameNote:
    "Father Forward is the in-person track; The Father Forward Project is its free online course, open to any adult.",
  href: "/network/courses/father-forward-project",
  linkLabel: "See the syllabus",
  icon: "book",
};

export const TECH_READY_YOUTH_ONLINE: OnlineCourseLink = {
  name: "Tech Ready Youth online",
  kind: "Free Online Course · Ages 13 to 18",
  tagline: "Free, ages 13 to 18. Get on the list for the next class.",
  blurb:
    "Take a laptop apart, connect a ship to the internet from space, train an AI, program a robot and print in 3D, all in interactive 3D labs on your screen. Earn a level every chapter, add a part to your own machine, and clear five timed challenges to make it glow. Seven chapters, about eight hours, with a certificate when you finish. Take it at your own pace, or with a Forever Forward instructor: the same course, with more time together and a visit to a real data center.",
  who: "Teens 13 to 18",
  fineprint: "Under 18? A parent or guardian gives the OK by email before you start.",
  nameNote:
    "Tech-Ready Youth is our set of in-person youth programs; Tech Ready Youth online is the free course that shares its name.",
  href: "/network/courses/tech-ready-youth",
  linkLabel: "See what's inside",
  icon: "satellite",
  image: "/images/programs/try-satellite.jpg",
  imageAlt: "Teenagers and an adult holding a star chart, gathered on a rooftop at dusk around a laptop and a small satellite dish on a tripod",
};

export interface UmbrellaProgramCard {
  /** Links to /programs/[slug] — a ProgramDetail page. */
  slug: string;
  name: string;
  tagline: string;
  blurb: string;
  /** Small badge, e.g. "Exam Prep Course · 12 Weeks". */
  kind: string;
  /** Plain-words audience, e.g. "Mothers, fathers, anyone". */
  who: string;
  image: string;
  imageAlt: string;
  /** FFIconName. */
  icon: string;
}

export interface UmbrellaDetail {
  slug: string;
  name: string;
  kicker: string;
  pillar: string;
  audience: "adults" | "everyone" | "youth";
  tagline: string;
  heroImage: string;
  heroDescription: string;
  /** "You walk away with..." outcomes shown under the hero. */
  outcomes: string[];
  overview: string[];
  programsEyebrow: string;
  programsTitle: string;
  programsIntro: string;
  programs: UmbrellaProgramCard[];
  /** A free online course that goes with this umbrella. */
  onlineCourse?: OnlineCourseLink;
  /**
   * true: show the course as one more card beside the programs (it needs an
   * image). false or unset: show it as a small block under the programs.
   */
  onlineCourseAsDoor?: boolean;
  sponsorCta?: boolean;
}

export const UMBRELLAS: Record<string, UmbrellaDetail> = {
  "career-forward": {
    slug: "career-forward",
    name: "Career Forward",
    kicker: "For Adults",
    pillar: "Training & Careers",
    audience: "adults",
    tagline: "Real training. Real skills. Built around your life.",
    heroImage: "/images/community/career-forward.jpg",
    heroDescription:
      "Hands-on training in IT, with HVAC, auto, and the trades coming next. For mothers, fathers, and anyone ready for more. Prepare for a recognized exam, build real skills with your own hands, and meet people who hire for this work. Free for the people in it, when a cohort opens.",
    outcomes: [
      "Preparation for a recognized credential (CompTIA Tech+)",
      "Hands-on skills you can use the next day",
      "Time with employers and apprenticeship programs",
      "A crew and mentors who keep showing up",
    ],
    overview: [
      "Career Forward is built on one belief: the fastest way to change a household's future is to put a real career within reach of the adults in it. Not a pamphlet. Not a someday. Real skills, a recognized exam to aim for, and people in your corner.",
      "Start with IT & Cybersecurity Foundations, which prepares you to sit for the CompTIA Tech+ exam. Come to Networking Live and wire a real network with your own hands. Fathers can join the Father Forward track for the brotherhood and leadership that come with it. HVAC, auto, and the skilled trades are next. Every program is free for the people in it. We open enrollment when a cohort is funded, starting with fathers and young people from underserved neighborhoods. Join the list and we'll tell you when the next one opens. Every schedule is built around work and family.",
      "For a company, this is a way to meet motivated people training for real work, from the neighborhoods you want to reach. Sponsor a cohort, send a speaker, host a visit, or talk with us about hiring people who finish.",
    ],
    programsEyebrow: "The Programs",
    programsTitle: "Pick your way forward.",
    programsIntro:
      "Each is a real program with its own focus and its own outcome. Click any one to see exactly what you walk away with.",
    programs: [
      {
        slug: "it-foundations",
        name: "IT & Cybersecurity Foundations",
        tagline: "Start from zero. Build toward a career.",
        kind: "Exam Prep Course · 12 Weeks",
        who: "Adults new to tech",
        blurb:
          "Prepare to sit for the CompTIA Tech+ exam, stand inside a real data center, and see the road from help desk to network engineer.",
        image: "/images/future/program-it-pathway.jpg",
        imageAlt: "A man working on a laptop at a library table, with a notebook beside him and other people studying behind",
        icon: "certificate",
      },
      {
        slug: "networking-live",
        name: "Networking Live",
        tagline: "Build it. Then watch it work.",
        kind: "Hands-On + Field Trip",
        who: "Adults curious about how the internet works",
        blurb:
          "Learn networking over lunch, build a live demo rig that sends video over ethernet, then tour the Cosm LED dome in Inglewood.",
        image: "/images/programs/ff-event-networking.jpg",
        imageAlt: "Close-up of hands crimping a connector onto a blue network cable at a workbench, with a spool of cable and a cable tester",
        icon: "network",
      },
      {
        slug: "father-forward",
        name: "Father Forward",
        tagline: "Career. Leadership. Brotherhood.",
        kind: "Fathers Track",
        who: "Fathers",
        blurb:
          "The same training, plus a brotherhood of dads, mentorship, and a leadership thread on money, goals, and showing up for your kids.",
        image: "/images/programs/ff-graduation.jpg",
        imageAlt: "An instructor pointing to a network diagram on a projector screen while a room of adults, one with a toddler on her lap, watches from folding chairs",
        icon: "crew",
      },
      {
        slug: "security-path",
        name: "The Security Path",
        tagline: "Safety first. Know the steps.",
        kind: "Firearm Safety · One Day",
        who: "Adults curious about security work",
        blurb:
          "One day of firearm safety with a licensed partner, plus the steps California requires for security work.",
        image: "/images/programs/ff-event-security.jpg",
        imageAlt: "An instructor at a whiteboard talking to a room of adults seated at tables, with ear protection set out in front of them",
        icon: "bolt",
      },
    ],
    onlineCourse: FATHER_FORWARD_PROJECT,
    sponsorCta: true,
  },

  "future-tech": {
    slug: "future-tech",
    name: "Future Tech",
    kicker: "For Everyone",
    pillar: "Introductions & Exposure",
    audience: "everyone",
    tagline: "See tomorrow's tech. Then learn to use it.",
    heroImage: "/images/community/future-tech.jpg",
    heroDescription:
      "AI, robots, 3D printing, rockets in low Earth orbit, and the storage that will hold tomorrow's data. We bring the future into the neighborhood, show exactly how it works, and teach you to use it. Every age, every background, no experience required.",
    outcomes: [
      "Hands-on time with real future tech",
      "Plain-language explanations of how it works",
      "Practical ways to use it in your own life",
      "A clear next step to go deeper",
    ],
    overview: [
      "The next wave of technology is already here, and too often it lands everywhere except our neighborhoods. Future Tech changes that. We put the tools in your hands, in rooms you already know, with people who look like you explaining how they work.",
      "Future Tech Sessions travel to churches, community centers, schools, and partner sites for hands-on introductions to AI, robotics, 3D printing, satellites, and more. Future Tech Lab goes deeper for young people over eight weeks. Both are built on the same idea: once you see how it works, you can use it, and once you can use it, you can create with it.",
    ],
    programsEyebrow: "The Programs",
    programsTitle: "Two ways in.",
    programsIntro:
      "Start with a session near you, or go deeper in the lab. Click either to see what you'll get your hands on.",
    programs: [
      {
        slug: "future-tech-sessions",
        name: "Future Tech Sessions",
        tagline: "The future, explained in your neighborhood.",
        kind: "Community Sessions · All Ages",
        who: "Adults, elders, families, anyone",
        blurb:
          "Hands-on introductions to AI, robots, 3D printing, satellites, and future storage, at churches, community centers, and partner sites.",
        image: "/images/community/future-tech-sessions.jpg",
        imageAlt: "A presenter pointing to a drawing of a satellite on a projector screen while a room of adults and kids listens from folding chairs",
        icon: "rocket",
      },
      {
        slug: "future-tech-lab",
        name: "Future Tech Lab",
        tagline: "Get your hands on the future.",
        kind: "Youth Lab · 8 Weeks",
        who: "Youth 16 and up",
        blurb:
          "Robots, AI, 3D printing, and satellites in real hands, plus a field trip inside a real tech company and a capstone gaming tournament.",
        image: "/images/programs/try-facility.jpg",
        imageAlt: "An empty classroom set up with closed laptops on the tables, a small network rack, and a network diagram on the whiteboard",
        icon: "robot",
      },
    ],
    sponsorCta: true,
  },

  "tech-ready-youth": {
    slug: "tech-ready-youth",
    name: "Tech-Ready Youth",
    kicker: "For Kids & Youth",
    pillar: "Future Builders",
    audience: "youth",
    tagline: "The future, in their hands.",
    heroImage: "/images/future/pillar-future-tech.jpg",
    heroDescription:
      "How we spark the next generation, with a door for each age. Future Tech Lab (16 and up) puts real technology in their hands and takes them inside a real tech company. Stories from My Future (6 to 12) turns their imagination into a story and a 3D-printed hero they take home. Tech Ready Youth online (13 to 18) is a free course in our Learning Network.",
    outcomes: [
      "Projects they built themselves",
      "A look inside a real tech company",
      "A story and a 3D-printed hero to keep",
      "The confidence to create",
    ],
    overview: [
      "The first time a kid sees the future up close, everything changes. Tech-Ready Youth is how we make that moment happen, through two in-person programs and a free online course, all built around curiosity, creativity, and encouragement.",
      "In Future Tech Lab, for ages 16 and up, young people build robots, direct AI, print their own designs, and step inside a real tech company to meet the people who do this for a living. In Stories from My Future, for ages 6 to 12, kids invent a hero, write a full story with an AI partner, and watch it become a figure they can hold. Teens 13 to 18 can start Tech Ready Youth online, free, on their own time.",
    ],
    programsEyebrow: "The Programs",
    programsTitle: "Three doors into what's next.",
    programsIntro:
      "Each door has its own ages. Stories from My Future: 6 to 12. Tech Ready Youth online: 13 to 18. Future Tech Lab: 16 and up.",
    programs: [
      {
        slug: "future-tech-lab",
        name: "Future Tech Lab",
        tagline: "Get your hands on the future.",
        kind: "Intro to Tech · 8 Weeks",
        who: "Ages 16 and up",
        blurb:
          "Robots, AI, 3D printing, and satellites in real hands, plus a field trip inside a real tech company and a capstone gaming tournament.",
        image: "/images/programs/try-facility.jpg",
        imageAlt: "An empty classroom set up with closed laptops on the tables, a small network rack, and a network diagram on the whiteboard",
        icon: "robot",
      },
      {
        slug: "stories-from-my-future",
        name: "Stories from My Future",
        tagline: "Dream it. Write it. Hold it.",
        kind: "Creative Writing · AI + 3D Printing",
        who: "Ages 6 to 12",
        blurb:
          "Kids invent a hero, build a full story with an AI writing partner, then 3D-print their character to take home along with their digital story.",
        image: "/images/programs/sfmf-character.jpg",
        imageAlt: "A child coloring a drawing of a caped superhero with colored pencils at a classroom desk",
        icon: "spark",
      },
    ],
    onlineCourse: TECH_READY_YOUTH_ONLINE,
    onlineCourseAsDoor: true,
    sponsorCta: true,
  },
};

export function getUmbrellaBySlug(slug: string): UmbrellaDetail | undefined {
  return UMBRELLAS[slug];
}

export function isUmbrellaSlug(slug: string): boolean {
  return slug in UMBRELLAS;
}

export function getAllUmbrellaSlugs(): string[] {
  return Object.keys(UMBRELLAS);
}
