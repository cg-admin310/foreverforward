// Umbrella programs. Career Forward, Future Tech, and Tech-Ready Youth are not
// single classes; each is an umbrella over several distinct programs (which live
// in lib/data/programs.ts as ProgramDetail entries and get their own pages).
// An umbrella page introduces the umbrella and links out to each program.

export interface UmbrellaProgramCard {
  /** Links to /programs/[slug] — a ProgramDetail page. */
  slug: string;
  name: string;
  tagline: string;
  blurb: string;
  /** Small badge, e.g. "Certification Course · 12 Weeks". */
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
  sponsorCta?: boolean;
}

export const UMBRELLAS: Record<string, UmbrellaDetail> = {
  "career-forward": {
    slug: "career-forward",
    name: "Career Forward",
    kicker: "For Adults",
    pillar: "Training & Careers",
    audience: "adults",
    tagline: "Real training. Real credentials. Real careers.",
    heroImage: "/images/community/career-forward.jpg",
    heroDescription:
      "Free, hands-on training in the tech and trades that pay well and can't be outsourced. For mothers, fathers, and anyone ready for more. Earn a credential, build real skills with your own hands, and walk into rooms with employers who are hiring.",
    outcomes: [
      "A recognized credential, like the CompTIA Tech+",
      "Hands-on skills you can use the next day",
      "Introductions to employers and apprenticeships",
      "A crew and mentors who keep showing up",
    ],
    overview: [
      "Career Forward is built on one belief: the fastest way to change a household's future is to put a real career within reach of the adults in it. Not a pamphlet. Not a someday. A credential, a skill set, and a door that opens.",
      "Start with IT & Cybersecurity Foundations and earn your CompTIA Tech+. Come to Networking Live and wire a real network with your own hands. Step onto The Security Path toward a security career. Fathers can join the Father Forward track for the brotherhood and leadership that come with it. HVAC, auto, and the skilled trades are next. Every program is free, and every schedule is built around work and family.",
      "For a company, this is a pipeline of trained, motivated people from the neighborhoods you want to reach. Sponsor a cohort, send a speaker, host a visit, or hire a graduate, and your name goes on someone's fresh start.",
    ],
    programsEyebrow: "The Programs",
    programsTitle: "Pick your way forward.",
    programsIntro:
      "Each is a real program with its own focus and its own outcome. Click any one to see exactly what you walk away with.",
    programs: [
      {
        slug: "it-foundations",
        name: "IT & Cybersecurity Foundations",
        tagline: "Your first cert. Your next career.",
        kind: "Certification Course · 12 Weeks",
        who: "Adults new to tech",
        blurb:
          "Earn your CompTIA Tech+, stand inside a real data center, and start the climb from help desk to network engineer.",
        image: "/images/future/program-it-pathway.jpg",
        imageAlt: "An adult in IT training, hands-on with networks and hardware",
        icon: "certificate",
      },
      {
        slug: "networking-live",
        name: "Networking Live",
        tagline: "Build it. Then watch it work.",
        kind: "Hands-On + Field Trip",
        who: "Anyone curious about how the internet works",
        blurb:
          "Learn networking over lunch, build a live demo rig that sends video over ethernet, then tour the Cosm LED dome in Inglewood.",
        image: "/images/programs/ff-event-networking.jpg",
        imageAlt: "Adults building network cables and a demo rig with synced displays",
        icon: "network",
      },
      {
        slug: "security-path",
        name: "The Security Path",
        tagline: "Safety first. Career next.",
        kind: "Safety Training + Career Door",
        who: "Adults exploring security careers",
        blurb:
          "Certified safety training with Swift Security Solutions that opens the door to an armed-security career. Targets are donated e-waste.",
        image: "/images/programs/ff-event-security.jpg",
        imageAlt: "A security professional with safety glasses beside a certified instructor at a range",
        icon: "bolt",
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
        imageAlt: "A father holding his certificate while his family cheers",
        icon: "crew",
      },
    ],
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
        imageAlt: "An instructor demonstrating a drone and robot to a community audience",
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
        imageAlt: "Teenagers on a field trip inside a tech company with an engineer",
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
      "How we spark the next generation. One program puts real technology in their hands and takes them inside a real tech company. The other turns their imagination into a story and a 3D-printed hero they take home. Both prove the future belongs to them.",
    outcomes: [
      "Projects they built themselves",
      "A look inside a real tech company",
      "A story and a 3D-printed hero to keep",
      "The confidence to create",
    ],
    overview: [
      "The first time a kid sees the future up close, everything changes. Tech-Ready Youth is how we make that moment happen, through two programs built around curiosity, creativity, and encouragement.",
      "In Future Tech Lab, young people build robots, direct AI, print their own designs, and step inside a real tech company to meet the people who do this for a living. In Stories from My Future, kids invent a hero, write a full story with an AI partner, and watch it become a figure they can hold. Pick one, or do both.",
    ],
    programsEyebrow: "The Programs",
    programsTitle: "Two doors into what's next.",
    programsIntro:
      "Each is its own program. Click to see what a young person builds, makes, and takes home.",
    programs: [
      {
        slug: "future-tech-lab",
        name: "Future Tech Lab",
        tagline: "Get your hands on the future.",
        kind: "Intro to Tech · 8 Weeks",
        who: "Youth 16 and up",
        blurb:
          "Robots, AI, 3D printing, and satellites in real hands, plus a field trip inside a real tech company and a capstone gaming tournament.",
        image: "/images/programs/try-facility.jpg",
        imageAlt: "Teenagers on a field trip inside a tech company with an engineer showing them equipment",
        icon: "robot",
      },
      {
        slug: "stories-from-my-future",
        name: "Stories from My Future",
        tagline: "Dream it. Write it. Hold it.",
        kind: "Creative Writing · AI + 3D Printing",
        who: "Kids 6 to 12",
        blurb:
          "Kids invent a hero, build a full story with an AI writing partner, then 3D-print their character to take home along with their digital story.",
        image: "/images/programs/sfmf-character.jpg",
        imageAlt: "A kid drawing their own original hero character at a creative writing workshop",
        icon: "spark",
      },
    ],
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
