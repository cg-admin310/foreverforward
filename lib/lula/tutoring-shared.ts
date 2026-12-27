// Words and small sums for tutoring, safe to import anywhere.

import type { BucketId } from "./buckets";

export const LA = "America/Los_Angeles";
export const hoursText = (minutes: number) => {
  const [h, m] = [Math.floor(minutes / 60), minutes % 60];
  return h && m ? `${h} hr ${m} min` : h ? `${h} hr` : `${m} min`;
};
export const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
export const whenText = (iso: string) => new Date(iso).toLocaleString("en-US", { timeZone: LA, weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
export const dayText = (iso: string) => new Date(iso).toLocaleDateString("en-US", { timeZone: LA, month: "short", day: "numeric", year: "numeric" });
/** "2026-12-01" to "December 2026". */
export const monthText = (month: string) => new Date(`${month.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", year: "numeric" });

export type Place = "video" | "in_person";
export const PLACE: Record<Place, string> = { video: "On video", in_person: "In person" };
export const WENT = [
  { n: 1, name: "Needs more time" },
  { n: 2, name: "Getting there" },
  { n: 3, name: "Got it" },
] as const;
/** What a kid can say back. Set phrases only. */
export const THANKS = ["That helped", "I get it now", "That was fun", "Thank you"] as const;

export const WHY = {
  added: "Added by hand",
  long: "Ran much longer than planned",
} as const;

export interface SessionKid {
  id: string;
  name: string;
  came: boolean | null;
  went: number | null;
  did: string;
  thanks: number | null;
}
export interface Session {
  id: string;
  startsAt: string;
  planned: number;
  place: Place;
  bucket: BucketId;
  plan: string;
  status: "planned" | "live" | "done" | "missed" | "canceled";
  beganAt: string | null;
  endedAt: string | null;
  minutes: number;
  counted: "ok" | "waiting" | "no";
  why: string;
  kids: SessionKid[];
}
export interface PayMonth {
  id: string;
  number: number;
  month: string;
  minutes: number;
  cents: number;
  choice: "pay" | "give" | null;
  settledAt: string | null;
  how: string;
}
