// Real rewards: things companies donate to Forever Forward for kids to earn.
// Shared by the pages, the game's Reward Center and the server.

import { WARDROBE, type Slot } from "./catalog";
import type { School } from "./school";

export const KINDS = { shoes: "Shoes", clothes: "Clothes", bags: "Backpacks", hats: "Hats", tickets: "Tickets", cards: "Gift cards", tech: "Tech", books: "Books", art: "Art", sports: "Sports", care: "Self care", deals: "Discounts", other: "Other" } as const;
export type Kind = keyof typeof KINDS;
/** Our own drawing, until there's a photo of the real thing. */
export const kindArt = (k: Kind) => `/images/lula/rewards/${k}.svg`;
/** Digital things (a movie ticket, a discount code) are emailed to the parent. */
export type How = "ship" | "pickup" | "digital";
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

/** Where a request is, out of 4: asked, a grown-up said yes, on its way, got it. */
export const orderStep = (s: OrderStatus) => ({ asked: 1, yes: 2, sent: 3, done: 4, no: 0 })[s];
export const orderText = (o: { status: OrderStatus; how: How | null }) =>
  o.status === "sent" && o.how === "pickup" ? "Ready to pick up. Your grown-up has the details" : o.how === "digital" && o.status === "yes" ? "We're getting it ready" : o.how === "digital" && o.status === "done" ? "We emailed it to your grown-up" : ORDER_TEXT[o.status];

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
  digital: boolean;
  /** How it can get to you. */
  ships: boolean;
  pickup: boolean;
  /** How many one kid can get. */
  each: number;
  /** When it first went on the shelf. */
  at: string;
}
export const FRESH_DAYS = 14;
export const wearOf = (w: string): { slot: Slot; i: number } | null => {
  const [slot, i] = w.split(":");
  return i === undefined ? null : { slot: slot as Slot, i: Number(i) };
};
/** The avatar's copy of a real thing. It comes free with the real one. */
export const twin = (w: string) => {
  const at = wearOf(w);
  const item = at && WARDROBE[at.slot]?.[at.i];
  return item ? { ...at, name: item.name } : null;
};
/** Why a kid can't ask yet: no family account we've talked with, their parent has real-life prizes off, or they're closed for everyone. */
export type CanAsk = "yes" | "family" | "off" | "closed";
export interface Order {
  id: string;
  /** Which reward it was. */
  of?: string;
  title: string;
  size: string;
  points: number;
  status: OrderStatus;
  /** What the kid would like, until a parent answers. Then it's what the parent picked. */
  how: How | null;
  note: string;
  /** The avatar's copy that comes with it, like "top:8". */
  wear?: string;
  at: string;
}

/** Whether this kid can ask for this one. "got" means they already have all they can. `open`: LULA has real-life prizes open. */
export const canAskFor = (r: Reward, mine: { canAsk: CanAsk; orders: Order[] } | null, open: boolean): CanAsk | "got" => (mine && mine.orders.filter((o) => o.of === r.id && o.status !== "no").length >= r.each ? "got" : mine?.canAsk ?? (open ? "family" : "closed"));

/* Products a company offers us */

export const OFFER_HOW = { ship: "We'll ship it to you", dropoff: "We'll drop it off", pickup: "Please pick it up", digital: "It's digital: tickets or codes" } as const;
export type OfferHow = keyof typeof OFFER_HOW;
export const OFFER_STATES = { new: "New", talking: "Talking", yes: "On its way to us", in: "Counted in", no: "Said no" } as const;
export type OfferState = keyof typeof OFFER_STATES;
export const CONDITIONS = { new: "New", like_new: "Like new" } as const;
export interface OfferItemIn {
  title: string;
  kind: Kind;
  qty: number;
  sizes: string;
  condition: keyof typeof CONDITIONS;
  value_cents: number;
}
export interface OfferIn {
  org: string;
  contact: string;
  email: string;
  phone: string;
  website: string;
  how: OfferHow;
  ready: string;
  note: string;
  show_name: boolean;
  items: OfferItemIn[];
}
export interface Offer extends Omit<OfferIn, "items"> {
  id: string;
  number: number;
  status: OfferState;
  staff_note: string;
  at: string;
  items: (OfferItemIn & { id: string; got: number })[];
}
export const MAX_OFFER_ITEMS = 12;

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
