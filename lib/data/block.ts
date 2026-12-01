// The five places on the home page's neighborhood painting. Each one is a
// thing Forever Forward does. `pin` is where its button sits and `spot` is the
// middle of the building, both as fractions of the painting's width and height
// (art/block/masters, 2688 x 1152). The numbers match the numbered rows
// further down the home page.

export interface BlockPlace {
  id: "learn" | "train" | "explore" | "help" | "gather";
  n: number;
  /** The headline for this place, in the panel and the cards below the block. */
  name: string;
  /** Short label on the map. */
  label: string;
  who: string;
  line: string;
  links: { href: string; label: string }[];
  /** What the building is in the painting. */
  building: string;
  pin: { x: number; y: number };
  spot: { x: number; y: number };
}

export const BLOCK: BlockPlace[] = [
  {
    id: "learn",
    n: 1,
    name: "Start learning from home",
    label: "Learn",
    who: "Free online courses for anyone 13 and up. Go at your own pace.",
    line: "Short courses you can take on a phone or laptop, each with a hands-on lab: open up a computer, follow a signal to a satellite, catch a scam before it catches you, and put AI to work.",
    links: [
      { href: "/network", label: "Start a free course" },
      { href: "/programs/tech-ready-youth", label: "Programs for kids and teens" },
    ],
    building: "A bungalow home with a solar roof and a garden",
    pin: { x: 0.132, y: 0.47 },
    spot: { x: 0.132, y: 0.64 },
  },
  {
    id: "train",
    n: 2,
    name: "Train for a better-paying tech job",
    label: "Train",
    who: "Moms, dads and anyone ready for a career that pays.",
    line: "Twelve weeks of hands-on IT training on evenings and Saturdays, built around your shift and your kids. You finish ready to sit for the CompTIA Tech+ exam. Free for people who qualify, with a track just for fathers.",
    links: [
      { href: "/programs/career-forward", label: "See career training" },
      { href: "/programs/father-forward", label: "The fathers' track" },
    ],
    building: "A four-story training center with hanging gardens",
    pin: { x: 0.314, y: 0.19 },
    spot: { x: 0.314, y: 0.5 },
  },
  {
    id: "explore",
    n: 3,
    name: "Get your hands on what's next",
    label: "Explore",
    who: "Every age. No experience needed.",
    line: "Robots, 3D printers, AI and satellites, brought to the neighborhood so you can touch them, try them and ask anything. Teens 16 and up can go deeper in the eight-week Future Tech Lab.",
    links: [{ href: "/programs/future-tech", label: "See Future Tech" }],
    building: "A community data center with a dish on the roof",
    pin: { x: 0.548, y: 0.45 },
    spot: { x: 0.52, y: 0.66 },
  },
  {
    id: "help",
    n: 4,
    name: "Tech help for the places we count on",
    label: "Tech help",
    who: "Nonprofits, churches, schools and small businesses.",
    line: "Bring us the one task that eats your week. We build the fix with your team, often with AI, and we stay with it until you can run it yourselves.",
    links: [
      { href: "/programs/tech-for-organizations", label: "Get tech help" },
      { href: "/our-work", label: "See our work" },
    ],
    building: "An office on a block of shops, by the church",
    pin: { x: 0.735, y: 0.43 },
    spot: { x: 0.735, y: 0.63 },
  },
  {
    id: "gather",
    n: 5,
    name: "Make time for each other",
    label: "Gather",
    who: "Families, grown folks and the whole block.",
    line: "Free movie nights with dinner on us, grown-folks outings, and family days at the fun spots. Strong communities are built one night out at a time.",
    links: [{ href: "/events", label: "See upcoming events" }],
    building: "A pocket park with an outdoor movie screen",
    pin: { x: 0.932, y: 0.47 },
    spot: { x: 0.932, y: 0.6 },
  },
];
