// Mango's Rescue Mission: the maps, the cards, and what really happens when
// Mango follows a plan. The 3D only acts out what `fly` says.
//
// Map letters: . path, _ open sky, T too tall to pass, w a low wall, b the button,
// G the gate, R the lost robot, H the landing pad, and > v < ^ for Mango and the
// way it faces.

import type { SkillId } from "./skills";

export const RESCUE = { id: "mango-rescue", name: "Mango's Rescue Mission", href: "/lula/little/mango-rescue", bucket: "science", skill: "Putting steps in order, directions, and finding a mistake in a plan" } as const;

/** 1st grade uses the arrows. 2nd grade drives from Mango's side: go, turn, hop. */
export type Op = "up" | "right" | "down" | "left" | "go" | "tl" | "tr" | "hop";
export const OPS: Record<Op, string> = { up: "Up", right: "Right", down: "Down", left: "Left", go: "Go", tl: "Turn left", tr: "Turn right", hop: "Hop" };
const ARROWS: Op[] = ["right", "down", "left", "up"];
export type Theme = "garden" | "farm" | "cave" | "server";
export type Grade = 1 | 2;
/** 0 right, 1 down, 2 left, 3 up. It keeps counting so a turn never spins the long way. */
export interface Spot { x: number; y: number; d: number }
export interface Mission {
  id: string;
  grade: Grade;
  robot: string;
  theme: Theme;
  map: string[];
  cards: Op[];
  /** Most cards that fit. */
  max: number;
  /** They can do the whole plan again and again. */
  loop: boolean;
  /** The plan it opens with, when there's a mistake to find. */
  plan?: Op[];
  ask: string;
  thanks: string;
}
interface Plan { ops: Op[]; times: number }
export type Miss = "tall" | "sky" | "gate" | "wall" | "short" | "alone" | "away";
export interface Beat {
  /** Which card, and which time through the plan. */
  card: number;
  lap: number;
  op: Op;
  from: Spot;
  to: Spot;
  /** What it ran into. It goes back to `from`. */
  hit?: Miss;
  /** What it reached. */
  got?: "button" | "robot" | "home";
}
export type Flight = { beats: Beat[] } & ({ ok: true } | { ok: false; why: Miss; /** The card to look at. */ card: number });

export const MOST_LAPS = 5;
const FACE = ">v<^";
const WAY = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
export const way = (d: number) => ((d % 4) + 4) % 4;
export const at = (map: string[], x: number, y: number) => map[y]?.[x] ?? "_";
export function find(map: string[], what: string): [number, number] | null {
  for (let y = 0; y < map.length; y++) for (let x = 0; x < map[y].length; x++) if (what.includes(map[y][x])) return [x, y];
  return null;
}
export function startOf(map: string[]): Spot {
  const [x, y] = find(map, FACE)!;
  return { x, y, d: FACE.indexOf(map[y][x]) };
}

interface Now extends Spot { open: boolean; robot: boolean }
/** One card. */
function step(map: string[], n: Now, op: Op): { to: Now; hit?: Miss; got?: Beat["got"] } {
  if (op === "tl" || op === "tr") return { to: { ...n, d: n.d + (op === "tr" ? 1 : -1) } };
  let d = n.d;
  const arrow = ARROWS.indexOf(op);
  if (arrow >= 0) {
    const by = way(arrow - way(d));
    d += by === 3 ? -1 : by;
  }
  const [dx, dy] = WAY[way(d)];
  const far = op === "hop" ? 2 : 1;
  const [x, y] = [n.x + dx * far, n.y + dy * far];
  const block = (c: string, over: boolean): Miss | undefined => (c === "T" ? "tall" : c === "G" && !n.open ? "gate" : over ? undefined : c === "_" ? "sky" : c === "w" ? "wall" : undefined);
  const hit = (far === 2 ? block(at(map, n.x + dx, n.y + dy), true) : undefined) ?? block(at(map, x, y), false);
  const to: Now = { ...n, x, y, d };
  if (hit) return { to, hit };
  const c = at(map, x, y);
  if (c === "b" && !n.open) return { to: { ...to, open: true }, got: "button" };
  if (c === "R" && !n.robot) return { to: { ...to, robot: true }, got: "robot" };
  if (c === "H" && n.robot) return { to, got: "home" };
  return { to };
}
const done = (map: string[], got: Beat["got"]) => got === "home" || (got === "robot" && !find(map, "H"));

/** Flies the whole plan. It stops at the first thing it hits, or when the robot is safe. */
export function fly(map: string[], { ops, times }: Plan): Flight {
  let now: Now = { ...startOf(map), open: false, robot: false };
  const beats: Beat[] = [];
  const spot = ({ x, y, d }: Now): Spot => ({ x, y, d });
  for (let lap = 0; lap < times; lap++)
    for (const [card, op] of ops.entries()) {
      const { to, hit, got } = step(map, now, op);
      beats.push({ card, lap, op, from: spot(now), to: spot(to), hit, got });
      if (hit) return { beats, ok: false, why: hit, card };
      now = to;
      if (done(map, got)) return { beats, ok: true };
    }
  const why: Miss = now.robot ? "away" : at(map, now.x, now.y) === "H" ? "alone" : "short";
  return { beats, ok: false, why, card: ops.length - 1 };
}

/** The shortest plan there is, with these cards. */
export function solve(map: string[], cards: Op[], most = 16): Op[] | null {
  const start: Now = { ...startOf(map), open: false, robot: false };
  const key = (n: Now) => `${n.x},${n.y},${cards.includes("go") ? way(n.d) : 0},${+n.open}${+n.robot}`;
  const seen = new Set([key(start)]);
  let edge: [Now, Op[]][] = [[start, []]];
  for (let k = 0; k < most && edge.length; k++) {
    const next: typeof edge = [];
    for (const [n, path] of edge)
      for (const op of cards) {
        const { to, hit, got } = step(map, n, op);
        if (hit) continue;
        const ops = [...path, op];
        if (done(map, got)) return ops;
        if (seen.has(key(to))) continue;
        seen.add(key(to));
        next.push([to, ops]);
      }
    edge = next;
  }
  return null;
}
/** The shortest plan that works when the whole thing repeats. */
export function solveLoop(map: string[], cards: Op[], most: number): Plan | null {
  let edge: Op[][] = [[]];
  for (let k = 0; k < most; k++) {
    edge = edge.flatMap((p) => cards.map((c) => [...p, c]));
    for (const ops of edge) for (let times = 1; times <= MOST_LAPS; times++) if (fly(map, { ops, times }).ok) return { ops, times };
  }
  return null;
}
export const flip = (map: string[]) => map.map((r) => [...r].reverse().map((c) => (c === ">" ? "<" : c === "<" ? ">" : c)).join(""));

type Rand = () => number;
const pick = <T,>(r: Rand, list: readonly T[]) => list[Math.min(list.length - 1, Math.floor(r() * list.length))];

/** A plan with one mistake in it: a wrong card, a missing one, or two in the wrong order. */
export function slip(map: string[], cards: Op[], good: Op[], r: Rand): Op[] {
  const tries: Op[][] = [];
  good.forEach((op, i) => {
    for (const c of cards) if (c !== op && (op === "go") === (c === "go")) tries.push(good.with(i, c));
    // A card missing at the very end is too easy to spot, and one missing at the start is too hard.
    if (i > 0 && i < good.length - 1) tries.push(good.toSpliced(i, 1));
    if (i > 0 && good[i - 1] !== op) tries.push(good.with(i - 1, op).with(i, good[i - 1]));
  });
  const bad = tries.filter((t) => {
    const f = fly(map, { ops: t, times: 1 });
    return !f.ok && f.beats.length > 1;
  });
  return pick(r, bad);
}

const G1: Op[] = ["left", "up", "down", "right"];
const G2: Op[] = ["tl", "go", "tr"];
export interface Call {
  id: string;
  grade: Grade;
  robot: string;
  title: string;
  about: string;
  theme: Theme;
  cards: Op[];
  maps: string[][];
  /** Most cards, when it isn't just a few more than you need. */
  max?: number;
  loop?: boolean;
  broken?: boolean;
  ask: string;
  thanks: string;
}
export const CALLS: Call[] = [
  { id: "dot", grade: 1, robot: "Dot", title: "Dot and the butterfly", about: "Show Mango the way", theme: "garden", cards: G1, maps: [["__R", "__.", ">.."], ["___R", ">..."], ["v__", ".__", "..R"]], ask: "Dot chased a butterfly, and now it can't get back. Show Mango the way!", thanks: "Dot says the butterfly was worth it." },
  { id: "pogo", grade: 1, robot: "Pogo", title: "Pogo in the tall trees", about: "Go around", theme: "garden", cards: G1, maps: [[".T.R", ".T..", ">..T"], ["..T.", ".TR.", "...T", ">.T."], ["R.T_", "T..T", ".T.T", ">..."]], ask: "Pogo bounced into the tall trees. Mango can't fly through them, so go around!", thanks: "Pogo's out! It's already bouncing again." },
  { id: "tilly", grade: 1, robot: "Tilly", title: "Tilly blew away", about: "There and back home", theme: "farm", cards: G1, maps: [["R.._", ".T.H", ">T__"], ["H_R", "...", ">__"], ["_R_H", "_...", ">.__"]], ask: "The wind carried Tilly off! Pick Tilly up, then come back to the landing pad.", thanks: "Home safe. Tilly wants to do it again. No, Tilly." },
  { id: "buzz", grade: 1, robot: "Buzz", title: "Buzz behind the gate", about: "What comes first?", theme: "server", cards: G1, maps: [["b.__", "_.GR", ">.__"], ["R__", "G__", "..b", "_^_"], ["__R_", "__G_", ">..b"]], ask: "Buzz is locked in the computer room. The gold button opens the gate. What comes first?", thanks: "The gate's open and Buzz is out! You did that in the right order." },
  { id: "fig", grade: 1, robot: "Fig", title: "Zai's mix-up", about: "Find the mistake", theme: "cave", cards: G1, broken: true, maps: [["___R", "_...", ">.__"], [".._R", "._T.", ">..."], ["R._", "T..", ">.."]], ask: "I made a plan to get Fig, but there's a mistake in it. Watch it, find it and fix it!", thanks: "That was it! Everybody's plans need fixing. Mine too." },

  { id: "marble", grade: 2, robot: "Marble", title: "Marble's long way around", about: "Mango's left and right", theme: "farm", cards: G2, maps: [["__R", "__.", ">.."], ["v__", ".__", "..R"], ["R..", "__.", ">.."]], ask: "Now you're steering from Mango's side. Its left, and its right. Go get Marble!", thanks: "You knew Mango's left from Mango's right. That's hard!" },
  { id: "socks", grade: 2, robot: "Socks", title: "Socks past the walls", about: "Up and over", theme: "garden", cards: [...G2, "hop"], maps: [["___R", ">w.."], ["R_", "w_", "._", ".<"], ["__R", "__w", "__.", ">w."]], ask: "Socks is past the low walls. The Hop card goes right over one.", thanks: "Over the top! Socks wants to know how you did that." },
  { id: "peaches", grade: 2, robot: "Peaches", title: "Peaches on the crystal stairs", about: "Do it again and again", theme: "cave", cards: G2, max: 4, loop: true, maps: [["___R", "__..", "_.._", ">.__"], [">..", "__.", "R.."], ["v___", "..__", "_.._", "__.R"]], ask: "Peaches is way up there, and you only get 4 cards. What could Mango do again and again?", thanks: "All that way with so few cards! You found the part that repeats." },
  { id: "otto", grade: 2, robot: "Otto", title: "The plan with a bug", about: "Find it and fix it", theme: "server", cards: G2, broken: true, maps: [["__R", "_..", ">._"], ["R..", "__.", ">.."], [">.T", "T..", "__R"]], ask: "I was in a hurry when I wrote this one, and Otto's still stuck. Can you find my mistake?", thanks: "Found it! Coders call a mistake a bug, and you just fixed one." },
  { id: "juniper", grade: 2, robot: "Juniper", title: "The big rescue", about: "Everything you know", theme: "cave", cards: [...G2, "hop"], maps: [["b___", ".GR_", "^_w_", "__H_"], ["R.G", "w_.", "H_b", "_>."]], ask: "Juniper's at the far end. There's a button, a gate and a wall. Then bring it home!", thanks: "Everybody's home. Mango counted twice. You're part of the rescue team now." },
];
export const call = (id: string) => CALLS.find((c) => c.id === id);
export const callKey = (c: Pick<Call, "id">) => `rescue:${c.id}`;

export function makeMission(c: Call, r: Rand = Math.random): Mission {
  const base = pick(r, c.maps);
  const map = r() < 0.5 ? base : flip(base);
  const best = c.loop ? null : solve(map, c.cards)!;
  return { id: c.id, grade: c.grade, robot: c.robot, theme: c.theme, map, cards: c.cards, loop: !!c.loop, ask: c.ask, thanks: c.thanks, max: c.max ?? Math.min(14, best!.length + 3), plan: c.broken ? slip(map, c.cards, best!, r) : undefined };
}
/** The fewest cards that would do it, for anyone who wants to try again. */
export const fewest = (m: Mission) => (m.loop ? solveLoop(m.map, m.cards, m.max)?.ops.length : solve(m.map, m.cards)?.length) ?? m.max;

/** What Zai saw. The second time he says a little more, but never which card to use. */
export function told(why: Miss, m: Mission, card: number, again: boolean): string {
  const it = `Card ${card + 1}`;
  switch (why) {
    case "tall":
      return `Bonk! ${{ garden: "That's a tree", farm: "That's a windmill", cave: "That's a big crystal", server: "That's a computer rack" }[m.theme]}.` + (again ? ` Put your finger on the map and follow along. Where was Mango at card ${card + 1}?` : ` ${it} did that.`);
    case "sky":
      return "Whoa! There's no path there, so the wind blew Mango back." + (again ? ` Look at where Mango was. Which way does the path go next?` : ` Check card ${card + 1}.`);
    case "gate":
      return "The gate's still shut." + (again ? " The gold button opens it. Mango has to go there first." : " What opens it?");
    case "wall":
      return "That wall's in the way." + (again ? " One of your cards goes up and over." : ` ${it} ran right into it.`);
    case "short":
      return `Mango ran out of cards, and ${m.robot} is still waiting!` + (again ? (m.loop ? " How many times should it repeat?" : ` Count the spaces from Mango to ${m.robot}.`) : " What's left to do?");
    case "alone":
      return `Mango's home, but where's ${m.robot}?` + (again ? ` Get ${m.robot} first, then come home.` : "");
    case "away":
      return `Mango has ${m.robot}! But they're not home yet.` + (again ? " Count the spaces to the landing pad." : " How do they get to the landing pad?");
  }
}

/** Which skills a mission uses. */
const USES: [SkillId, (m: Mission) => boolean][] = [
  ["steps", (m) => !m.plan && !m.loop],
  ["arrows", (m) => m.grade === 1 && !m.plan],
  ["turns", (m) => m.grade === 2 && !m.loop],
  ["repeat", (m) => m.loop],
  ["debug", (m) => !!m.plan],
];
/** After a rescue: each skill it used, and whether it went right the first time. Watching the plan with the mistake in it doesn't count as a miss. */
export function learned(m: Mission, misses: Miss[]): [SkillId, boolean][] {
  const out = USES.filter(([, uses]) => uses(m)).map(([id]): [SkillId, boolean] => [id, !misses.length]);
  if (misses.length) out.push(["fix", misses.length < 2]);
  return out;
}
/** The robots a kid has brought home, oldest call first. */
export const saved = (doneKeys: string[]) => CALLS.filter((c) => doneKeys.includes(callKey(c)));
