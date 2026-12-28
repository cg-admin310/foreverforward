// Real rewards: things companies donate to Forever Forward for kids to earn.
// Shared by the pages, the game's Reward Center and the server.

import type { Slot } from "./catalog";
import type { School } from "./school";

export const KINDS = { clothes: "Clothes", tech: "Tech", books: "Books", art: "Art", sports: "Sports", other: "Other" } as const;
export type Kind = keyof typeof KINDS;
export const STAGES = { asked: "We reached out", talking: "Talking", yes: "Donating", paused: "Paused" } as const;
export type Stage = keyof typeof STAGES;

export type OrderStatus = "asked" | "yes" | "sent" | "done" | "no";
/** What a kid sees. */
export const ORDER_TEXT: Record<OrderStatus, string> = {
  asked: "Waiting on your grown-up",
  yes: "We're packing it",
  sent: "On its way",
  done: "You got it",
  no: "Called off. Your points came back",
};

/** One thing on the shelf, as a kid sees it. */
export interface Reward {
  id: string;
  title: string;
  about: string;
  kind: Kind;
  points: number;
  schools: School[];
  /** Who donated it. */
  from: string | null;
  /** The same thing in the mall, like "top:8". */
  wear: string;
  photo: string | null;
  /** Sizes with some left. [""] when it only comes one way. */
  sizes: string[];
  left: number;
}
export const wearOf = (w: string): { slot: Slot; i: number } | null => {
  const [slot, i] = w.split(":");
  return i === undefined ? null : { slot: slot as Slot, i: Number(i) };
};
export interface Order {
  id: string;
  title: string;
  size: string;
  points: number;
  status: OrderStatus;
  how: "ship" | "pickup" | null;
  note: string;
  at: string;
}

/* Book reports */

export const REPORT_POINTS = 150;
/** The fewest letters for each answer: what happens, the best part, what you think. */
export const REPORT_MIN: Record<School, [number, number, number]> = { elementary: [30, 15, 15], middle: [200, 80, 100], high: [350, 120, 200] };
/** Staff answer with one of these, so nobody types to a kid. Only add to the end. */
export const REPORT_REPLIES = [
  { ok: true, text: "I can tell you really read it." },
  { ok: true, text: "You backed up what you think. Keep doing that." },
  { ok: true, text: "Now I want to read it too." },
  { ok: false, text: "Tell us more about what happens in the book." },
  { ok: false, text: "Use your own words, not the back of the cover." },
  { ok: false, text: "Say more about why you think that." },
  { ok: false, text: "Take out names, addresses and accounts, then send it again." },
] as const;
export interface BookReport {
  id: string;
  book: string;
  author: string;
  about: string;
  moment: string;
  think: string;
  status: "review" | "approved" | "again";
  reply: number | null;
  at: string;
}
