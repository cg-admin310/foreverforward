import { BUCKETS, type BucketId } from "./buckets";

export interface Work {
  title: string;
  skill: string;
  level?: string;
  mode?: string;
  right?: number;
  of?: number;
  reversed?: number;
  paid?: number;
  seconds?: number;
  hints?: number;
  page?: string;
  /** Read out loud: how many of the book's words the device heard. Practice, never a score. */
  heard?: number;
  heardOf?: number;
  /** Words from the book to practice, with commas. Never what the kid said. */
  tricky?: string;
}
export type Attempt = Work & { id: string; at: number; subject: BucketId; points: number };
/** How a book was read: on their own, read to them, or one chapter of a longer one. Null when it isn't a book. */
export const bookWork = (a: Work): "alone" | "heard" | "chapter" | null =>
  a.skill !== "Reading comprehension" ? null : a.mode === "Read by me" ? "alone" : a.mode === "Sprig read" ? "heard" : a.level?.includes("Chapter") ? "chapter" : null;
/** Each book once, the latest first. */
export function booksRead(rows: Attempt[]) {
  const books = new Map<string, { title: string; at: number; alone: number; heard: number; chapters: Set<string>; best: number; of: number; aloud: { heard: number; of: number; tricky: string } | null }>();
  for (const a of rows) {
    const how = bookWork(a);
    if (!how) continue;
    const b = books.get(a.title) ?? { title: a.title, at: a.at, alone: 0, heard: 0, chapters: new Set<string>(), best: 0, of: 0, aloud: null };
    if (how === "chapter") b.chapters.add(a.level!);
    else {
      b[how]++;
      if (a.of) [b.best, b.of] = [Math.max(b.best, a.right!), a.of];
    }
    // The latest time they read it out loud.
    if (a.heardOf && a.at >= b.at) b.aloud = { heard: a.heard ?? 0, of: a.heardOf, tricky: a.tricky ?? "" };
    b.at = Math.max(b.at, a.at);
    books.set(a.title, b);
  }
  return [...books.values()].sort((a, b) => b.at - a.at);
}
const limit = 600;
const label = (x: unknown) => typeof x === "string" ? x.trim().slice(0, 96) : "";
const valid = (x: unknown): x is number => typeof x === "number" && Number.isSafeInteger(x) && x >= 0 && x <= 10000;
export function historyOf(input: unknown): Attempt[] {
  if (!Array.isArray(input)) return [];
  const entries = new Map<string, Attempt>();
  for (const a of input.slice(-2 * limit)) {
    if (!a || typeof a.id !== "string" || !/^[a-f0-9-]{36}$/.test(a.id) ||
      !Number.isSafeInteger(a.at) || a.at < 1 || a.at > Date.now() + 300000 ||
      !BUCKETS.some(b => b.id === a.subject) || !label(a.title) || !label(a.skill) || !valid(a.points)) continue;
    entries.set(a.id, { id:a.id, at:a.at, subject:a.subject, points:a.points, title:label(a.title), skill:label(a.skill),
      level:label(a.level), mode:label(a.mode), page:label(a.page),
      ...(valid(a.reversed) && !a.points ? {reversed:a.reversed} : {}),
      ...(valid(a.paid) && a.paid<=a.points ? {paid:a.paid} : {}),
      ...(valid(a.seconds) ? {seconds:a.seconds} : {}),
      ...(valid(a.hints) ? {hints:a.hints} : {}),
      ...(valid(a.heard) && valid(a.heardOf) && a.heardOf > 0 && a.heard <= a.heardOf ? {heard:a.heard, heardOf:a.heardOf,
        ...(typeof a.tricky === "string" && /^[\p{L}\p{N}’', -]{1,96}$/u.test(a.tricky) ? {tricky:a.tricky} : {})} : {}),
      ...(valid(a.right) && valid(a.of) && a.of > 0 && a.right <= a.of ? {right:a.right, of:a.of} : {}) });
  }
  return [...entries.values()].sort((a,b)=>a.at-b.at || a.id.localeCompare(b.id)).slice(-limit);
}
export function trends(rows: Attempt[]) {
  const groups = new Map<string,Attempt[]>();
  for (const a of rows) {
    if (!a.of || a.right === undefined) continue;
    const key = JSON.stringify([a.subject,a.skill,a.title,a.level,a.mode,!!a.hints,a.of]);
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key)!.push(a);
  }
  return [...groups.values()].map(items=>{
    const first = items[0], last = items[items.length-1];
    const percent = (a:Attempt)=> Math.round(100*a.right!/a.of!);
    return { first,last,count:items.length,change:percent(last)-percent(first),
      strong:items.length>=3 && items.slice(-3).every(a=>a.right! / a.of! >= .8) };
  }).sort((a,b)=>b.last.at-a.last.at);
}
