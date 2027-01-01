// Levels, daily stars and planet gifts. Kids, parents and the feed all read them from here.
//
// A level is made of everything a kid has earned: learning here, plus tutoring,
// classes and book reports. The starting gift doesn't count and spending never
// lowers it. It uses the same count the account guards, so nobody can gain more
// in a day than the day's limit, and it can't come from anybody else.

import { laDay } from "./day";
import type { Attempt } from "./learning";
import { THINGS } from "./planet";
import { START_POINTS } from "./wallet";

/** Points it takes to reach a level: 0, 50, 150, 300, 500, 750... */
export const levelStart = (level: number) => 25 * level * (level - 1);
export const levelPoints = (w: { earned: number; credits: number }) => Math.max(0, w.earned - START_POINTS) + w.credits;
export function levelOf(points: number): { level: number; into: number; need: number } {
  let level = 1;
  while (points >= levelStart(level + 1)) level++;
  return { level, into: points - levelStart(level), need: levelStart(level + 1) - levelStart(level) };
}

/** What moves onto the planet, free, at each of these levels. `thing` is its place in THINGS. */
export const GIFTS = [3, 5, 8, 11, 14, 18, 22].map((level, thing) => ({ level, thing, name: THINGS[thing].name }));
const STAGES = ["Seed", "Sprout", "Vine", "Tree", "Forest", "Mountain", "Cloud", "Star"];
export const stageOf = (level: number) => STAGES[GIFTS.filter((g) => level >= g.level).length];
export const nextGift = (level: number) => GIFTS.find((g) => g.level > level) ?? null;
export const giftsAt = (level: number) => GIFTS.filter((g) => level >= g.level).map((g) => `world:${g.thing}`);

/** Three different things that teach, and the day's stars are full. */
export const STARS = 3;
export const STAR_BONUS = 30;
export const STAR_PAGE = "daily-stars";
/** The same thing pays this many times in a day. After that it still grows the planet. */
export const PAID_TIMES = 3;

const counts = (a: Attempt) => a.skill !== "Recreation" && !["Arcade", "Bonus", "Second subject"].includes(a.mode ?? "");
const what = (a: { title: string; level?: string }) => `${a.title}|${a.level ?? ""}`;
export const starsOn = (rows: Attempt[], day: string) => Math.min(STARS, new Set(rows.filter((a) => counts(a) && laDay(a.at) === day).map(what)).size);
export const fullDay = (rows: Attempt[], day: string) => rows.some((a) => a.page === STAR_PAGE && laDay(a.at) === day);
export const paidTimes = (rows: Attempt[], work: { title: string; level?: string; skill: string }, day: string) =>
  rows.filter((a) => what(a) === what(work) && a.skill === work.skill && (a.paid ?? a.points) > 0 && laDay(a.at) === day).length;

/** Sunday to Saturday: which days they learned something. Days off are just days off. */
export function weekOf(rows: Attempt[], day: string): { on: boolean[]; now: number } {
  const noon = new Date(`${day}T12:00:00Z`), now = noon.getUTCDay();
  const learned = new Set(rows.filter(counts).map((a) => laDay(a.at)));
  return { now, on: Array.from({ length: 7 }, (_, i) => i <= now && learned.has(new Date(noon.getTime() + (i - now) * 86_400_000).toISOString().slice(0, 10))) };
}

export interface Standing {
  level: number;
  into: number;
  need: number;
  stage: string;
  gift: { level: number; name: string } | null;
  stars: number;
  week: boolean[];
  /** Sunday is 0. */
  now: number;
}
export function standing(s: { earned: number; credits: number; history: Attempt[] }, day: string): Standing {
  const at = levelOf(levelPoints(s)), { on, now } = weekOf(s.history, day), gift = nextGift(at.level);
  return { ...at, stage: stageOf(at.level), gift: gift && { level: gift.level, name: gift.name }, stars: starsOn(s.history, day), week: on, now };
}
