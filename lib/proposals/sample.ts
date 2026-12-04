// A made-up company, for building and testing the proposal page. The real
// proposals live in the database (sponsor_proposals), never in this repo.

import type { PacketRequest, Proposal } from "./types";

export const SAMPLE_PROPOSAL: Proposal = {
  key: "sample-printworks-demo0000",
  company: "Sample Printworks",
  color: "#2E8B57",
  look: "precise",
  headline: "Let's put a hero in every kid's hand, printed on a Sample Printworks.",
  sub: "Forever Forward teaches South LA kids and their parents to invent, write and 3D-print their own heroes. We're choosing one printer partner to build it with.",
  summary: {
    ask: "4 Model One printers, filament, and training for our instructors.",
    get: "Your printer in every 3D-printing lab in our courses, and families who start on your app.",
    why: "Your family lessons are built for parents and kids together. So is our program.",
  },
  matches: [
    {
      theirs: "Family lessons",
      quote: "Lessons for parents and kids to make together.",
      ours: "Our sessions put a parent beside every kid at the printer.",
      source: { label: "Sample Printworks blog", url: "https://example.com/family-lessons" },
    },
    {
      theirs: "Printers for community projects",
      ours: "A South LA family classroom would be a new kind of home for them.",
      source: { label: "Sample Printworks news", url: "https://example.com/donations" },
    },
    {
      theirs: "Their mission",
      quote: "Making for everyone.",
      ours: "Ours is putting tomorrow's technology in our community's hands.",
      source: { label: "Sample Printworks about page", url: "https://example.com/about" },
    },
  ],
  tools: [
    { name: "Sample Studio", session: "write", use: "Parents slice the model" },
    { name: "Sample AI", session: "create", use: "The drawing becomes a model" },
    { name: "Sample Library", session: "create", use: "What a family prints next" },
  ],
  toolsIntro: "Families would meet your tools in the sessions where they need them.",
  printer: { modelName: "Model One", unitLabel: "Color Unit", slots: 4, shape: "cube" },
  twist: "colors",
  lead: "family-path",
  tiers: ["pilot", "starter", "full", "mobile"],
  addOns: [],
  cta: "Start the conversation",
  replySubject: "Sample Printworks and Forever Forward",
  avoidWords: [],
};

/** Made-up packet requests, one per role, for building and reviewing the packet page. */
const sample = (role: string, name: string, organization: string | undefined, interests: string[], extra: Partial<PacketRequest> = {}): PacketRequest => ({
  key: `sample-${role}-demo0000`,
  kind: "packet",
  name,
  firstName: name.split(" ")[0],
  organization,
  role,
  interests,
  timeframe: "quarter",
  createdAt: "2026-12-03T00:00:00.000Z",
  ...extra,
});

export const SAMPLE_PACKETS: PacketRequest[] = [
  sample("parent", "Jordan Sample", undefined, ["teen-seat"]),
  sample("individual", "Alex Sample", undefined, ["father-seat", "laptop"]),
  sample("company", "Sam Sample", "Sample Logistics", ["name-a-cohort", "team-volunteers"]),
  sample("foundation", "Riley Sample", "The Sample Foundation", ["youth-cohort", "grant"], { deadline: "March 15" }),
  sample("agency", "Morgan Sample", "Sample County Workforce Board", ["father-cohort"]),
  sample("community", "Casey Sample", "Sample Community Church", ["future-tech-session", "movie-night"]),
  sample("other", "Taylor Sample", undefined, []),
];
