// Umbrella programs. Future Tech and Tech-Ready Youth are not
// single classes; each is an umbrella over several distinct programs (which live
// in lib/data/programs.ts as ProgramDetail entries and get their own pages).
// An umbrella page introduces the umbrella and links out to each program.

/**
 * A Learning Network course that goes with a program or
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
// Learning Network courses (signature courses with a public
// syllabus). Facts come from scripts/network-content/*.ts.
// ---------------------------------------------------------------------------

export const FATHER_FORWARD_PROJECT: OnlineCourseLink = {
  name: "The Father Forward Project",
  kind: "Learning Network Course",
  tagline: "The training lives in the Learning Network.",
  blurb:
    "Learn the technology running your house and your job by doing it: fix a business's outage, run a data center through a power cut, sort real messages from scams. See what IT work asks and pays, and build a plan for your career, your family, and your money. Six class sessions, taught by a trained instructor at a partner organization or by Forever Forward, with Proving Ground job simulators built in.",
  who: "Fathers and other adults",
  href: "/network/courses/father-forward-project",
  linkLabel: "See the course and find a class",
  icon: "book",
};

export const TECH_READY_YOUTH_ONLINE: OnlineCourseLink = {
  name: "Tech Ready Youth",
  kind: "Learning Network Course · Ages 13 to 18",
  tagline: "Free for teens 13 to 18, taught as a class.",
  blurb:
    "Take a laptop apart, connect a ship to the internet from space, train an AI, program a robot and print in 3D, all in hands-on job simulators. Earn a level every chapter, add a part to your own machine, and clear five timed challenges to make it glow. Seven class sessions, taught by a trained instructor at a partner organization or by Forever Forward, with a certificate when you finish.",
  who: "Teens 13 to 18",
  fineprint: "Under 18? A parent or guardian gives the OK before the first class.",
  href: "/network/courses/tech-ready-youth",
  linkLabel: "See the course and find a class",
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
  /** Search-result title (the site adds "| Forever Forward"), 42 characters or fewer. */
  seoTitle?: string;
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
  "future-tech": {
    slug: "future-tech",
    name: "Future Tech",
    kicker: "For Everyone",
    pillar: "Introductions & Exposure",
    audience: "everyone",
    tagline: "See tomorrow's tech. Then learn to use it.",
    seoTitle: "Future Tech: hands-on AI and robots in LA",
    heroImage: "/images/community/future-tech.jpg",
    heroDescription:
      "Hands-on AI, robots, 3D printing and satellite tech for every age, brought to churches, community centers and schools across Los Angeles. We show you how it works and put it in your hands. No experience needed.",
    outcomes: [
      "Hands-on time with real future tech",
      "Plain-language explanations of how it works",
      "Practical ways to use it in your own life",
      "A clear next step to go deeper",
    ],
    overview: [
      "The next wave of technology is already here, and it belongs in South LA as much as anywhere. Future Tech sets the tools on the table in rooms you already know, with people who look like you explaining how they work.",
      "Future Tech Sessions are ninety minutes, for every age, wherever your people gather. Future Tech Lab goes deeper over eight weeks for young people 16 and up. Both run on the same idea: once you see how it works, you can use it, and once you can use it, you can make something with it.",
    ],
    programsEyebrow: "The Programs",
    programsTitle: "Two ways in.",
    programsIntro:
      "Start with a session near you, or go deeper in the eight-week lab. Pick one to see what you'll get your hands on.",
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
          "Robots, AI, 3D printing and satellites in real hands, ending with a gaming tournament on rigs they set up.",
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
    seoTitle: "Tech programs for LA kids and teens",
    heroImage: "/images/future/pillar-future-tech.jpg",
    heroDescription:
      "Hands-on tech programs for kids and teens in Los Angeles, with a door for each age, from first-time storytellers to teens building robots. Stories from My Future (6 to 12) turns imagination into a story and a 3D-printed hero. Tech Ready Youth (13 to 18) is a class in the Learning Network. Future Tech Lab (16 and up) puts real technology in their hands, with mentors beside them.",
    outcomes: [
      "Projects they built themselves",
      "Straight talk from people who work in tech",
      "A story and a 3D-printed hero to keep",
      "The confidence to create",
    ],
    overview: [
      "A kid who has programmed a robot, printed a part or written a story with AI sees the future differently: as something they can make, not just watch. Tech-Ready Youth puts those firsts in their hands.",
      "Every door is hands-on and mentor-led, and nobody needs experience to start. Everyone who works with young people under 18 completes a Live Scan background check and mandated-reporter training, and a parent or guardian is part of every sign-up.",
    ],
    programsEyebrow: "The Programs",
    programsTitle: "Three doors into what's next.",
    programsIntro:
      "Each door has its own ages. Stories from My Future: 6 to 12. Tech Ready Youth: 13 to 18. Future Tech Lab: 16 and up.",
    programs: [
      {
        slug: "future-tech-lab",
        name: "Future Tech Lab",
        tagline: "Get your hands on the future.",
        kind: "Intro to Tech · 8 Weeks",
        who: "Ages 16 and up",
        blurb:
          "Robots, AI, 3D printing and satellites in real hands, ending with a gaming tournament on rigs they set up.",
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
