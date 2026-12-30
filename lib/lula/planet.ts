// Your planet: a small one, floating in its own glass. It shows how much
// you've learned and how lately. Learning grows it. After a week away it starts
// to wilt, and one thing learned brings it back. Nothing grown is ever lost.

import { BUCKETS, totalPoints, type BucketId, type Points } from "./buckets";

/** What each subject grows. `one` and `many` go in a sentence. */
export const GROWS: Record<BucketId, { one: string; many: string }> = {
  math: { one: "crystal", many: "crystals" },
  words: { one: "flower", many: "flowers" },
  science: { one: "tree", many: "trees" },
  talk: { one: "little home", many: "little homes" },
  mind: { one: "cloud", many: "clouds" },
};

const DAY = 86_400_000;
/** Days without learning before it starts to wilt, and until it's as wilted as it gets. */
export const WILT_AFTER = 7;
const WILTED_BY = 35;

/** 1 is healthy, 0 is as wilted as it gets. A planet nobody has tended yet is healthy. */
export function health(learned: number, now: number): number {
  if (!learned) return 1;
  const days = (now - learned) / DAY;
  return 1 - Math.max(0, Math.min(1, (days - WILT_AFTER) / (WILTED_BY - WILT_AFTER)));
}
export type Mood = "new" | "well" | "thirsty" | "wilting";
export function mood(p: { points: Points; credits: number; learned: number }, now: number): Mood {
  if (!totalPoints(p.points) && !p.credits) return "new";
  const h = health(p.learned, now);
  return h >= 1 ? "well" : h > 0.6 ? "thirsty" : "wilting";
}
/** For a parent or a tutor to read. */
export const MOOD_LINE: Record<Mood, string> = {
  new: "Their planet is brand new. Learning makes it grow.",
  well: "Their planet is growing well.",
  thirsty: "Their planet is starting to wilt. It's been over a week since they learned something here.",
  wilting: "Their planet is wilting. Any lesson or learning game brings it back.",
};

export const MOST = 14;
/** How far along a subject is, in plants. 2.4 is two grown and a third on its way. */
export const plants = (points: number) => Math.min(MOST, Math.sqrt(Math.max(0, points) / 30));
export const countPlants = (points: number) => Math.ceil(plants(points));
/** The planet's own size. It keeps growing, and never outgrows its glass. */
export const radius = (points: Points, credits: number) => 0.62 + 0.36 * (1 - Math.exp(-(totalPoints(points) + credits) / 1800));
/** Classes, tutoring and book reports add moons. */
export const moons = (credits: number) => Math.min(3, Math.ceil(credits / 400));

/** The subject that's grown the least, out of the ones there's something to play for. */
export const quietest = (points: Points, among: readonly BucketId[]): BucketId => [...BUCKETS].filter((b) => among.includes(b.id)).sort((a, b) => points[a.id] - points[b.id])[0].id;

/** What a planet can have besides what learning grows. Saved by number, so only add to the end. */
export const THINGS: { name: string; about: string; price: number }[] = [
  { name: "Fireflies", about: "They come out and circle at night", price: 40 },
  { name: "Lighthouse", about: "Its lamp never goes out", price: 90 },
  { name: "Moon lantern", about: "Your own small moon", price: 120 },
  { name: "Skate ramp", about: "For whoever lives there", price: 140 },
  { name: "Hot air balloon", about: "Drifts all the way around", price: 180 },
  { name: "Ice ring", about: "A ring, like Saturn's", price: 250 },
  { name: "Tiny tram", about: "Runs around the middle, right on time", price: 320 },
];
export const thingsOn = (owned: string[]) => THINGS.map((_, i) => i).filter((i) => owned.includes(`world:${i}`));
