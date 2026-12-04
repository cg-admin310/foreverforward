// A private pitch page for one prospective sponsor (/proposals/<key>).
//
// The tailored content for each company lives in the sponsor_proposals table
// (migration 024), never in this repository, which is public. The repo holds
// only this shape, the shared copy (shared.ts) and a made-up sample company
// (sample.ts) used for development and tests.

export interface ProposalSource {
  /** Where the fact comes from, as a reader would recognize it ("Company blog: product launch"). */
  label: string;
  url: string;
}

/** One reason this company and this program fit, in the company's own words where possible. */
export interface ProposalMatch {
  /** Their program or idea, named the way they name it. */
  theirs: string;
  /** A short quote from their own page, under 25 words. Optional. */
  quote?: string;
  /** What it means for this partnership, in our words. */
  ours: string;
  source: ProposalSource;
}

/** One of the company's tools, and the session where families would use it. */
export interface ProposalTool {
  name: string;
  /** Session id from SESSIONS in shared.ts. */
  session: SessionId;
  /** What a family does with it, in a few words. */
  use: string;
}

export type SessionId = "imagine" | "invent" | "write" | "create";

/** The interactive twist on the printing hero or the lab. */
export type ProposalTwist =
  /** The hero prints in four colors the visitor picks. */
  | "colors"
  /** The visitor's own drawing is the star: the pad opens first. */
  | "drawing"
  /** A small robot car carries the finished hero across the bench. */
  | "robot"
  /** Each printed hero joins a shelf of starter heroes. */
  | "shelf"
  /** The visitor lifts the printer's lid and sees each part named. */
  | "lid";

/** The section that moves up, right after "Why you", for this company. */
export type ProposalLead = "family-path" | "families" | "growth" | "dream" | "curriculum";

export type TierId = "pilot" | "starter" | "full" | "mobile";

export interface ProposalPrinter {
  /** The model we ask for, as the company names it ("Model One"). */
  modelName: string;
  /** Their multicolor unit's name ("Color Unit"), or null if the model prints one color. */
  unitLabel: string | null;
  /** How many filament slots the unit shows in the lab (1 for single color). */
  slots: number;
  /** Proportions for the lab's enclosed printer: "cube" (CoreXY box) or "compact" (kids' printer). */
  shape: "cube" | "compact";
}

export interface ProposalAddOn {
  id: string;
  label: string;
  /** What it makes possible, one line. */
  unlocks: string;
}

export interface Proposal {
  /** The page's private key (from the database row). */
  key: string;
  /** The company's name, exactly as they write it. */
  company: string;
  /** The company's brand color. Fills and the lab only; text uses `ink`. */
  color: string;
  /** The look: how type, spacing and color sit on our midnight. */
  look: "precise" | "warm" | "plate" | "big" | "plain";
  headline: string;
  /** One or two sentences under the headline. */
  sub: string;
  summary: { ask: string; get: string; why: string };
  /** Three matches, each with a source. */
  matches: ProposalMatch[];
  /** Their tools in our program (empty for a company where that framing doesn't fit). */
  tools: ProposalTool[];
  /** Intro line for the tools strip, when there are tools. */
  toolsIntro?: string;
  printer: ProposalPrinter;
  twist: ProposalTwist;
  lead: ProposalLead;
  /** Words for the lead section, when the lead needs company-specific copy. */
  leadCopy?: { title: string; body: string };
  /** The tiers this page offers, in order; the second one is preselected. */
  tiers: TierId[];
  /** Per-tier wording for this company (what the tier means with their printer). */
  tierNotes?: Partial<Record<TierId, string>>;
  /** Add-ons offered on this page. */
  addOns: ProposalAddOn[];
  /** The form's button label ("Let's make it real"). */
  cta: string;
  /** Subject line for "Reply to TJ". */
  replySubject: string;
  /** Words this page must never contain (checked by scripts/proposals/check.ts). */
  avoidWords: string[];
  /** The line under the printing hero, when the shared one (which mentions AI) doesn't fit. */
  heroNote?: string;
  /** Optional note from TJ, shown in "Who's asking". Falls back to the shared note. */
  note?: string;
}

/** What a packet amount means: once, per child, or per year. */
export type AmountUnit = "each" | "child" | "year" | "group";

/** The suggested gift for one sponsorship option (lib/data/sponsorship.ts ids). Private: database only. */
export interface PacketAmount {
  /** Dollars; null means "let's talk". */
  amount: number | null;
  unit?: AmountUnit;
  /** "and up", "exam voucher extra"… */
  note?: string;
  /** A second price for a whole group, like a group of 10 kids. */
  group?: { amount: number; size: number; label: string };
}

export type PacketAmounts = Record<string, PacketAmount>;

/** A personal sponsorship packet, made when someone asks for it on /get-involved/sponsor. */
export interface PacketRequest {
  key: string;
  kind: "packet";
  name: string;
  firstName: string;
  organization?: string;
  /** SPONSOR_ROLES id. */
  role: string;
  /** SPONSOR_OPTIONS ids they picked on the form. */
  interests: string[];
  /** SPONSOR_TIMEFRAMES id. */
  timeframe: string;
  deadline?: string;
  message?: string;
  createdAt: string;
}
