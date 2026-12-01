// The three brand directions shown on the private brand board (/brand-board).
// Nothing here is used by the live site yet. When TJ picks one, its palette,
// type and logo move into the real theme.

import type { PairKind } from "./contrast";

export type DirectionId = "a" | "b" | "c";

export const PALETTE_KEYS = [
  "paper",
  "night",
  "ink",
  "muted",
  "line",
  "brand",
  "brand-soft",
  "signal",
  "ok",
  "warn",
  "danger",
] as const;

export type PaletteKey = (typeof PALETTE_KEYS)[number];
export type Palette = Record<PaletteKey, string>;

/** A text/background (or part/background) pair the direction relies on. */
export interface Pair {
  fg: PaletteKey;
  bg: PaletteKey;
  kind: PairKind;
  use: string;
}

export interface FontChoice {
  /** Family name as Google Fonts lists it. */
  family: string;
  /** CSS variable set by next/font in the board layout (or the root layout). */
  cssVar: string;
  weight: number;
  /** font-stretch for faces with a width axis. */
  stretch?: string;
  /** Display faces only: how headlines are set. */
  transform?: "none" | "uppercase";
  tracking?: string;
  leading?: number;
  why: string;
}

export interface Garment {
  name: string;
  color: string;
}

/** Which palette color plays each part of the sample page section. */
export interface SectionRoles {
  bg: PaletteKey;
  fg: PaletteKey;
  lede: PaletteKey;
  btnBg: PaletteKey;
  btnFg: PaletteKey;
  btn2: PaletteKey;
  stripBg: PaletteKey;
  stripFg: PaletteKey;
  stripDate: PaletteKey;
  focus: PaletteKey;
}

export interface Direction {
  id: DirectionId;
  letter: "A" | "B" | "C";
  name: string;
  /** The direction TJ picked. */
  chosen?: boolean;
  idea: string;
  palette: Palette;
  /** What each color is for, in a few words. */
  paletteNotes: Partial<Record<PaletteKey, string>>;
  pairs: Pair[];
  display: FontChoice;
  body: FontChoice;
  logo: {
    concept: string;
    story: string;
  };
  section: SectionRoles;
  /** Surface the type specimen sits on. */
  specimen: { bg: PaletteKey; fg: PaletteKey; muted: PaletteKey };
  merch: {
    tees: [Garment, Garment];
    caps: [Garment, Garment];
    capStyle: "dad hat" | "snapback";
    beanies: [Garment, Garment];
    beanieStyle: "patch" | "cuff";
  };
  why: string;
  scene: { stage: string; signal: string; note: string };
}

/** Sample dates for the "what's next" strip. Layout content, not a real calendar. */
export const SAMPLE_DATES = [
  { day: "Sat", date: "Jan 10", title: "Future Tech: build and drive a robot" },
  { day: "Tue", date: "Jan 13", title: "Tech+ evening cohort starts" },
  { day: "Sat", date: "Jan 24", title: "Free tech help for local organizations" },
];

export const HEADLINE = "The future belongs to our community.";
export const LEDE =
  "Free tech classes, hands-on Future Tech sessions for every age, and real help for the organizations that hold Greater Los Angeles together.";
export const SPECIMEN_PARAGRAPH =
  "We train adults for careers in IT, put robots, 3D printers and satellites in the hands of kids and grandparents alike, and help local organizations and small businesses get technology that works. Everything starts with showing up for each other.";

export const directions: Direction[] = [
  {
    id: "a",
    letter: "A",
    name: "Breakaway",
    idea: "The black and gold people already know, with one live wire of cyan running through it.",
    palette: {
      paper: "#F4F5F6",
      night: "#121211",
      ink: "#121211",
      muted: "#575B5F",
      line: "#D3D6D9",
      brand: "#EDBE3A",
      "brand-soft": "#E8D48B",
      signal: "#41E0FF",
      ok: "#7BD88F",
      warn: "#FFB547",
      danger: "#FF6B57",
    },
    paletteNotes: {
      paper: "Reading pages",
      night: "Home surface, the ember stage",
      ink: "Text on paper",
      muted: "Secondary text on paper",
      line: "Dividers on paper",
      brand: "Gold: the mark, buttons, big type",
      "brand-soft": "Light gold: text on night",
      signal: "Cyan: what is live or new, on night only",
      ok: "Right, done",
      warn: "Heads up",
      danger: "Wrong, broken",
    },
    pairs: [
      { fg: "ink", bg: "paper", kind: "text", use: "Body text on reading pages" },
      { fg: "muted", bg: "paper", kind: "text", use: "Captions and secondary text" },
      { fg: "paper", bg: "night", kind: "text", use: "Headlines and text on night" },
      { fg: "brand-soft", bg: "night", kind: "text", use: "Lede and secondary text on night" },
      { fg: "brand", bg: "night", kind: "text", use: "Gold type and the gold mark on night" },
      { fg: "night", bg: "brand", kind: "text", use: "Primary button label" },
      { fg: "signal", bg: "night", kind: "text", use: "Live dates, new labels, focus ring" },
      { fg: "night", bg: "signal", kind: "text", use: "Live badge label" },
      { fg: "ok", bg: "night", kind: "ui", use: "Done state" },
      { fg: "warn", bg: "night", kind: "ui", use: "Heads-up state" },
      { fg: "danger", bg: "night", kind: "ui", use: "Error state" },
    ],
    display: {
      family: "Big Shoulders",
      cssVar: "--bb-a-display",
      weight: 900,
      transform: "uppercase",
      tracking: "0.005em",
      leading: 0.9,
      why: "Condensed and industrial, cut for big signage. It is already the Learning Network's display face, so the site and the 3D courses finally speak one language.",
    },
    body: {
      family: "Poppins",
      cssVar: "--font-poppins",
      weight: 400,
      why: "Kept from the pre-rebrand site. An evolution should change what people notice, not everything at once.",
    },
    logo: {
      concept: "A symbol that stands alone: the loop, with one piece breaking out ahead of it.",
      story:
        "The ring is forever: family, block, the people who keep showing up. One piece has broken away and is already moving forward, up and to the right. In basketball a breakaway is the moment one player gets out ahead with open floor in front of them; that is what every class is for. Gold for the loop, cyan for the piece that is live. On a hat it needs no words.",
    },
    section: {
      bg: "night",
      fg: "paper",
      lede: "brand-soft",
      btnBg: "brand",
      btnFg: "night",
      btn2: "paper",
      stripBg: "night",
      stripFg: "paper",
      stripDate: "signal",
      focus: "signal",
    },
    specimen: { bg: "night", fg: "paper", muted: "brand-soft" },
    merch: {
      tees: [
        { name: "Black", color: "#161616" },
        { name: "Heather grey", color: "#BFC1C2" },
      ],
      caps: [
        { name: "Black", color: "#191919" },
        { name: "Stone", color: "#D9D3C4" },
      ],
      capStyle: "dad hat",
      beanies: [
        { name: "Black", color: "#1B1B1B" },
        { name: "Cyan", color: "#3FC9E6" },
      ],
      beanieStyle: "patch",
    },
    why: "Breakaway keeps the trust people already give the black and gold, and swaps the olive for a single electric cyan that only ever means “this is live.” That one rule carries wonder and innovation without turning the site into a light show. Gold stays the voice of the organization; cyan is the spark. It is the least risky move and the fastest to roll out.",
    scene: {
      stage: "#121211",
      signal: "#41E0FF",
      note: "No change to the 3D rules: the ember stage stays, and cyan becomes the signal for every course, with gold kept for selected things and the course badge. The site and the scenes become the same room.",
    },
  },
  {
    id: "b",
    letter: "B",
    name: "Lamplight",
    chosen: true,
    idea: "A porch light left on at night. Deep midnight blue for trust, warm marigold for welcome.",
    palette: {
      paper: "#F5F7FC",
      night: "#0F1E45",
      ink: "#0F1E45",
      muted: "#4A5677",
      line: "#CBD2E3",
      brand: "#F2A93B",
      "brand-soft": "#FDE7C2",
      signal: "#FFC85C",
      ok: "#1D7A4C",
      warn: "#8F5300",
      danger: "#C2362B",
    },
    paletteNotes: {
      paper: "Reading pages, cool white",
      night: "Midnight: headers, footers, covers",
      ink: "Text on paper, same midnight",
      muted: "Secondary text on paper",
      line: "Dividers and table rules",
      brand: "Marigold: buttons, the lamp",
      "brand-soft": "Callouts on paper, text on night",
      signal: "Lamp glow in the 3D scenes",
      ok: "Right, done (on paper)",
      warn: "Heads up (on paper)",
      danger: "Wrong, broken (on paper)",
    },
    pairs: [
      { fg: "ink", bg: "paper", kind: "text", use: "Body text on reading pages" },
      { fg: "muted", bg: "paper", kind: "text", use: "Captions and secondary text" },
      { fg: "paper", bg: "night", kind: "text", use: "Text on midnight bands" },
      { fg: "brand-soft", bg: "night", kind: "text", use: "Secondary text on midnight" },
      { fg: "brand", bg: "night", kind: "text", use: "Dates and links on midnight" },
      { fg: "night", bg: "brand", kind: "text", use: "Marigold button label" },
      { fg: "paper", bg: "ink", kind: "text", use: "Midnight button label" },
      { fg: "ink", bg: "brand-soft", kind: "text", use: "Callout text" },
      { fg: "ok", bg: "paper", kind: "text", use: "Done message" },
      { fg: "warn", bg: "paper", kind: "text", use: "Heads-up message" },
      { fg: "danger", bg: "paper", kind: "text", use: "Error message" },
      { fg: "signal", bg: "night", kind: "ui", use: "Glowing signal on the stage" },
    ],
    display: {
      family: "Archivo",
      cssVar: "--bb-b-display",
      weight: 800,
      stretch: "125%",
      transform: "none",
      tracking: "-0.015em",
      leading: 1.0,
      why: "Archivo at its widest setting: broad, steady shoulders, like lettering cut into a library or a union hall. It pops by width instead of by height.",
    },
    body: {
      family: "Public Sans",
      cssVar: "--bb-b-body",
      weight: 400,
      why: "Made for public-service websites and grant-readable at any size. Plain on purpose.",
    },
    logo: {
      concept: "A custom wordmark: FOR, once, opening into EVER and WARD.",
      story:
        "FOREVER and FORWARD are both seven letters and both start with FOR. The wordmark says FOR once, tall, and lets EVER and WARD stack beside it, so the name reads both ways. A marigold lamp burns in the O. The icon is an F with the same two rows and the lamp at the end of the lower one.",
    },
    section: {
      bg: "paper",
      fg: "ink",
      lede: "muted",
      btnBg: "ink",
      btnFg: "paper",
      btn2: "ink",
      stripBg: "night",
      stripFg: "paper",
      stripDate: "brand",
      focus: "ink",
    },
    specimen: { bg: "paper", fg: "ink", muted: "muted" },
    merch: {
      tees: [
        { name: "Midnight", color: "#14234A" },
        { name: "White", color: "#F7F7F5" },
      ],
      caps: [
        { name: "Midnight", color: "#16254C" },
        { name: "Stone", color: "#DAD5C8" },
      ],
      capStyle: "snapback",
      beanies: [
        { name: "Midnight", color: "#17264D" },
        { name: "Marigold", color: "#E39A33" },
      ],
      beanieStyle: "patch",
    },
    why: "Lamplight is the direction a funder, a school district or a city partner trusts on sight: midnight blue reads as steady and accountable, and the marigold lamp keeps it human and warm. The wordmark does the talking, which is how universities and foundations build recognition. It is calmer than the others; the wonder lives in the 3D scenes rather than on every page.",
    scene: {
      stage: "#0F1E45",
      signal: "#FFC85C",
      note: "The stage moves from near-black to midnight blue, and the glowing signal becomes lamplight. Warm light on a cool stage gives the scenes depth without adding a color.",
    },
  },
  {
    id: "c",
    letter: "C",
    name: "Home Team",
    idea: "A sneaker colorway for a neighborhood: white, asphalt black, infrared and a little sky.",
    palette: {
      paper: "#FFFFFF",
      night: "#1C1915",
      ink: "#1C1915",
      muted: "#5A554E",
      line: "#E3DFD9",
      brand: "#FF4A1C",
      "brand-soft": "#CFE2FF",
      signal: "#FF7A3D",
      ok: "#3DDC97",
      warn: "#FFD23F",
      danger: "#FF5C8A",
    },
    paletteNotes: {
      paper: "Pages are white and bright",
      night: "Asphalt: type, buttons, footer",
      ink: "Text on paper",
      muted: "Secondary text",
      line: "Dividers",
      brand: "Infrared: buttons, big type, the patch",
      "brand-soft": "Sky: blocks behind dates and quotes",
      signal: "Infrared glow in the 3D scenes",
      ok: "Right, done (on asphalt)",
      warn: "Heads up (on asphalt)",
      danger: "Wrong, broken (on asphalt)",
    },
    pairs: [
      { fg: "ink", bg: "paper", kind: "text", use: "Body text" },
      { fg: "muted", bg: "paper", kind: "text", use: "Captions and secondary text" },
      { fg: "brand", bg: "paper", kind: "large", use: "Infrared display type, 32px and up only" },
      { fg: "night", bg: "brand", kind: "text", use: "Infrared button label" },
      { fg: "paper", bg: "night", kind: "text", use: "Asphalt button label, footer" },
      { fg: "brand", bg: "night", kind: "text", use: "Infrared type on asphalt" },
      { fg: "ink", bg: "brand-soft", kind: "text", use: "Text on sky blocks" },
      { fg: "signal", bg: "night", kind: "ui", use: "Glowing signal on the stage" },
      { fg: "ok", bg: "night", kind: "ui", use: "Done state" },
      { fg: "warn", bg: "night", kind: "ui", use: "Heads-up state" },
      { fg: "danger", bg: "night", kind: "ui", use: "Error state" },
    ],
    display: {
      family: "Unbounded",
      cssVar: "--bb-c-display",
      weight: 800,
      transform: "none",
      tracking: "-0.02em",
      leading: 1.02,
      why: "Wide, round-shouldered and a little sci-fi. Loud enough for the back of a hoodie, friendly enough for a nine-year-old.",
    },
    body: {
      family: "Rethink Sans",
      cssVar: "--bb-c-body",
      weight: 400,
      why: "A clear, open text face with a bit of bounce, so long paragraphs stay easy next to a loud headline.",
    },
    logo: {
      concept: "A monogram patch: 4F, the way 4everforward.net already spells it.",
      story:
        "The 4's crossbar runs straight through and becomes the F's arm, and its top becomes the F's flag, so the two characters share one stem. Cut like varsity felt, leaning forward, set in a round patch. It is built for chenille, hats and beanie cuffs first, and screens second.",
    },
    section: {
      bg: "paper",
      fg: "ink",
      lede: "muted",
      btnBg: "brand",
      btnFg: "night",
      btn2: "night",
      stripBg: "brand-soft",
      stripFg: "ink",
      stripDate: "ink",
      focus: "night",
    },
    specimen: { bg: "paper", fg: "ink", muted: "muted" },
    merch: {
      tees: [
        { name: "White", color: "#F6F6F4" },
        { name: "Infrared", color: "#F2471D" },
      ],
      caps: [
        { name: "Black", color: "#1A1A1A" },
        { name: "Sky", color: "#BFD7F7" },
      ],
      capStyle: "snapback",
      beanies: [
        { name: "Infrared", color: "#EE4620" },
        { name: "Black", color: "#1D1D1D" },
      ],
      beanieStyle: "cuff",
    },
    why: "Home Team is the loudest and youngest of the three: it looks like something you would line up for, which is the point when the goal is getting teenagers and their parents through the door. White pages keep it light and readable, and infrared does the shouting so nothing else has to. The patch turns supporters into a team you can see across a parking lot. It asks the most of the photos and the merch to carry it.",
    scene: {
      stage: "#1C1915",
      signal: "#FF7A3D",
      note: "Scenes move to a warm asphalt stage with an infrared glow, like a court at dusk. Sky blue stays on the page and never glows.",
    },
  },
];

export function getDirection(id: DirectionId): Direction {
  const d = directions.find((x) => x.id === id);
  if (!d) throw new Error(`Unknown direction ${id}`);
  return d;
}
