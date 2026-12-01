// The five places on the home page's neighborhood painting. Each one is a
// thing Forever Forward does. `pin` is where its button sits and `spot` is the
// middle of the building, both as fractions of the painting's width and height
// (art/block/masters, 2688 x 1152). The numbers match the numbered rows
// further down the home page.

export interface BlockPlace {
  id: "learn" | "train" | "explore" | "help" | "gather";
  n: number;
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
    name: "Learn, free",
    label: "Learn",
    who: "Anyone 13 and up, from home, at your own pace.",
    line: "Free online courses with hands-on 3D labs: take apart a computer, follow a signal into space, spot a scam, build with AI.",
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
    name: "Train for a career",
    label: "Train",
    who: "Mothers, fathers and anyone ready for a better-paying job.",
    line: "Hands-on IT training that prepares you to sit for the CompTIA Tech+ exam, built around work and family.",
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
    name: "Explore what's next",
    label: "Explore",
    who: "Every age. No experience needed.",
    line: "AI, robots, 3D printing and satellites, brought into the neighborhood and explained in plain words.",
    links: [{ href: "/programs/future-tech", label: "See Future Tech" }],
    building: "A community data center with a dish on the roof",
    pin: { x: 0.548, y: 0.45 },
    spot: { x: 0.52, y: 0.66 },
  },
  {
    id: "help",
    n: 4,
    name: "Get tech help",
    label: "Tech help",
    who: "Nonprofits, churches, schools and small businesses.",
    line: "Bring us one task that eats your week. We build the fix with your team, often with AI, and leave you able to run it.",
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
    name: "Gather",
    label: "Gather",
    who: "Families, grown folks and the whole neighborhood.",
    line: "Free movie nights with dinner, outings and takeovers of the fun spots. Strong communities are built in moments.",
    links: [{ href: "/events", label: "See upcoming events" }],
    building: "A pocket park with an outdoor movie screen",
    pin: { x: 0.932, y: 0.47 },
    spot: { x: 0.932, y: 0.6 },
  },
];
