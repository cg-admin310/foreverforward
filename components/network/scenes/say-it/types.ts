// "Say It": the shapes every setting is written in, and two small helpers for
// writing replies. Kept apart from model.ts so the settings files can import
// them without a circular import.
//
// Everything in a setting is invented: people, companies, schools, clinics,
// numbers and dates. Rules a person quotes (a deadline, a right) come from the
// course text for that setting, never from here.

/** One reply the learner can pick. Each turn has three; exactly one works. */
export interface Reply {
  /** What the learner says (or does, in brackets). */
  text: string;
  works?: boolean;
  /** Why it works or doesn't, in one short line. */
  why: string;
  /** For a reply that doesn't work: what the other person says or does next. */
  then?: string[];
}

export interface Turn {
  id: string;
  /** Who's talking this turn, when it isn't the setting's main person. */
  from?: string;
  /** What they say, one chat bubble each. */
  say: string[];
  replies: [Reply, Reply, Reply];
  /** "Show me" for this turn: what to listen for, without giving the answer away. */
  hint: string;
}

export interface SayTask {
  id: string;
  label: string;
  /** The turns that must each go right the first time for this item to tick. */
  turns: string[];
  /** What the learner did, for the "What you just proved" card. */
  proof: string;
}

/** A line pinned to the top of the conversation. */
export interface SayNote {
  kind: "help" | "health" | "legal" | "practice";
  text: string;
}

export interface SaySetting {
  id: string;
  title: string;
  /** The made-up situation, shown before the first reply. Under 40 words. */
  intro: string;
  who: { name: string; role: string };
  /** How you're talking: "Phone call", "In person", "Text messages". */
  channel: string;
  turns: Turn[];
  /** What they say after the last turn goes right. */
  end: string[];
  /** Who says the end lines, when it isn't the main person. */
  endFrom?: string;
  /** How it ended, in one line, for the result card. */
  result: string;
  tasks: [SayTask, SayTask, SayTask];
  /** Rules from the course text, shown in the side panel. Never invented here. */
  rules?: string[];
  note?: SayNote;
  why: string;
  takeaway: string;
  share: { headline: string; detail: string };
  /** What to do with your own version of this talk, shown when the list is done. */
  yours: string;
}

/** The reply that works. */
export function ok(text: string, why: string): Reply {
  return { text, works: true, why };
}

/** A reply that doesn't work, and where it takes the conversation. */
export function no(text: string, why: string, then: string[]): Reply {
  return { text, why, then };
}

/** Pinned on every Heavy Days setting. Never a crisis scene: the number is always there. */
export const HELP_NOTE: SayNote = {
  kind: "help",
  text: "Need help now? Call or text 988, any time. It's free and confidential. If a life is in danger now, call 911.",
};

export const HEALTH_NOTE: SayNote = {
  kind: "health",
  text: "Practice only. This is about the words to use, not medical advice.",
};

export const LEGAL_NOTE: SayNote = {
  kind: "legal",
  text: "Practice only. The rules here are what the law says, not advice for your case.",
};
