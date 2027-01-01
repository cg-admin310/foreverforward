// A daily track: one subject, one level, 30 to 180 short days. This file is the
// part that gets saved, and the rules for two copies of it. The lessons are in
// plan.ts.
//
// 36 weeks of five days make 180 days. Every 30 days is a stage of six weeks,
// so a 30-day track covers one stage, starting where the first check put them.

export const AREAS = [
  { id: "reading", name: "Reading", bucket: "words" },
  { id: "spelling", name: "Spelling", bucket: "words" },
  { id: "math", name: "Math", bucket: "math" },
] as const;
export type Area = (typeof AREAS)[number]["id"];
export type Level = "1" | "2" | "9";
export const LEVELS: { id: Level; name: string }[] = [{ id: "1", name: "1st grade" }, { id: "2", name: "2nd grade" }, { id: "9", name: "9th grade" }];
export type TrackId = `${Area}-${Level}`;
export const LENGTHS = [30, 60, 90, 180] as const;
export type Length = (typeof LENGTHS)[number];
export const WEEK = 5;
export const STAGE = 30;
export const STAGES = 6;

export const TRACK_IDS = AREAS.flatMap((a) => LEVELS.map((l): TrackId => `${a.id}-${l.id}`));
export const isTrackId = (v: unknown): v is TrackId => (TRACK_IDS as unknown[]).includes(v);
export const areaOf = (id: TrackId) => AREAS.find((a) => id.startsWith(a.id))!;
export const levelOf = (id: TrackId) => LEVELS.find((l) => id.endsWith(`-${l.id}`))!;
/** "1st grade reading" */
export const trackName = (id: TrackId) => `${levelOf(id).name} ${areaOf(id).name.toLowerCase()}`;
/** Which tracks fit a kid. Kindergarten and 3rd grade can borrow the ones next door. */
export function levelsFor(grade: number | null, school: string | null): Level[] {
  if (grade === null) return school === "elementary" ? ["1", "2"] : school === "high" ? ["9"] : [];
  return grade <= 1 ? ["1", "2"] : grade <= 3 ? ["2", "1"] : grade >= 9 ? ["9"] : [];
}

export type Score = [right: number, of: number];
/** A track that's over, kept so the next one can start after it. */
export interface Past {
  at: number;
  len: Length;
  from: number;
  days: number;
  before: Score | null;
  after: Score | null;
}
export interface Track {
  /** When it was started. A new start is a new track. */
  at: number;
  by: "kid" | "grown-up";
  len: Length;
  /** The stage it begins at, 0 to 5. -1 until we've found their start. */
  from: number;
  before: Score | null;
  after: Score | null;
  /** The dates (20270104) they finished a day on. How many is how far they are. */
  days: number[];
  /** Weekly checks: week number in the whole set -> score. */
  weeks: Record<string, Score>;
  /** Missed things, and the track day each one comes back: key -> [times right since, day]. */
  due: Record<string, [number, number]>;
  /** When somebody stopped it. 0 while it's going. */
  off: number;
  past: Past[];
}
export type Tracks = Partial<Record<TrackId, Track>>;

const newest = (past: Past[]) => [...new Map(past.map((p) => [p.at, p])).values()].sort((a, b) => b.at - a.at).slice(0, 12);
const toPast = (t: Track): Past => ({ at: t.at, len: t.len, from: t.from, days: t.days.length, before: t.before, after: t.after });
/** A fresh track. What they did before moves to `past`. */
export function startTrack(old: Track | undefined, len: Length, by: Track["by"], at: number): Track {
  const past = old ? newest([...(old.days.length || old.before ? [toPast(old)] : []), ...old.past]) : [];
  // The longest one covers every stage, so it always begins at the beginning.
  return { at, by, len, from: len === 180 ? 0 : -1, before: null, after: null, days: [], weeks: {}, due: {}, off: 0, past };
}
/** The last stage a track of this length can begin at. */
export const lastStart = (len: Length) => STAGES - len / STAGE;
/** The stage after the last one they finished. */
export const nextStart = (t: Track) => Math.min(lastStart(t.len), Math.max(0, ...t.past.map((p) => p.from + Math.floor(p.days / STAGE))));

export type Phase = "find" | "before" | "day" | "rest" | "after" | "done" | "off";
export function phaseOf(t: Track, today: number): Phase {
  if (t.off) return "off";
  if (t.from < 0) return "find";
  if (!t.before) return "before";
  if (t.days.length < t.len) return t.days.includes(today) ? "rest" : "day";
  return t.after ? "done" : "after";
}
export const live = (t: Track | undefined): t is Track => !!t && !t.off && !t.after;
/** The week in the whole set, 0 to 35, that a day of this track belongs to. */
export const weekOf = (t: Pick<Track, "from">, day: number) => Math.max(0, t.from) * (STAGE / WEEK) + Math.floor(day / WEEK);

/** The week they're in, or null before day 1 and after the last day. */
export const weekNow = (t: Track | undefined): number | null => (live(t) && t.from >= 0 && t.before && t.days.length < t.len ? weekOf(t, t.days.length) : null);
/** Every track, for a grown-up. Little kids only ever see the ones picked for them. */
export const PICK = "/lula/family/tracks";
/** How a grown-up can help with one week. */
export const helpHref = (id: TrackId, week: number) => `${PICK}/${id}/${week + 1}`;

/* Coming back to what they missed */

const WAIT = [1, 3, 7];
const MOST_DUE = 40;
/** A miss comes back the next day. Each time it's right, it waits longer, and then it's done. */
export function noteDue(due: Track["due"], key: string, right: boolean, day: number): Track["due"] {
  const had = due[key];
  if (right && !had) return due;
  const next = { ...due };
  const box = right ? had![0] + 1 : 0;
  if (box >= WAIT.length) delete next[key];
  else next[key] = [box, day + WAIT[box]];
  const keys = Object.entries(next);
  return keys.length > MOST_DUE ? Object.fromEntries(keys.sort((a, b) => a[1][1] - b[1][1]).slice(0, MOST_DUE)) : next;
}

/* Reading a save we don't trust */

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const whole = (v: unknown, lo: number, hi: number): v is number => Number.isSafeInteger(v) && (v as number) >= lo && (v as number) <= hi;
const MS = 9_999_999_999_999;
const score = (v: unknown): Score | null => (Array.isArray(v) && v.length === 2 && whole(v[1], 1, 99) && whole(v[0], 0, v[1]) ? [v[0], v[1]] : null);
const length = (v: unknown): v is Length => (LENGTHS as readonly unknown[]).includes(v);
export function cleanTracks(input: unknown): Tracks {
  const out: Tracks = {};
  for (const [id, raw] of Object.entries(obj(input))) {
    const t = obj(raw);
    if (!isTrackId(id) || !length(t.len) || !whole(t.at, 1, MS) || !whole(t.from, -1, lastStart(t.len))) continue;
    out[id] = {
      at: t.at, by: t.by === "grown-up" ? "grown-up" : "kid", len: t.len, from: t.from,
      before: score(t.before), after: score(t.after),
      days: Array.isArray(t.days) ? [...new Set(t.days.filter((d) => whole(d, 20_260_101, 99_991_231)))].sort((a, b) => a - b).slice(0, t.len) : [],
      weeks: Object.fromEntries(Object.entries(obj(t.weeks)).flatMap(([k, v]): [string, Score][] => { const s = score(v); return s && /^\d{1,2}$/.test(k) && Number(k) < 36 ? [[k, s]] : []; })),
      due: Object.fromEntries(Object.entries(obj(t.due)).filter((e): e is [string, [number, number]] => /^\d{1,2}[a-z]\d{0,2}$/.test(e[0]) && Array.isArray(e[1]) && e[1].length === 2 && whole(e[1][0], 0, 9) && whole(e[1][1], 0, 999)).slice(0, MOST_DUE)),
      off: whole(t.off, 0, MS) ? t.off : 0,
      past: newest((Array.isArray(t.past) ? t.past : []).flatMap((v): Past[] => { const p = obj(v); return length(p.len) && whole(p.at, 1, MS) && whole(p.from, -1, 5) && whole(p.days, 0, 180) ? [{ at: p.at, len: p.len, from: p.from, days: p.days, before: score(p.before), after: score(p.after) }] : []; })),
    };
  }
  return out;
}
/** Two devices: the newest start wins. On the same track, whoever is further along does, and a stop stays. */
export function mergeTracks(a: Tracks = {}, b: Tracks = {}): Tracks {
  const out = { ...b };
  const far = (t: Track) => t.days.length * 4 + Number(t.from >= 0) + Number(!!t.before) + Number(!!t.after);
  for (const id of TRACK_IDS) {
    const x = a[id], y = b[id];
    if (!x || !y) { if (x) out[id] = x; continue; }
    const past = newest([...x.past, ...y.past]);
    if (x.at !== y.at) {
      const [win, lose] = x.at > y.at ? [x, y] : [y, x];
      out[id] = { ...win, past: newest([...past, ...(lose.days.length || lose.before ? [toPast(lose)] : [])]) };
    } else out[id] = { ...(far(x) >= far(y) ? x : y), off: Math.max(x.off, y.off), past };
  }
  return out;
}
