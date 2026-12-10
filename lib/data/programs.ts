// Detailed program data for individual program pages

import {
  FATHER_FORWARD_PROJECT,
  TECH_READY_YOUTH_ONLINE,
  type OnlineCourseLink,
} from "./umbrellas";

export type ProgramAudience = "adults" | "everyone" | "fathers" | "youth" | "families" | "kids" | "students";

/**
 * A single event or experience inside a program. Programs are umbrellas: a slate
 * of these events is what makes up Career Forward, Future Tech, or Tech-Ready Youth. One event
 * can be flagged `flagship` to render larger with imagery.
 */
export interface ProgramEvent {
  name: string;
  /** Small badge, e.g. "Flagship · 12-Week Course", "Field Experience". */
  kind: string;
  description: string;
  /** FFIconName. */
  icon: string;
  flagship?: boolean;
  image?: string;
  imageAlt?: string;
  /** Short scannable bullets, used on featured (image) event cards. */
  highlights?: string[];
}

export interface ProgramDetail {
  slug: string;
  name: string;
  tagline: string;
  audience: ProgramAudience;
  duration: string;
  format: string;
  icon: string;
  heroImage: string;
  heroDescription: string;
  overview: string[];
  atAGlance: {
    duration: string;
    format: string;
    schedule: string;
    /** The exam a program prepares you to sit for. Never a promise you'll pass it. */
    examPrep?: string;
    ageRange?: string;
    cost: string;
  };
  // The events/experiences that make up the program. When present, they render
  // as a dedicated section framing the program as more than one class.
  eventsEyebrow?: string;
  eventsTitle?: string;
  eventsIntro?: string;
  events?: ProgramEvent[];
  // Optional framing for the curriculum timeline (defaults handle the rest).
  curriculumEyebrow?: string;
  curriculumTitle?: string;
  curriculumSubtitle?: string;
  // When true, render a "For Partners & Sponsors" call to action on the page.
  sponsorCta?: boolean;
  /**
   * For programs an organization can bring to its own site: a "host one" call
   * to action in the hero and as its own block on the page.
   */
  hostCta?: { label: string; text: string; href: string };
  // "This is for you if..." self-identification bullets.
  forYou?: string[];
  /** A plain note shown under "Who it's for": something to check before signing up. */
  beforeYouSignUp?: string;
  // Honest objection-busting Q&A ("the stuff you're actually wondering").
  faqs?: { q: string; a: string }[];
  curriculum: {
    week?: number;
    phase?: string;
    title: string;
    topics: string[];
    image?: string;
    imageAlt?: string;
  }[];
  deliverables: {
    icon: string;
    title: string;
    description: string;
  }[];
  /** A free online course that goes with this program. */
  onlineCourse?: OnlineCourseLink;
  /**
   * Only real quotes from real participants who agreed to be quoted. Leave it
   * out until there is one; the page renders nothing without it.
   */
  testimonial?: {
    quote: string;
    name: string;
    role: string;
  };
}

export const PROGRAM_DETAILS: Record<string, ProgramDetail> = {
  "it-foundations": {
    slug: "it-foundations",
    name: "IT & Cybersecurity Foundations",
    tagline: "Start From Zero. Build Toward a Career.",
    audience: "adults",
    duration: "12 weeks",
    format: "Hybrid",
    icon: "certificate",
    heroImage: "/images/future/program-it-pathway.jpg",
    heroDescription:
      "Twelve weeks of hands-on IT training built around work and family. It prepares you to sit for the CompTIA Tech+ exam. You stand inside a working data center, build a portfolio, and get people in your corner. Free for the people in it. Enrollment opens when a cohort is funded. IT is the first track. HVAC, auto, and the trades are next.",
    overview: [
      "IT & Cybersecurity Foundations is the main program inside Career Forward, built on one belief: the fastest way to change a household's future is to put a real career within reach of the adults in it. Right now, that career is IT. The course prepares you to sit for the CompTIA Tech+ exam. You learn how networks run, stand inside a working data center, and see the road from help desk to network and systems engineer laid out in front of you.",
      "Every week brings guest speakers who do this work today, a leadership thread on goals, money, and showing up for the people who count on you, and Travis, an AI mentor we're building. It's free for the people in it. We open enrollment when a cohort is funded, starting with fathers and young people from underserved neighborhoods. IT is only the first track. HVAC, auto and EV, and the skilled trades are coming next.",
      "For a company, this is more than goodwill. It's a way to meet motivated people training in IT, from the neighborhoods you say you want to reach. Sponsor a cohort, send a speaker, or talk with us about hiring people who finish.",
    ],
    atAGlance: {
      duration: "12 weeks",
      format: "Hybrid (in-person labs + online)",
      schedule: "Evenings & Saturdays, built around work and kids",
      examPrep: "Prepares you to sit for the CompTIA Tech+ exam",
      cost: "Free when a cohort opens",
    },
    sponsorCta: true,
    forYou: [
      "You're a mother, a father, or anyone who wants a career, not just a job, and you're ready to show up for it.",
      "You've never worked in tech, and you're the one your family calls when the Wi-Fi goes down.",
      "You need training that fits around a shift and a bedtime, not the other way around.",
      "You want your kids to watch you build something real.",
    ],
    faqs: [
      {
        q: "I've never worked in IT. Am I already behind?",
        a: "You're right on time. We start at zero: no degree, no experience, no jargon. Week one starts with how the internet works, top to bottom.",
      },
      {
        q: "Is it free?",
        a: "Yes. No tuition and no hidden fees for anyone in the class. We open enrollment when a class is funded, starting with fathers and young people from underserved neighborhoods. Join the list and we'll tell you when the next one opens. We're a 501(c)(3) nonprofit.",
      },
      {
        q: "Do you take people with a record?",
        a: "Yes. People with records are welcome in all our adult programs, and we don't ask about it. Some steps outside our classes can have their own rules: a data center may check ID for a visit, and some employers run background checks, so the course helps you ask early and directly.",
      },
      {
        q: "I work full-time. When are classes?",
        a: "Evenings and Saturdays, built around real life. You've got a shift and kids. The schedule bends to you, not the other way around.",
      },
      {
        q: "What do I actually walk away with?",
        a: "Twelve weeks of preparation to sit for the CompTIA Tech+ exam, a portfolio of what you built, interview practice, and time with employers and apprenticeship programs in career week. Plus a crew and mentors who stay in touch after the course ends. Ask us whether the exam fee is covered for your cohort.",
      },
    ],
    curriculumEyebrow: "The Course",
    curriculumTitle: "Plotted week by week,",
    curriculum: [
      {
        week: 1,
        title: "Foundations & Your Path Forward Plan",
        topics: [
          "Orientation: what a real IT career actually looks like",
          "How the internet works, top to bottom",
          "Build your Path Forward Plan with your case worker",
          "Meet Travis, the AI mentor we're building",
        ],
        image: "/images/programs/ff-orientation.jpg",
        imageAlt: "Adults taking notes at tables in an evening class while an instructor draws a diagram on a whiteboard",
      },
      {
        week: 2,
        title: "Computer Hardware",
        topics: [
          "Inside the machine: components and assembly",
          "Peripherals, mobile devices, and storage",
          "The troubleshooting method techs actually use",
          "Leadership thread: goals, habits, and accountability",
        ],
      },
      {
        week: 3,
        title: "Operating Systems",
        topics: [
          "Windows administration, hands-on",
          "Linux and the command line, made simple",
          "Files, users, and permissions",
          "Leadership thread: money talk, financial literacy for your household",
        ],
      },
      {
        week: 4,
        title: "Networking + Guest Speakers",
        topics: [
          "How networks move data (TCP/IP and the OSI model, made simple)",
          "Wi-Fi, switches, and routers",
          "Guest speaker: how they broke into IT",
          "Leadership thread: asking questions like you belong (you do)",
        ],
      },
      {
        week: 5,
        title: "Hands-On Labs",
        topics: [
          "Build and configure a real network",
          "Stand up and share a small server",
          "Break it, fix it, document it",
          "Leadership thread: communication and conflict resolution",
        ],
      },
      {
        week: 6,
        title: "Inside the Data Center",
        topics: [
          "Field trip: where the internet actually lives",
          "Racks, cabling, cooling, and uptime",
          "What the jobs in that building really pay",
          "Leadership thread: showing your kids what work looks like",
        ],
        image: "/images/programs/ff-datacenter.jpg",
        imageAlt: "A guide pointing out cabling to a small group of adults and a teen in an aisle of server racks in a data center",
      },
      {
        week: 7,
        title: "Security & the Cloud",
        topics: [
          "Security fundamentals and staying safe online",
          "Intro to the cloud (AWS and Azure basics)",
          "Where AI fits into the IT job",
          "Leadership thread: being the example your kids study",
        ],
      },
      {
        week: 8,
        title: "Beyond Help Desk",
        topics: [
          "The road: help desk to network engineer to systems engineer",
          "What comes after Tech+ (A+, Network+, and up)",
          "Specializing: security, cloud, or infrastructure",
          "Leadership thread: thinking two moves ahead",
        ],
      },
      {
        week: 9,
        title: "Tech+ Exam Prep I",
        topics: [
          "CompTIA Tech+ deep prep and practice exams",
          "Knock out the topics that scare you",
          "Study crew sessions: nobody preps alone",
          "Leadership thread: handling pressure without passing it down",
        ],
        image: "/images/programs/ff-certprep.jpg",
        imageAlt: "An instructor leaning over a library table to help two adults working on laptops, with coffee cups and note cards on the table",
      },
      {
        week: 10,
        title: "Tech+ Prep II & Portfolio",
        topics: [
          "Practice exams until they stop being scary",
          "Portfolio: document what you can actually do",
          "Mock interviews with industry volunteers",
          "Leadership thread: telling your story with confidence",
        ],
      },
      {
        week: 11,
        title: "Career Launch",
        topics: [
          "Resume and LinkedIn built with AI tools",
          "Meet employers and apprenticeship programs face to face",
          "Negotiation: know your worth, then ask for it",
          "Leadership thread: legacy planning",
        ],
      },
      {
        week: 12,
        title: "Graduation & Beyond",
        topics: [
          "Capstone: present what you built",
          "Graduation ceremony: bring your people, they earned this too",
          "Alumni network and continued mentorship",
          "Your next step, on the calendar before you leave",
        ],
        image: "/images/programs/ff-graduation.jpg",
        imageAlt: "An instructor pointing to a network diagram on a projector screen while a room of adults, one with a toddler on her lap, watches from folding chairs",
      },
    ],
    deliverables: [
      {
        icon: "certificate",
        title: "CompTIA Tech+ Exam Prep",
        description:
          "Practice exams and a study crew that prepare you to sit for the CompTIA Tech+ exam. Ask us whether the exam fee is covered for your cohort.",
      },
      {
        icon: "route",
        title: "Path Forward Plan",
        description:
          "A personal roadmap covering career, family, and finances, built with your case worker.",
      },
      {
        icon: "crew",
        title: "A Crew for Life",
        description:
          "Your cohort, our alumni network, guest speakers who take your calls, and mentors who've walked the same road.",
      },
      {
        icon: "briefcase",
        title: "Job-Ready Portfolio",
        description:
          "Resume, interview reps, and time with employers and apprenticeship programs.",
      },
    ],
  },

  "networking-live": {
    slug: "networking-live",
    name: "Networking Live",
    tagline: "Build It. Then Watch It Work.",
    audience: "adults",
    duration: "Half-day",
    format: "Hands-On + Field Trip",
    icon: "network",
    heroImage: "/images/programs/ff-event-networking.jpg",
    heroDescription:
      "A hands-on day where adults learn how networks really work, build a live demo rig that sends video over ethernet until every screen lights up in sync, then head to Cosm in Inglewood to see that exact skill powering one of the wildest LED screens on earth.",
    overview: [
      "Networking Live turns a lunch into a launchpad. Over a meal, you learn the real fundamentals: what an IP address is, what a router actually does, and how data moves across ethernet and fiber. No jargon, no lecture. Just the stuff that runs the modern world, explained like you belong in the room, because you do.",
      "Then it gets physical. With mentors from the field, each person builds and tests a working network, wiring up a live demo rig that pushes video over ethernet across displays until they all move as one. From there, we roll to Cosm in Inglewood for a behind-the-scenes look at how a massive LED dome is run, and everyone sees the exact skill they just learned powering it. Suddenly a tech career isn't a far-off idea. It's a room they're standing in.",
    ],
    atAGlance: {
      duration: "Half-day experience",
      format: "Hands-on + field trip",
      schedule: "Scheduled cohorts, evenings & weekends",
      cost: "Free when a cohort opens",
    },
    sponsorCta: true,
    forYou: [
      "You learn best by doing, with your hands on the actual gear.",
      "You've always wondered how the internet and those giant screens really work.",
      "You want a real taste of a tech career before committing to a full course.",
      "You'd show up curious and leave with a skill and a story.",
    ],
    faqs: [
      {
        q: "Do I need any tech background?",
        a: "Not a bit. If you can follow along and use your hands, you'll leave having built a working network. We teach it plain, no jargon.",
      },
      {
        q: "Is it really free, including the Cosm trip?",
        a: "Yes. Lunch, materials, the build, and the field trip are covered for everyone in the group. We open enrollment when a cohort is funded, starting with fathers and young people from underserved neighborhoods. Join the list and we'll tell you when the next one opens.",
      },
      {
        q: "What if I've never touched networking gear?",
        a: "Perfect, that's the whole point. Mentors walk you through every step, and you test your own work before you leave.",
      },
      {
        q: "Where can this lead?",
        a: "Straight into IT & Cybersecurity Foundations if you catch the bug, plus a first look at the jobs and the people who do this for a living.",
      },
    ],
    curriculumEyebrow: "How the Day Flows",
    curriculumTitle: "One day, start to finish,",
    curriculum: [
      {
        phase: "Learn",
        title: "How Networks Really Work",
        topics: [
          "What an IP address is and what a router actually does",
          "Ethernet vs. fiber, and how data really moves",
          "Lunch, fellowship, and zero jargon",
        ],
      },
      {
        phase: "Build",
        title: "Wire Up a Live Rig",
        topics: [
          "Build and test your own network cable",
          "Send video over ethernet across synced displays",
          "Break it, fix it, and prove it works",
        ],
        image: "/images/programs/ff-event-networking.jpg",
        imageAlt:
          "Close-up of hands crimping a connector onto a blue network cable at a workbench, with a spool of cable and a cable tester",
      },
      {
        phase: "See It Live",
        title: "Inside the Cosm Dome",
        topics: [
          "Behind-the-scenes tour at Cosm in Inglewood",
          "See the skill you just learned running a giant LED screen",
          "Meet people who do this for a living",
        ],
      },
    ],
    deliverables: [
      {
        icon: "network",
        title: "A Network You Built",
        description:
          "You wired it, tested it, and watched it carry live video. That's a real skill, in your hands.",
      },
      {
        icon: "compass",
        title: "A Look Inside Cosm",
        description:
          "A behind-the-scenes tour of one of the most advanced screens on earth, and how it's run.",
      },
      {
        icon: "briefcase",
        title: "A Career Connection",
        description:
          "A clear line from what you built to the jobs that pay for it, plus the people who hire for them.",
      },
      {
        icon: "crew",
        title: "A Crew",
        description:
          "A day with mentors and other people who show up, and keep showing up.",
      },
    ],
  },

  "security-path": {
    slug: "security-path",
    name: "The Security Path",
    tagline: "Safety First. Know the Steps.",
    audience: "adults",
    duration: "One-day",
    format: "Firearm Safety Day",
    icon: "bolt",
    heroImage: "/images/programs/ff-event-security.jpg",
    heroDescription:
      "One day of firearm safety with a licensed partner, Swift Security Solutions. You learn safe handling first. Then we walk you through the steps California requires for security work: a BSIS guard card, and a separate firearm permit for armed work.",
    overview: [
      "The Security Path is a one-day introduction for adults curious about security work. It's run with Swift Security Solutions, a licensed partner, and it starts where any professional starts: safety. The four safety rules, safe handling, and range commands come first, with dry practice before anything else.",
      "Then we talk straight about the work. In California, a security guard needs a guard card from the Bureau of Security and Investigative Services (BSIS). Armed work needs a separate firearm permit on top of that. We walk you through what each step involves and where to start. This day is not a guard card or a firearm permit. It shows you the road so you can decide if it's yours.",
    ],
    atAGlance: {
      duration: "One day",
      format: "Firearm safety + career information",
      schedule: "Scheduled cohorts",
      cost: "Free when a cohort opens",
    },
    sponsorCta: true,
    forYou: [
      "You're drawn to work with discipline, structure, and a clear path.",
      "You've thought about security work but never knew where to start.",
      "You want a respectful, safety-first introduction, not a stunt.",
      "You want the real steps laid out before you spend time or money on them.",
    ],
    beforeYouSignUp:
      "If you're on parole or probation, or you have a conviction that limits owning or handling a firearm, check with your officer and with us before you sign up. A California guard card also requires a state background check.",
    faqs: [
      {
        q: "Do I need any experience with firearms?",
        a: "No. The day starts with safety: the four rules, safe handling, and respect, before anything else. Our licensed partner leads every part of it.",
      },
      {
        q: "Will this get me a security job?",
        a: "Not on its own. In California, security work needs a BSIS guard card, and armed work also needs a separate firearm permit. This day introduces those steps and the training each one asks for, so you know what comes next. It doesn't issue either one.",
      },
      {
        q: "Is it free?",
        a: "Yes, and safety gear is included. We open enrollment when a cohort is funded, starting with fathers and young people from underserved neighborhoods. Join the list and we'll tell you when the next one opens.",
      },
      {
        q: "Is there anything I should check before I sign up?",
        a: "Yes. If you're on parole or probation, or you have a conviction that limits owning or handling a firearm, check with your officer and with us before you sign up. And if security work is your goal, a California guard card requires a state background check.",
      },
    ],
    curriculumEyebrow: "How the Day Flows",
    curriculumTitle: "One day, start to finish,",
    curriculum: [
      {
        phase: "Safety First",
        title: "Ground Rules & Respect",
        topics: [
          "Sign in, gear up, and set expectations",
          "The four firearm-safety rules with a licensed instructor",
          "Safe handling and range commands, dry practice first",
        ],
      },
      {
        phase: "The Fundamentals",
        title: "Do It Right",
        topics: [
          "Firearm parts, stance, and safe handling",
          "Supervised, one-on-one coaching",
          "Confidence built the right way",
        ],
        image: "/images/programs/ff-event-security.jpg",
        imageAlt:
          "An instructor at a whiteboard talking to a room of adults seated at tables, with ear protection set out in front of them",
      },
      {
        phase: "What Comes Next",
        title: "The Steps California Requires",
        topics: [
          "What a BSIS guard card is, and the training it takes",
          "Why armed work needs a separate firearm permit",
          "Questions, food, and where to start if you want to go further",
        ],
      },
    ],
    deliverables: [
      {
        icon: "bolt",
        title: "Firearm Safety Basics",
        description:
          "A day of hands-on safety with a licensed partner: the four rules, safe handling, and range commands.",
      },
      {
        icon: "route",
        title: "The Steps, Laid Out",
        description:
          "What California requires for security work, a BSIS guard card plus a separate firearm permit for armed work, and where to start.",
      },
      {
        icon: "crew",
        title: "A Crew",
        description:
          "A day of discipline, respect, and fellowship with people asking the same questions.",
      },
    ],
  },

  "future-tech-lab": {
    slug: "future-tech-lab",
    name: "Future Tech Lab",
    tagline: "Get Your Hands on the Future",
    audience: "youth",
    duration: "8 weeks",
    format: "Hybrid",
    icon: "robot",
    heroImage: "/images/future/pillar-future-tech.jpg",
    heroDescription:
      "Eight weeks of hands-on access to the technology shaping tomorrow: robots you build, AI you direct, designs you print, satellites you track. Plus a field trip inside a real tech company to meet the people who do this for a living. It all ends with a capstone gaming tournament on machines you set up yourself.",
    overview: [
      "Talent is everywhere. Access isn't. Future Tech Lab throws the doors wide open. Over eight weeks, young people get their hands on the tools most kids only ever see on a screen: they build and program robots, direct AI instead of scrolling past it, design and 3D-print their own creations, and track the satellites crossing their own sky.",
      "The heart of it is exposure. We take the whole crew inside a real tech company, one of our sponsors, to see the machines up close and meet the engineers, builders, and creatives who run them. Suddenly a career in tech stops being a far-off idea. It becomes a real person, doing real work, in a room these kids are standing in.",
      "It all builds to a capstone gaming tournament on rigs they set up themselves, with the whole community cheering them on. Free for every young person in it, and proof that this world is theirs to step into.",
    ],
    atAGlance: {
      duration: "8 weeks",
      format: "Hybrid (labs + a tech sponsor site visit)",
      schedule: "After school & Saturdays",
      ageRange: "16+",
      cost: "Free when a cohort opens",
    },
    onlineCourse: TECH_READY_YOUTH_ONLINE,
    sponsorCta: true,
    forYou: [
      "You're a young person curious about how things actually work.",
      "You'd rather build the future than just scroll past it.",
      "You've never had your hands on a robot, an AI, or a 3D printer, until now.",
      "You want to see, up close, that a tech career could be yours.",
    ],
    faqs: [
      {
        q: "Who works with the kids?",
        a: "Forever Forward staff and trained mentors, always supervised. Everyone who works with young people under 18 completes a Live Scan background check and mandated-reporter training before their first session.",
      },
      {
        q: "Does my kid need any experience?",
        a: "None at all. We start from curiosity, and every tool is put in their hands with a mentor right beside them.",
      },
      {
        q: "Is it free?",
        a: "Yes, and there's nothing to buy. We open enrollment when a cohort is funded, starting with young people from underserved neighborhoods. Join the list and we'll tell you when the next one opens.",
      },
      {
        q: "What's the field trip?",
        a: "A real visit inside a tech company, one of our sponsors, to see the machines and meet the people who run them. For a lot of kids, that's the moment it clicks.",
      },
      {
        q: "What age is this for?",
        a: "Ages 16 and up, after school and Saturdays, so it fits around school. Ages 13 to 15 can get on the list for the next class of Tech Ready Youth, our free online course.",
      },
    ],
    eventsEyebrow: "The Experiences",
    eventsTitle: "Every week, a new piece of the future in their hands.",
    eventsIntro:
      "Future Tech Lab is a program of experiences, each one built to spark curiosity and prove that this world belongs to them too. Innovation you can touch, encouragement at every step.",
    events: [
      {
        name: "Inside a Tech Company",
        kind: "Field Trip",
        description:
          "Go behind the scenes at a real tech sponsor, see the machines up close, and meet the engineers and creatives who do this for a living.",
        icon: "briefcase",
        flagship: true,
        image: "/images/programs/try-facility.jpg",
        imageAlt:
          "An empty classroom set up with closed laptops on the tables, a small network rack, and a network diagram on the whiteboard",
      },
      {
        name: "Build-a-Bot Robotics",
        kind: "Hands-On Lab",
        description:
          "Assemble and program a robot with your crew, then watch your own code make it move.",
        icon: "robot",
      },
      {
        name: "Direct the AI Studio",
        kind: "Creative Lab",
        description:
          "Stop scrolling past AI and start steering it, building real projects in your own words.",
        icon: "chip",
      },
      {
        name: "Design & Print Shop",
        kind: "Maker Lab",
        description:
          "Turn an idea in your head into something you can hold, printed on real 3D machines.",
        icon: "printer3d",
      },
      {
        name: "Satellite Night",
        kind: "Field Experience",
        description:
          "Track live satellites crossing your own sky and see how space internet reaches neighborhoods like ours.",
        icon: "satellite",
      },
      {
        name: "Capstone Gaming Tournament",
        kind: "Community Event",
        description:
          "Set up the rigs, run the network, then compete with the whole community cheering you on.",
        icon: "trophy",
      },
    ],
    curriculumEyebrow: "The 8-Week Journey",
    curriculumTitle: "Eight weeks of hands on the future,",
    curriculum: [
      {
        week: 1,
        title: "Welcome to the Future",
        topics: [
          "Tour of the tech: robots, printers, AI, and orbit",
          "How the technology around you actually works",
          "Set what you want to explore over 8 weeks",
        ],
      },
      {
        week: 2,
        title: "Hardware, Opened Up",
        topics: [
          "Tear down and rebuild a PC",
          "Components, from silicon to screen",
          "See how the machines are really put together",
        ],
      },
      {
        week: 3,
        title: "Robotics",
        topics: [
          "Assemble and program your team's robot",
          "Sensors, motors, and logic",
          "First autonomous run",
        ],
        image: "/images/programs/try-robotics.jpg",
        imageAlt: "Two people's hands wiring a small wheeled robot with a circuit board on a workbench, with screwdrivers and a box of parts beside it",
      },
      {
        week: 4,
        title: "AI as a Tool, Not a Toy",
        topics: [
          "Direct AI to do real work, in your own words",
          "Build a project with AI as your assistant",
          "See where AI shows up in real jobs",
        ],
      },
      {
        week: 5,
        title: "3D Printing & Design",
        topics: [
          "Design in CAD, print on Bambu Lab machines",
          "Iterate: fail fast, print again",
          "Turn an idea in your head into something you can hold",
        ],
        image: "/images/programs/try-3dprint.jpg",
        imageAlt: "An older man watching a 3D printer print an orange part in a workshop, with other adults working at benches behind him",
      },
      {
        week: 6,
        title: "Inside a Tech Company",
        topics: [
          "Field trip behind the scenes at a tech sponsor's facility",
          "See the real machines up close, and how they're used",
          "Meet the engineers and creatives, and the jobs they do",
        ],
        image: "/images/programs/try-facility.jpg",
        imageAlt: "An empty classroom set up with closed laptops on the tables, a small network rack, and a network diagram on the whiteboard",
      },
      {
        week: 7,
        title: "The Sky Above Us",
        topics: [
          "Networking fundamentals, hands-on",
          "Low Earth orbit: track live satellites overhead",
          "How space internet reaches places like ours",
        ],
        image: "/images/programs/try-satellite.jpg",
        imageAlt: "Teenagers and an adult holding a star chart, gathered on a rooftop at dusk around a laptop and a small satellite dish on a tripod",
      },
      {
        week: 8,
        title: "Capstone Gaming Tournament",
        topics: [
          "Configure the rigs, run the network",
          "Tournament day, community invited",
          "Celebrate the crew and what comes next",
        ],
        image: "/images/programs/try-tournament.jpg",
        imageAlt: "Rows of teens in headsets playing on laptops while a crowd cheers beside a big projected game screen",
      },
    ],
    deliverables: [
      {
        icon: "robot",
        title: "Projects You Built",
        description:
          "A robot your team programmed, parts you printed, and an AI project with your name on it.",
      },
      {
        icon: "briefcase",
        title: "A Look Inside the Industry",
        description:
          "A field trip through a real tech company, face to face with the people who build tomorrow.",
      },
      {
        icon: "trophy",
        title: "Capstone Tournament",
        description:
          "A community gaming event you help produce, then compete in.",
      },
      {
        icon: "compass",
        title: "A Wider Sense of What's Possible",
        description:
          "Hands-on exposure to the tools, fields, and careers most kids never get to touch.",
      },
    ],
  },

  "stories-from-my-future": {
    slug: "stories-from-my-future",
    name: "Stories from My Future",
    tagline: "Dream it. Write it. Hold it.",
    audience: "kids",
    duration: "Workshop",
    format: "In-person",
    icon: "spark",
    heroImage: "/images/programs/sfmf-figure.jpg",
    heroDescription:
      "A creative writing adventure where kids become authors. With a mentor in their corner, they dream up a hero, build a whole story with an AI writing partner, then draw their character and watch it become a 3D-printed figure to take home, along with their finished digital story.",
    overview: [
      "Stories from My Future is a guided creative writing experience for kids. It starts with the basics: what a story even is, what makes a hero, and how a journey unfolds. A mentor is right beside them the whole way, there to encourage, spark ideas, and show them how each tool works.",
      "From there, every kid invents their own main character and dreams up the adventure. They team up with AI writing agents to shape the full story in their own words, draw their hero by hand, and use AI to turn that drawing into a 3D-printed figure. They walk out with a story they wrote and a character they can hold.",
    ],
    atAGlance: {
      duration: "Guided workshop",
      format: "In-person, mentor-led",
      schedule: "Weekends, year-round",
      ageRange: "Ages 6–12",
      cost: "Free at community events",
    },
    forYou: [
      "Your kid dreams up whole worlds and loves to draw.",
      "You want screen time that creates something instead of just filling time.",
      "You'd love for your child to hold something they imagined.",
      "You believe every kid has a story worth telling.",
    ],
    faqs: [
      {
        q: "Who works with the kids?",
        a: "Forever Forward staff and trained mentors, always supervised. Everyone who works with young people under 18 completes a Live Scan background check and mandated-reporter training before their first session.",
      },
      {
        q: "What ages is this for?",
        a: "Ages 6 to 12. Mentors meet each kid where they are, from first-time writers to little authors who never stop.",
      },
      {
        q: "Does my child need to be a strong reader or writer?",
        a: "Not at all. We start with imagination. The AI partner and mentor help shape it into a full story in their own words.",
      },
      {
        q: "What do they take home?",
        a: "Their finished digital story and a 3D-printed figure of the hero they drew. Something they made, start to finish.",
      },
      {
        q: "Is it free?",
        a: "Free at our community events. Private or group sessions can be arranged too: ask us and we'll talk it through with you.",
      },
    ],
    curriculum: [
      {
        phase: "Imagine",
        title: "What Makes a Story",
        topics: [
          "Meet your mentor and warm up your imagination",
          "What every story needs: a hero, a want, a journey",
          "Read, react, and dream up ideas out loud",
        ],
        image: "/images/programs/sfmf-mentor.jpg",
        imageAlt: "A woman reading a picture book aloud to four kids sitting on a rug in a library corner",
      },
      {
        phase: "Invent",
        title: "Meet Your Hero",
        topics: [
          "Dream up your main character: name, look, and mission",
          "Draw your hero by hand, exactly how you see them",
          "Decide what adventure they're headed into",
        ],
        image: "/images/programs/sfmf-character.jpg",
        imageAlt: "A child coloring a drawing of a caped superhero with colored pencils at a classroom desk",
      },
      {
        phase: "Write",
        title: "Build the Journey",
        topics: [
          "Team up with an AI writing partner, in your own words",
          "Shape the story scene by scene, start to finish",
          "Revise it until it sounds like you",
        ],
        image: "/images/programs/sfmf-aistory.jpg",
        imageAlt: "A child and an older woman looking together at a laptop that shows a cartoon hero flying over a city",
      },
      {
        phase: "Create",
        title: "From Drawing to Figure",
        topics: [
          "AI turns your character drawing into a 3D model",
          "Watch the printer bring your hero to life",
          "Take home your figure and your finished digital story",
        ],
        image: "/images/programs/sfmf-figure.jpg",
        imageAlt: "A child holding an orange 3D-printed figure beside a colored drawing of the same hero, with a 3D printer on the table behind",
      },
    ],
    deliverables: [
      {
        icon: "book",
        title: "A Story of Your Own",
        description: "A finished digital story you wrote yourself, with an AI partner helping at every step.",
      },
      {
        icon: "printer3d",
        title: "A 3D-Printed Hero",
        description: "The character you dreamed up and drew, printed into a figure you take home and keep.",
      },
      {
        icon: "spark",
        title: "Storyteller Skills",
        description: "You learn what a story is, how to build one, and how to make the tools work for you.",
      },
      {
        icon: "compass",
        title: "The Confidence to Create",
        description: "You carried an idea from your head all the way to something you can hold.",
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // Father Forward — the fathers track inside Career Forward.
  // ---------------------------------------------------------------------------
  "father-forward": {
    slug: "father-forward",
    name: "Father Forward",
    tagline: "Career. Leadership. Brotherhood.",
    audience: "fathers",
    duration: "Ongoing",
    format: "Fathers Track",
    icon: "crew",
    heroImage: "/images/programs/ff-graduation.jpg",
    heroDescription:
      "The fathers track inside Career Forward. The same Career Forward training, plus a brotherhood of dads, mentors who have walked the road, and a leadership thread on money, goals, and showing up for your kids. Free for the fathers in it. Enrollment opens when a cohort is funded.",
    overview: [
      "Father Forward is where it all started, and it's still close to our heart. The idea is simple: when a father moves forward, his whole family moves with him. So fathers in Career Forward can join a track built just for them.",
      "You take the same training everyone does, starting with IT & Cybersecurity Foundations, plus hands-on days like Networking Live. Around it, you get a crew of dads who keep each other accountable, mentors who answer the phone, and monthly sessions on money, goals, communication, and leading at home. Your kids get a front-row seat when you finish.",
      "For a company, this is a way to meet motivated fathers who are training for something bigger than themselves. Sponsor the cohort, send a speaker, or talk with us about hiring people who finish.",
    ],
    atAGlance: {
      duration: "Ongoing, alongside your training",
      format: "Cohort + monthly brotherhood sessions",
      schedule: "Evenings & Saturdays, built around work and kids",
      cost: "Free when a cohort opens",
    },
    onlineCourse: FATHER_FORWARD_PROJECT,
    sponsorCta: true,
    forYou: [
      "You're a father who wants a career, not just a job, and you're ready to show up for it.",
      "You want other dads in your corner while you do it.",
      "You want your kids to watch you build something real.",
      "You're ready to grow as a leader at home and at work.",
    ],
    faqs: [
      {
        q: "Is this a separate program from Career Forward?",
        a: "It's a track inside it. You take the same training, and you also get the brotherhood, mentorship, and leadership sessions built for fathers.",
      },
      {
        q: "Do I need to pick a training program first?",
        a: "Most fathers start with IT & Cybersecurity Foundations. We'll help you choose on your first call.",
      },
      {
        q: "Is it free?",
        a: "Yes. No tuition and no hidden fees for anyone in the track. We open enrollment when a class is funded, starting with fathers and young people from underserved neighborhoods. Join the list and we'll tell you when the next one opens.",
      },
      {
        q: "Do you take people with a record?",
        a: "Yes. People with records are welcome in all our adult programs, and we don't ask about it. Some steps outside our classes can have their own rules: a data center may check ID for a visit, and some employers run background checks, so the course helps you ask early and directly.",
      },
      {
        q: "Can I start before a cohort begins?",
        a: "Yes. The Father Forward Project is a free course in our Learning Network. Get on the list for the next class, and take it on your own time or with one of our instructors: the same course, with more time together and, when one is arranged for the class, a visit to a real data center.",
      },
      {
        q: "Can my kids be part of it?",
        a: "Yes. Graduations, Making Moments events, and family days are built to include them. They earned it too.",
      },
    ],
    curriculumEyebrow: "How the Track Works",
    curriculumTitle: "One step at a time,",
    curriculum: [
      {
        phase: "Join the Crew",
        title: "Your Path Forward Plan",
        topics: [
          "Meet your cohort and your mentor",
          "Build a personal plan for career, family, and money",
          "Choose your Career Forward training program",
        ],
        image: "/images/programs/ff-orientation.jpg",
        imageAlt: "Adults taking notes at tables in an evening class while an instructor draws a diagram on a whiteboard",
      },
      {
        phase: "Train",
        title: "Earn the Skill",
        topics: [
          "Complete your training alongside other dads",
          "Study crew sessions so nobody preps alone",
          "Hands-on labs and field trips",
        ],
      },
      {
        phase: "Lead",
        title: "Grow at Home and at Work",
        topics: [
          "Money talk: budgeting, credit, and building for your family",
          "Communication and handling pressure without passing it down",
          "Being the example your kids study",
        ],
      },
      {
        phase: "Launch",
        title: "Career Launch & Graduation",
        topics: [
          "Resume, interviews, and introductions to employers",
          "Graduation with your family in the front row",
          "Alumni brotherhood that keeps showing up",
        ],
        image: "/images/programs/ff-graduation.jpg",
        imageAlt: "An instructor pointing to a network diagram on a projector screen while a room of adults, one with a toddler on her lap, watches from folding chairs",
      },
    ],
    deliverables: [
      {
        icon: "certificate",
        title: "Tech+ Exam Prep",
        description:
          "In IT & Cybersecurity Foundations, the same preparation to sit for the CompTIA Tech+ exam as everyone else in the course.",
      },
      {
        icon: "route",
        title: "Path Forward Plan",
        description: "A personal roadmap for career, family, and finances, built with your mentor.",
      },
      {
        icon: "crew",
        title: "A Brotherhood",
        description: "A cohort and alumni network of dads who keep each other accountable.",
      },
      {
        icon: "compass",
        title: "Leadership",
        description: "Practical tools for leading at home and at work.",
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // Future Tech Sessions — community introductions to tomorrow's technology.
  // ---------------------------------------------------------------------------
  "future-tech-sessions": {
    slug: "future-tech-sessions",
    name: "Future Tech Sessions",
    tagline: "The Future, Explained in Your Neighborhood.",
    audience: "everyone",
    duration: "90 minutes",
    format: "In-person, community sites",
    icon: "rocket",
    heroImage: "/images/community/future-tech-sessions.jpg",
    heroDescription:
      "Free, hands-on introductions to the technology shaping tomorrow, held at churches, community centers, schools, and partner sites. AI, robots, 3D printing, satellites, future storage, and the phones and networks you already use. Plain language, real tools, and a clear next step.",
    overview: [
      "New technology has a way of arriving everywhere except our neighborhoods, and when it finally shows up, nobody explains it. Future Tech Sessions fix that. We bring the tools to you, set them on the table, and show you exactly how they work.",
      "Each session is ninety minutes and built the same way: see it, try it, use it. You'll watch a live demo, get your own hands on it, and leave with something practical you can do at home that night. No experience needed, no jargon, and no question is too basic.",
      "Organizations can host a session for their members, congregation, or staff. Tell us your audience and we'll bring the gear and the people.",
    ],
    atAGlance: {
      duration: "90 minutes per session",
      format: "Hands-on, at community sites",
      schedule: "Evenings & weekends, rotating locations",
      ageRange: "All ages (kids with an adult)",
      cost: "Free",
    },
    sponsorCta: true,
    hostCta: {
      label: "Host a session",
      text: "Bring a Future Tech Session to your church, school, library or center. We bring the gear and run it; you bring the room and your people.",
      href: "/get-involved/partner?interest=session#partner-form",
    },
    forYou: [
      "You've heard about AI and robots but nobody's ever shown you how they work.",
      "You learn best when you can touch it and try it.",
      "You want to keep up with the world your kids and grandkids are growing up in.",
      "You run an organization and want your people to see what's possible.",
    ],
    faqs: [
      {
        q: "Do I need any tech experience?",
        a: "None. Sessions are built for people who are brand new. If you can use a phone, you can do this.",
      },
      {
        q: "What does it cost?",
        a: "Nothing. Sessions are free, and we bring all the equipment.",
      },
      {
        q: "Where are they held?",
        a: "At churches, community centers, schools, libraries, and partner sites across Greater Los Angeles. Request one and we'll tell you the next one near you.",
      },
      {
        q: "Can my organization host one?",
        a: "Yes. Tell us who your audience is and which topics matter most, and we'll build a session for them.",
      },
    ],
    eventsEyebrow: "The Sessions",
    eventsTitle: "Pick a topic. Get your hands on it.",
    eventsIntro:
      "Every session is hands-on and plain-language. Come to one, or come to all of them.",
    events: [
      {
        name: "Satellites & the Internet Overhead",
        kind: "Space Session",
        description:
          "Track live satellites crossing your own sky and see how rockets and low-Earth-orbit networks are bringing internet to places cables never reached.",
        icon: "satellite",
        flagship: true,
        image: "/images/community/orbit-night.jpg",
        imageAlt: "A man pointing at the evening sky while a child looks through a telescope, with neighbors gathered on a street lined with palm trees",
      },
      {
        name: "AI for Everyday Life",
        kind: "AI Session",
        description: "Use AI to write a letter, plan a budget, research a question, and spot what it gets wrong.",
        icon: "chip",
      },
      {
        name: "Robots Up Close",
        kind: "Robotics Session",
        description: "Meet real robots, see how sensors and code make them move, and program one yourself.",
        icon: "robot",
      },
      {
        name: "Print Your Idea",
        kind: "3D Printing Session",
        description: "Design a simple object on a screen and watch a 3D printer make it real.",
        icon: "printer3d",
      },
      {
        name: "Where Data Lives",
        kind: "Future Storage Session",
        description: "The cloud, your photos, and the new ways the world will store information for centuries.",
        icon: "blocks",
      },
      {
        name: "Your Phone & Home, Secured",
        kind: "Everyday Tech Session",
        description: "Lock down your phone, fix your Wi-Fi, avoid scams, and set up a smarter home.",
        icon: "network",
      },
    ],
    curriculumEyebrow: "How a Session Works",
    curriculumTitle: "Ninety minutes, start to finish,",
    curriculum: [
      {
        phase: "See It",
        title: "A Live Demo",
        topics: ["Watch the technology in action", "Learn what it is in plain language", "Ask anything"],
      },
      {
        phase: "Try It",
        title: "Hands On",
        topics: ["Get the tools in your own hands", "Mentors at every table", "Mistakes welcome"],
        image: "/images/community/future-tech-sessions.jpg",
        imageAlt: "A presenter pointing to a drawing of a satellite on a projector screen while a room of adults and kids listens from folding chairs",
      },
      {
        phase: "Use It",
        title: "Something for Tonight",
        topics: ["A practical way to use it at home", "A take-home guide", "Free tools to keep exploring"],
      },
      {
        phase: "Go Deeper",
        title: "Your Next Step",
        topics: [
          "Free courses in the Learning Network",
          "Career Forward training for adults",
          "Future Tech Lab for young people",
        ],
      },
    ],
    deliverables: [
      {
        icon: "spark",
        title: "Hands-On Time",
        description: "Real tools in your hands, not a slideshow.",
      },
      {
        icon: "book",
        title: "Plain-Language Understanding",
        description: "Know what it is, how it works, and why it matters to you.",
      },
      {
        icon: "route",
        title: "A Take-Home Guide",
        description: "Something practical you can do the same night.",
      },
      {
        icon: "rocket",
        title: "A Next Step",
        description: "A clear path into courses, training, or the lab.",
      },
    ],
  },
};

export function getProgramBySlug(slug: string): ProgramDetail | undefined {
  return PROGRAM_DETAILS[slug];
}

export function getAllProgramSlugs(): string[] {
  return Object.keys(PROGRAM_DETAILS);
}
