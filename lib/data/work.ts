// What Forever Forward has built and is building, with and for real
// organizations. Each story follows the same shape: the problem, what we did,
// what it changed. Only facts TJ has confirmed go here. No numbers unless they
// are real; no quotes unless the person agreed to be quoted.

export type WorkStatus = "live" | "in-progress" | "starting" | "in-development";

export interface WorkStory {
  slug: string;
  /** Organization name, or a description when the partner isn't named. */
  org: string;
  /** Their public website, when they have one. */
  url?: string;
  /** "partner" = built with or for another organization; "ours" = our own tool. */
  kind: "partner" | "ours";
  where: string;
  /** Who the organization serves, in one line. */
  serves: string;
  problem: string;
  did: string[];
  changed: string;
  status: WorkStatus;
  /** Kinds of work, for grouping. */
  tags: ("website" | "member system" | "AI" | "internal tools" | "programs" | "workshops" | "app")[];
  published: boolean;
}

export const STATUS_LABEL: Record<WorkStatus, string> = {
  live: "Live",
  "in-progress": "In progress",
  starting: "Starting",
  "in-development": "In development",
};

export const WORK: WorkStory[] = [
  {
    slug: "a-new-day-foundation",
    org: "A New Day Foundation",
    url: "https://www.anewdayfoundation.net/",
    kind: "partner",
    where: "Los Angeles",
    serves: "Families and young people in Los Angeles.",
    problem:
      "A growing foundation running programs for kids needed a modern website, a way to keep track of its members, and hands-on technology for the children it serves.",
    did: [
      "Built their website.",
      "Built a member management system behind it.",
      "Designed programs together and led tech workshops for the children.",
    ],
    changed:
      "Their members are managed in one system instead of scattered lists, and their kids get hands-on time with new technology.",
    status: "live",
    tags: ["website", "member system", "programs", "workshops"],
    published: true,
  },
  {
    slug: "eves-garden-of-wellness",
    org: "Eve's Garden of Wellness",
    url: "https://www.evesgardenofwellness.org/",
    kind: "partner",
    where: "Los Angeles",
    serves: "Community sound healing and breathwork for youth and adults in LA.",
    problem:
      "A community wellness organization needed a website that felt like its space, and a way for people to join and stay connected as members.",
    did: ["Built their website.", "Built the membership portal behind it."],
    changed: "People can find the garden, learn what happens there and join as members online.",
    status: "live",
    tags: ["website", "member system"],
    published: true,
  },
  {
    slug: "jadens-place",
    org: "Jaden's Place",
    url: "https://www.jadensplace2014.org/",
    kind: "partner",
    where: "Los Angeles area",
    serves: "Students who need backpacks, supplies, uniforms and shoes so money doesn't hold them back.",
    problem:
      "A nonprofit that gets school essentials to kids needed a clear online home and tools that save its small team time.",
    did: ["Built their website.", "Building AI tools with their team."],
    changed: "Families and donors can see what Jaden's Place does and how to help, in one place.",
    status: "live",
    tags: ["website", "AI"],
    published: true,
  },
  {
    slug: "carson-arts-foundation",
    org: "Carson Arts Foundation",
    url: "https://www.carsonartsfoundation.org/",
    kind: "partner",
    where: "Carson, California",
    serves: "Live jazz, arts education and a stage for artists in Carson.",
    problem:
      "An arts foundation bringing live music and arts education to Carson needed a site that could carry its concerts, its programs and its story.",
    did: ["Built their website.", "Building AI tools with their team."],
    changed: "Residents can find upcoming concerts and programs, and supporters can see why the work matters.",
    status: "live",
    tags: ["website", "AI"],
    published: true,
  },
  {
    slug: "julia-lee-performing-arts-academy",
    org: "Julia Lee Performing Arts Academy",
    kind: "partner",
    where: "Los Angeles area",
    serves: "Young performers and their families.",
    problem: "A performing arts academy wanted its students to learn about the new technology shaping their world.",
    did: ["Built IT programs with the academy that teach children about new and emerging technology."],
    changed: "Students get hands-on time with emerging tech alongside their arts training.",
    status: "live",
    tags: ["programs", "workshops"],
    published: true,
  },
  {
    slug: "data-driven-educators",
    org: "Data Driven Educators",
    url: "https://www.datadrivenedu.com/",
    kind: "partner",
    where: "Riverside, California",
    serves: "Children receiving applied behavior analysis therapy, and their families.",
    problem: "An applied behavior analysis (ABA) clinic needed a new website and internal tools that fit how its team works.",
    did: ["Built their website.", "Built internal tools around how their team works."],
    changed: "Families can find the clinic and what it offers online, and the team works in tools made for them.",
    status: "live",
    tags: ["internal tools", "website"],
    published: true,
  },
  {
    slug: "marigold",
    org: "Marigold",
    url: "https://marigold.4everforward.net/",
    kind: "ours",
    where: "Free, online",
    serves: "Parents of children with an IEP.",
    problem:
      "An IEP is long, technical and written for school staff. Parents are expected to understand it and push for their child anyway.",
    did: [
      "Built a free tool that reads the IEP a parent uploads and explains it in plain language.",
      "It points parents to the programs and supports that fit their child.",
    ],
    changed: "A parent can walk into the next IEP meeting knowing what the plan says and what to ask.",
    status: "live",
    tags: ["AI", "app"],
    published: true,
  },
  {
    slug: "learning-network",
    org: "The Forever Forward Learning Network",
    url: "/network",
    kind: "ours",
    where: "Online, free for learners",
    serves: "Organizations that want to run tech courses with their members, and the learners in them.",
    problem:
      "Community organizations want to teach technology, but don't have courses, instructors' guides or a way to report results to funders.",
    did: [
      "Built a course platform any partner organization can run with its own members, under its own name.",
      "Wrote two courses with hands-on 3D labs (take a laptop apart, fix a network outage, run a data center through a power cut, program a robot), each taught as a class by a trained instructor, and a facilitator course for the people who lead them. Then a third, Press Start, for teens who love games: build the PCs, cable the LAN, set up the stream and run a tournament.",
      "Added classes, attendance, parent consent for teens, facilitator guides and funder-ready outcome reports.",
    ],
    changed: "An organization can go from a first look to a running class without building a thing itself.",
    status: "live",
    tags: ["app", "AI", "programs"],
    published: true,
  },
  {
    slug: "travis",
    org: "Travis",
    url: "/about/travis",
    kind: "ours",
    where: "On this site",
    serves: "Visitors, people in our programs, and the case managers who help them.",
    problem:
      "When someone needs help, the hard part is often finding the right program and getting through to it.",
    did: [
      "Built an AI helper that answers questions on this site about our programs, classes and events.",
      "It helps our case managers look up cases and draft emails and notes. A person approves each one.",
      "Next: a phone line that matches callers to local programs.",
    ],
    changed: "You can ask Travis a question on our main pages today. The phone line isn't live yet.",
    status: "live",
    tags: ["AI"],
    published: true,
  },
  {
    slug: "commonground",
    org: "CommonGround",
    url: "https://www.find-commonground.com/",
    kind: "ours",
    where: "Free to start, online",
    serves: "Parents raising kids across two homes.",
    problem: "Co-parents need one calm place for schedules, messages and shared costs.",
    did: ["Built a co-parenting app that keeps the schedule, messages and shared costs in one place."],
    changed: "Less back-and-forth, fewer missed handoffs, and kids kept out of the middle.",
    status: "live",
    tags: ["app"],
    // Hidden until TJ confirms whether CommonGround is built by Forever Forward
    // or a partner app (the site has said both).
    published: false,
  },
];

export const PUBLISHED_WORK = WORK.filter((w) => w.published);
