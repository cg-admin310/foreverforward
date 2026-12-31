"use client";

// A player's points, looks and projects. Kept in this browser, with nothing
// that says who they are. Signed-in LULA members also get a copy on their
// account, so it follows them to another device.

import { useSyncExternalStore } from "react";
import type { BucketId } from "./buckets";
import { NAME_A, NAME_B, type Look, type Slot } from "./catalog";
import { DRONE_BODIES, DRONE_NAMES } from "./drone";
import { packBot, type Robot } from "./little/factory";
import { packHouse, type House } from "./little/club";
import type { SkyId } from "./little/weather";
import { packShop, type Shop } from "./little/store";
import { noteSkill, type SkillId } from "./little/skills";
import { THINGS } from "./planet";
import { BASES, everyday, PLAYERS } from "./players";
import type { Order } from "./rewards";
import { cleanSave, EMPTY_SAVE, mergeSaves, type LulaSave } from "./save";
import { balance, DAILY_MAX, today, type Wallet } from "./wallet";

let owner: string | null = null;
let current: LulaSave | null = null;
type Push = (s: LulaSave) => Promise<(Wallet & { learned: number }) | null | void>;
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
  current = next;
  try {
    localStorage.setItem(key(), JSON.stringify(next));
  } catch {
    // Private browsing or full storage: it still counts until the tab closes.
  }
  listeners.forEach((l) => l());
  if (sync && push) {
    clearTimeout(timer);
    timer = setTimeout(() => void syncNow(), 1500);
  }
}

/** Sends the save now, and takes the account's own count of the points back. */
export async function syncNow(): Promise<void> {
  clearTimeout(timer);
  const [sent, who, send] = [get(), owner, push];
  if (!send) return;
  const w = await send(sent).catch(() => null);
  if (!w || owner !== who) return;
  const s = get();
  // Anything earned or spent while it was on its way still counts.
  write(cleanSave({ ...s, learned: Math.max(s.learned, w.learned), credits: w.credits, held: w.held, earned: w.earned + Math.max(0, s.earned - sent.earned), spent: w.spent + Math.max(0, s.spent - sent.spent) }), false);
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
export function award(bucket: BucketId, points: number) {
  const n = Math.round(points);
  if (n <= 0) return;
  const day = today();
  updateLula((s) => {
    const had = s.day === day ? s.dayEarned : 0;
    const paid = Math.max(0, Math.min(n, DAILY_MAX - had));
    return { ...s, points: { ...s.points, [bucket]: s.points[bucket] + n }, earned: s.earned + paid, learned: Date.now(), day, dayEarned: had + paid };
  });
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

/** Switches to a signed-in member's own save. Points earned as a guest move over the first time. */
export function switchToAccount(memberId: string, server: LulaSave | null, save: Push) {
  if (owner === memberId) return;
  const guest = read(GUEST);
  owner = memberId;
  push = save;
  current = null;
  if (server) write(mergeSaves(read(), server));
  else {
    write(mergeSaves(read(), guest));
    localStorage.removeItem(GUEST);
  }
}
export function switchToGuest() {
  if (!owner) return;
  owner = null;
  push = null;
  current = null;
  listeners.forEach((l) => l());
}
