"use client";

// A player's points, looks and projects. Kept in this browser, with nothing
// that says who they are. Signed-in LULA members also get a copy on their
// account, so it follows them to another device.

import { useSyncExternalStore } from "react";
import { totalPoints, type BucketId } from "./buckets";
import { laDay } from "./day";
import { NAME_A, NAME_B, type Look, type Slot } from "./catalog";
import { DRONE_BODIES, DRONE_NAMES } from "./drone";
import { packBot, type Robot } from "./little/factory";
import { packHouse, type House } from "./little/club";
import type { SkyId } from "./little/weather";
import { packShop, type Shop } from "./little/store";
import { noteSkill, type SkillId } from "./little/skills";
import { noteWord, type StartId, type WordId, type WordNote } from "./little/word-list";
import { THINGS } from "./planet";
import { BASES, everyday, PLAYERS } from "./players";
import type { Order } from "./rewards";
import { cleanSave, EMPTY_SAVE, mergeSaves, type LulaSave } from "./save";
import { fullDay, GIFTS, giftsAt, levelOf, levelPoints, PAID_TIMES, paidTimes, STAR_BONUS, STAR_PAGE, STARS, starsOn } from "./level";
import type { Work } from "./learning";
import { startTrack, type Length, type Track, type TrackId } from "./tracks/track";
import { balance, DAILY_MAX, today } from "./wallet";

let owner: string | null = null;
let current: LulaSave | null = null;
type Push = (s: LulaSave, memberId: string) => Promise<LulaSave | null>;
let push: Push | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const GUEST = "lula:v1";
const key = () => (owner ? `${GUEST}:${owner}` : GUEST);

/** A planet nobody else has. */
const newLand = () => 1 + Math.floor(Math.random() * 999_999_998);
/** Somebody new: a random name, look and drone, so two friends never start out as twins. */
function newPlayer(): LulaSave {
  const any = (n: number) => Math.floor(Math.random() * n);
  const hero = any(BASES.length);
  return {
    ...EMPTY_SAVE,
    land: newLand(),
    hero,
    look: { ...EMPTY_SAVE.look, ...BASES[hero].look, teen: hero + 1 },
    name: [any(NAME_A.length), any(NAME_B.length)],
    drone: { body: any(DRONE_BODIES.length), color: 0, glow: 0, name: any(DRONE_NAMES.length) },
  };
}
function read(k = key()): LulaSave {
  try {
    const kept = localStorage.getItem(k);
    if (kept === null && k === GUEST) {
      const made = newPlayer();
      localStorage.setItem(k, JSON.stringify(made));
      return made;
    }
    const save = cleanSave(JSON.parse(kept ?? "null"));
    if (kept && !save.land) {
      // They were here before every planet was different.
      save.land = newLand();
      localStorage.setItem(k, JSON.stringify(save));
    }
    return save;
  } catch {
    return EMPTY_SAVE;
  }
}
const get = () => (current ??= read());

function write(next: LulaSave, sync = true) {
  if (!next.land) next = { ...next, land: newLand() };
  // Reaching a level moves its gift onto the planet, once. With an account, the account gives it.
  const gifts = owner ? [] : giftsAt(levelOf(levelPoints(next)).level);
  if (gifts.some((g) => !next.owned.includes(g))) next = { ...next, owned: [...new Set([...next.owned, ...gifts])] };
  current = next;
  try {
    localStorage.setItem(key(), JSON.stringify(next));
  } catch {
    // Private browsing or full storage: it still counts until the tab closes.
  }
  listeners.forEach((l) => l());
  if (sync && push) {
    signal("saving");
    clearTimeout(timer);
    timer = setTimeout(() => void syncNow(), 1500);
  }
}

type Status = "guest" | "saving" | "saved" | "retry";
let status: Status = "guest";
let delay = 2000;
let queue = Promise.resolve();
const syncListeners = new Set<() => void>();
function signal(next: Status) {
  status = next;
  syncListeners.forEach(l => l());
}
export function useSaveStatus() {
  return useSyncExternalStore(l => {
    syncListeners.add(l);
    return () => { syncListeners.delete(l); };
  }, () => status, (): Status => "guest");
}

/** Serialize writes for a player. Keep unsent changes in that player's local save. */
export function syncNow(): Promise<void> {
  clearTimeout(timer);
  timer = undefined;
  const [who, send] = [owner, push];
  if (!who || !send) return Promise.resolve();
  signal("saving");
  const run = async () => {
    if (owner !== who || push !== send) return;
    const sent = get();
    const saved = await send(sent, who).catch(() => null);
    if (owner !== who || push !== send) return;
    if (!saved) {
      signal("retry");
      clearTimeout(timer);
      timer = setTimeout(() => void syncNow(), delay);
      delay = Math.min(60000, delay * 2);
      return;
    }
    delay = 2000;
    const s = get();
    const merged = mergeSaves(s, saved);
    // Preserve local edits during the request. Use the account for the wallet
    // and include only earnings/spending not represented in its response.
    const newer = s !== sent;
    write(cleanSave({ ...s, history: merged.history, reading: merged.reading, readers: merged.readers, plays: merged.plays, words: merged.words, starts: merged.starts, goals: merged.goals, tracks: merged.tracks, owned: merged.owned,
      points: merged.points, best: merged.best, learned: merged.learned,
      credits: saved.credits, held: saved.held,
      earned: saved.earned + (newer ? Math.max(0, s.earned - sent.earned) : 0),
      spent: saved.spent + (newer ? Math.max(0, s.spent - sent.spent) : 0),
    }), false);
    if (!newer) {
      clearTimeout(timer);
      timer = undefined;
      signal("saved");
    }
  };
  queue = queue.then(run, run);
  return queue;
}

/** Give pending work a chance to finish without trapping someone on a shared device. */
export async function flushProgress() {
  if (!push || status === "saved") return;
  const pending = timer || status === "retry" ? syncNow() : queue;
  await Promise.race([pending.catch(() => undefined), new Promise(resolve => setTimeout(resolve, 4000))]);
}

export function retryProgress() {
  if (push && status === "retry") void syncNow();
}

export function useLula(): LulaSave {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      const other = (e: StorageEvent) => {
        if (e.key !== key()) return;
        current = null;
        l();
      };
      window.addEventListener("storage", other);
      return () => {
        listeners.delete(l);
        window.removeEventListener("storage", other);
      };
    },
    get,
    () => EMPTY_SAVE
  );
}

export const updateLula = (change: (s: LulaSave) => LulaSave) => write(cleanSave(change(get())));
/** Changes the player or the drone, and notes when. */
export const restyle = (change: (s: LulaSave) => Partial<Pick<LulaSave, "look" | "name" | "drone" | "made">>) => updateLula((s) => ({ ...s, ...change(s), styled: Date.now() }));

/** Learning grows the planet, and pays the wallet up to the day's limit. */
// Approximate active screen time. Never store keys, pointer positions or page URLs.
let activeMs = 0, lastInput = 0;
export function startActivityClock() {
  activeMs = 0;
  lastInput = 0;
  const touch = () => {
    const now = performance.now();
    if (lastInput && now - lastInput < 60000) activeMs += now - lastInput;
    lastInput = document.hidden ? 0 : now;
  };
  const events = ["pointerdown","keydown","visibilitychange"];
  events.forEach(name=>document.addEventListener(name,touch,true));
  return () => events.forEach(name=>document.removeEventListener(name,touch,true));
}
function logWork(s: LulaSave, subject: BucketId, points: number, work: Work) {
  const seconds = Math.min(10000,Math.floor(activeMs/1000));
  activeMs = 0;
  lastInput = 0;
  const entry = { ...work, ...(seconds && (!work.page || work.mode?.startsWith("Track")) ? { seconds } : {}), subject, points, id: crypto.randomUUID(), at: Date.now() };
  return [...s.history, entry].slice(-600);
}

// Paid games are visible as play time only. No changes to learning, planet or wallet.
export function arcadeFinish(title: string) {
  updateLula(s => ({...s, history:logWork(s,"mind",0,{title,skill:"Recreation",mode:"Arcade"})}));
}

/** What just happened, for the bar that tells a kid. */
export interface Notice {
  id: number;
  /** Added to the wallet and the level. */
  paid: number;
  /** Why it didn't all count: the same thing again, or the day is full. */
  why: "again" | "full" | null;
  stars: number | null;
  bonus: boolean;
  level: number | null;
  gifts: string[];
}
let notice: Notice | null = null, notices = 0;
const noticeListeners = new Set<() => void>();
const tell = (n: Notice | null) => {
  notice = n;
  noticeListeners.forEach((l) => l());
};
export const useNotice = () => useSyncExternalStore((l) => {
  noticeListeners.add(l);
  return () => { noticeListeners.delete(l); };
}, () => notice, () => null);
export const closeNotice = () => tell(null);

/** Every way of earning goes through here, so the day's limit, repeats and stars work the same everywhere. */
function earn(change: (s: LulaSave, pay: (s: LulaSave, bucket: BucketId, n: number, work: Work) => LulaSave) => LulaSave, bucket: BucketId) {
  const device = readerId(), day = laDay(Date.now());
  const pay = (s: LulaSave, b: BucketId, n: number, work: Work) => {
    const again = !work.page && paidTimes(s.history, work, day) >= PAID_TIMES;
    const next = withAward(s, b, n, !again);
    const paid = next.earned - s.earned, key = b === "words" ? "points" : b;
    const row = s.readers[device] ?? {};
    return { ...next, history: logWork(s, b, n, { ...work, paid }), readers: { ...s.readers, [device]: { ...row, [key]: (row[key] ?? 0) + n, paid: (row.paid ?? 0) + paid } } };
  };
  const old = get();
  updateLula((s) => {
    const next = change(s, pay);
    if (starsOn(next.history, day) < STARS || fullDay(next.history, day)) return next;
    return pay(next, bucket, STAR_BONUS, { title: "Three stars in a day", skill: "Daily stars", mode: "Bonus", page: STAR_PAGE });
  });
  const now = get(), paid = now.earned - old.earned;
  const [was, is] = [levelOf(levelPoints(old)).level, levelOf(levelPoints(now)).level];
  const [had, have] = [starsOn(old.history, day), starsOn(now.history, day)];
  const n = totalPoints(now.points) - totalPoints(old.points);
  if (!n && had === have) return;
  tell({
    id: ++notices, paid, stars: have > had ? have : null, bonus: !fullDay(old.history, day) && fullDay(now.history, day),
    why: paid >= n ? null : now.dayEarned >= DAILY_MAX ? "full" : "again",
    level: is > was ? is : null, gifts: GIFTS.filter((g) => g.level > was && g.level <= is).map((g) => g.name),
  });
}

export function award(bucket: BucketId, points: number, work: Work) {
  earn((s, pay) => {
    const repeat = work.page && s.history.some(a => a.page === work.page && a.points > 0 &&
      laDay(a.at) === laDay(Date.now()));
    return pay(s, bucket, repeat ? 0 : Math.max(0, Math.round(points)), work);
  }, bucket);
}

function withAward(s: LulaSave, bucket: BucketId, n: number, counts: boolean): LulaSave {
  const day = today();
  const had = s.day === day ? s.dayEarned : 0;
  const paid = counts ? Math.max(0, Math.min(n, DAILY_MAX - had)) : 0;
  return { ...s, points: { ...s.points, [bucket]: s.points[bucket] + n }, earned: s.earned + paid, learned: Date.now(), day, dayEarned: had + paid };
}

// Keep the identifier on this browser, separate from the account save.
// It is scoped to a single player and contains no account details.
function readerId() {
  const idKey = key() + ":reader";
  try {
    const id = localStorage.getItem(idKey);
    if (id && /^[a-f0-9-]{36}$/.test(id)) return id;
    const next = crypto.randomUUID();
    localStorage.setItem(idKey, next);
    return next;
  } catch {
    return crypto.randomUUID();
  }
}

/** One local write for the book, comprehension score, planet and wallet. */
export function finishReading(id: string, mode: "me" | "sprig", right: number, points: number, work: Work = {title:id, skill:"Reading comprehension", mode}) {
  const device = readerId();
  const count = mode + ":" + id, best = "best:" + id;
  const game = "story-nook";
  earn((s, pay) => {
    const next = pay(s, "words", points, work);
    const row = next.readers[device] ?? {};
    return { ...next, readers: { ...next.readers, [device]: { ...row, [count]: (row[count] ?? 0) + 1 } },
      reading: { ...s.reading, [count]: (s.reading[count] ?? 0) + 1, [best]: Math.max(s.reading[best] ?? 0, right) },
      plays: { ...s.plays, [game]: (s.plays[game] ?? 0) + 1 },
      best: { ...s.best, [game]: Math.max(s.best[game] ?? 0, right) },
    };
  }, "words");
  void syncNow();
}

/** Spends points. False, and nothing changes, when there aren't enough. */
export function pay(price: number): boolean {
  if (balance(get()) < price) return false;
  if (price > 0) updateLula((s) => ({ ...s, spent: s.spent + price }));
  return true;
}
/** Puts something on. Clothes go on the figure they build themselves; everybody has a flight trail. */
export const wear = (look: Look, slot: Slot, i: number): Look => ({ ...look, [slot]: i, teen: slot === "jet" ? look.teen : 0 });
/** Buys something from the mall and puts it on. */
export function buy(slot: Slot, i: number, price: number): boolean {
  if (!pay(price)) return false;
  updateLula((s) => ({ ...s, owned: [...s.owned, `${slot}:${i}`], look: wear(s.look, slot, i), styled: Date.now() }));
  return true;
}

/** The avatar's copy of every real thing a grown-up said yes to. Safe to run any number of times. */
export function unwrap(orders: Pick<Order, "status" | "wear">[]) {
  const given = orders.filter((o) => o.wear && (o.status === "yes" || o.status === "sent" || o.status === "done")).map((o) => o.wear!);
  if (given.some((w) => !get().owned.includes(w))) updateLula((s) => ({ ...s, owned: [...s.owned, ...given] }));
}

/** Plays as somebody else, everywhere, the 3D worlds too. */
export function pickHero(i: number) {
  if (PLAYERS[i] && everyday(i) === i) updateLula((s) => ({ ...s, hero: i, look: { ...s.look, ...PLAYERS[i].look, teen: i + 1 }, styled: Date.now() }));
}

/** Buys something for the planet. It moves in right away and stays. */
export function buyForPlanet(i: number): boolean {
  const thing = THINGS[i];
  if (!thing || get().owned.includes(`world:${i}`) || !pay(thing.price)) return false;
  updateLula((s) => ({ ...s, owned: [...s.owned, `world:${i}`] }));
  return true;
}

export const countPlay = (id: string) => updateLula((s) => ({ ...s, plays: { ...s.plays, [id]: (s.plays[id] ?? 0) + 1 } }));

export function finishJob(id: string) {
  updateLula((s) => ({ ...s, jobs: { ...s.jobs, [id]: (s.jobs[id] ?? 0) + 1 } }));
}
/** Keeps the first "before" and the best "after". */
export function saveCheck(course: string, when: 0 | 1, score: number) {
  updateLula((s) => {
    const [a, b] = s.checks[course] ?? [-1, -1];
    return { ...s, checks: { ...s.checks, [course]: when === 0 ? [a >= 0 ? a : score, b] : [a, Math.max(b, score)] } };
  });
}

/** A robot moves in. A newer one with the same name takes its place. */
export const keepBot = (r: Robot) => updateLula((s) => ({ ...s, bots: [...s.bots, packBot(r)] }));
/** Paints and names their store. */
export const keepShop = (s: Shop) => updateLula((old) => ({ ...old, store: packShop(s) }));
/** Paints their detective club and picks its badge. */
export const keepHouse = (h: House) => updateLula((old) => ({ ...old, club: packHouse(h) }));
/** Sets the weather over their planet. */
export const pickSky = (sky: SkyId) => updateLula((old) => ({ ...old, sky }));
/** Notes what a kid did on their own, and what took another try. */
export const noteSkills = (seen: [SkillId, boolean][]) => updateLula((s) => ({ ...s, skills: seen.reduce((all, [id, alone]) => noteSkill(all, id, alone), s.skills) }));

/** Notes words from a book or a spelling game: tapped, missed, or done without help. */
export const noteWords = (seen: [WordId, WordNote][]) => {
  if (seen.length) updateLula((s) => ({ ...s, words: seen.reduce((all, [id, note]) => noteWord(all, id, note, today(), Date.now()), s.words) }));
};
/** How far they are in something, so a grown-up can see what got left part way. `reached` is 0 when it's finished. */
export function markStart(id: StartId, reached: number, of: number) {
  if (!reached && !get().starts[id]) return;
  updateLula((s) => ({ ...s, starts: { ...s.starts, [id]: [Date.now(), Math.min(reached, of), of] } }));
}

/** Starts a daily track, or the next one after it. */
export function beginTrack(id: TrackId, len: Length) {
  updateLula((s) => ({ ...s, tracks: { ...s.tracks, [id]: startTrack(s.tracks[id], len, "kid", Date.now()) } }));
  void syncNow();
}
export const changeTrack = (id: TrackId, change: (t: Track) => Track) => updateLula((s) => (s.tracks[id] ? { ...s, tracks: { ...s.tracks, [id]: change(s.tracks[id]) } } : s));

/** Saves a score. Returns true when it beats the last best. */
export function saveBest(gameId: string, score: number): boolean {
  const before = get().best[gameId] ?? 0;
  if (score <= before) return false;
  updateLula((s) => ({ ...s, best: { ...s.best, [gameId]: score } }));
  return before > 0;
}

/** Marks something done once. Returns false if it already was. */
export function doneOnce(id: string): boolean {
  if (get().done.includes(id)) return false;
  updateLula((s) => ({ ...s, done: [...s.done, id] }));
  return true;
}

/** Points somebody earned on this device before this person ever signed in. Nobody's until they say so. */
let waiting = 0;
export const useEarlierPlay = () => useSyncExternalStore((l) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
}, () => waiting, () => 0);
/** A new account's first save. What they start with counts toward the day's limit, the way the account counts it, so the number on screen never drops back. */
const firstSave = (s: LulaSave): LulaSave => ({ ...s, day: today(), dayEarned: Math.min(DAILY_MAX, s.earned) });
/** "That was me" brings the earlier play along. If it wasn't, it stays on the device for whoever it was. */
export function takePlay(mine: boolean) {
  waiting = 0;
  write(firstSave(mergeSaves(read(), mine ? read(GUEST) : newPlayer())));
  if (mine) try { localStorage.removeItem(GUEST); } catch { /* storage unavailable */ }
  void syncNow();
}

/** Switches to a signed-in member's own save. With `ask`, play from before they signed in waits until they say it was theirs. */
export function switchToAccount(memberId: string, server: LulaSave | null, save: Push, ask: boolean) {
  if (owner === memberId) return;
  tell(null);
  const guest = read(GUEST);
  waiting = !server && ask ? totalPoints(guest.points) : 0;
  clearTimeout(timer);
  delay = 2000;
  queue = Promise.resolve();
  owner = memberId;
  push = save;
  current = null;
  if (server) write(mergeSaves(read(), server));
  else if (waiting) listeners.forEach((l) => l());
  else {
    write(firstSave(mergeSaves(read(), guest)));
    try { localStorage.removeItem(GUEST); } catch { /* storage unavailable */ }
  }
}
export function switchToGuest() {
  if (!owner) return;
  clearTimeout(timer);
  signal("guest");
  owner = null;
  push = null;
  waiting = 0;
  current = null;
  listeners.forEach((l) => l());
}
