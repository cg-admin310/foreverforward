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
  /** The building's box; its windows light up inside it when the place is picked. */
  lights: { x: number; y: number; w: number; h: number };
  /** How the lights come on: from the ground up, left to right, or all at once. */
  reveal: "up" | "across" | "fade";
}

/**
 * File names of the close-ups on the "five ways in" cards (scripts/block/crops.ts).
 * The pictures are cached for a year, so a changed close-up gets a new name.
 */
export const PLACE_CROP: Record<BlockPlace["id"], string> = {
  learn: "place-learn",
  train: "place-train",
  explore: "place-explore",
  help: "place-help",
  gather: "place-gather-screen",
};

/** The outdoor movie screen in the painting (measured by scripts/block/lights.ts). */
export const SCREEN = { x: 0.8791, y: 0.5269, w: 0.096, h: 0.1207 };

/** Story geometry, in fractions of the painting. */
export const STORY = {
  /** The dish on the data center roof, and where its satellite sits when it answers. */
  dish: { x: 0.586, y: 0.503 },
  satellite: { x: 0.7, y: 0.25 },
  /** Homes and buildings the data center's signal reaches. */
  signalTo: [
    { x: 0.13, y: 0.6 },
    { x: 0.31, y: 0.44 },
    { x: 0.745, y: 0.56 },
  ],
  /** The tech help office, and the neighbors its lines reach. */
  office: { x: 0.735, y: 0.6 },
  neighbors: [
    { x: 0.66, y: 0.62 },
    { x: 0.8, y: 0.64 },
    { x: 0.52, y: 0.64 },
    { x: 0.31, y: 0.62 },
  ],
};

export const BLOCK: BlockPlace[] = [
  {
    id: "learn",
    n: 1,
    name: "Learn it in a class",
    label: "Learn",
    who: "Learning Network courses for 13 and up, taught by a real instructor.",
    line: "Classes near you, at Forever Forward or a partner organization, with job simulators built in: open up a computer, follow a signal to a satellite, catch a scam before it catches you, and put AI to work.",
    links: [
      { href: "/network#classes", label: "Find a class" },
      { href: "/network", label: "See the Learning Network" },
    ],
    building: "A bungalow home with a solar roof and a garden",
    pin: { x: 0.132, y: 0.47 },
    spot: { x: 0.132, y: 0.64 },
    lights: { x: 0.04, y: 0.5, w: 0.18, h: 0.3 },
    reveal: "up",
  },
  {
    id: "train",
    n: 2,
    name: "Train for a better-paying tech job",
    label: "Train",
    who: "Moms, dads and anyone ready for a career that pays.",
    line: "The Father Forward Project teaches the tech running your house and your job, and what IT work asks and pays, as a class built around your shift and your kids. Career Forward adds the field trips and the people who hire. HVAC, auto and the trades are next.",
    links: [
      { href: "/network/courses/father-forward-project", label: "The Father Forward Project" },
      { href: "/programs/career-forward", label: "Career Forward events" },
    ],
    building: "A four-story training center with hanging gardens",
    pin: { x: 0.314, y: 0.19 },
    spot: { x: 0.314, y: 0.5 },
    lights: { x: 0.24, y: 0.21, w: 0.165, h: 0.56 },
    reveal: "up",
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
    lights: { x: 0.39, y: 0.42, w: 0.26, h: 0.38 },
    reveal: "fade",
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
    lights: { x: 0.69, y: 0.5, w: 0.15, h: 0.3 },
    reveal: "across",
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
    lights: { x: 0.84, y: 0.55, w: 0.16, h: 0.27 },
    reveal: "fade",
  },
];
