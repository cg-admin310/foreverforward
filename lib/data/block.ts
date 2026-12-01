// The five lit places on the home page's neighborhood block. Each one is a
// thing Forever Forward does. `roof` is where the place's signal leaves the
// building and `relay` is the satellite it reaches, both in the drawing's
// 1200 x 520 coordinates. The numbers match the numbered rows further down
// the home page.

export interface BlockPlace {
  id: "learn" | "train" | "explore" | "help" | "gather";
  n: number;
  name: string;
  /** Short label on the map. */
  label: string;
  who: string;
  line: string;
  links: { href: string; label: string }[];
  roof: { x: number; y: number };
  relay: { x: number; y: number };
}

export const BLOCK: BlockPlace[] = [
  {
    id: "learn",
    n: 1,
    name: "Learn, free",
    label: "Learn",
    who: "Anyone 13 and up, at your own pace.",
    line: "Free online courses with hands-on 3D labs: take apart a computer, follow a signal into space, spot a scam, build with AI.",
    links: [
      { href: "/network", label: "Start a free course" },
      { href: "/programs/tech-ready-youth", label: "Programs for kids and teens" },
    ],
    roof: { x: 186, y: 262 },
    relay: { x: 250, y: 92 },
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
    roof: { x: 410, y: 202 },
    relay: { x: 470, y: 58 },
  },
  {
    id: "explore",
    n: 3,
    name: "Explore what's next",
    label: "Explore",
    who: "Every age. No experience needed.",
    line: "AI, robots, 3D printing and satellites, brought into the neighborhood and explained in plain words.",
    links: [{ href: "/programs/future-tech", label: "See Future Tech" }],
    roof: { x: 652, y: 258 },
    relay: { x: 690, y: 70 },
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
    roof: { x: 856, y: 236 },
    relay: { x: 900, y: 84 },
  },
  {
    id: "gather",
    n: 5,
    name: "Gather",
    label: "Gather",
    who: "Families, grown folks and the whole neighborhood.",
    line: "Free movie nights with dinner, outings and takeovers of the fun spots. Strong communities are built in moments.",
    links: [{ href: "/events", label: "See upcoming events" }],
    roof: { x: 1062, y: 298 },
    relay: { x: 1090, y: 110 },
  },
];
