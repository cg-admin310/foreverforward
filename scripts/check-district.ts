// Runs, jumps and flies all over Eastbank to be sure nobody can get stuck.
//   npx tsx scripts/check-district.ts
import { BUILDINGS, HALF, SOLIDS } from "../lib/lula/district";
import { rng } from "../lib/lula/math";
import { actName, actOf, floorUnder, inside, move, newMover, type Beat, type Mover, type Wish } from "../lib/lula/parkour";
import { ART } from "../lib/lula/art";
import { EXHIBITS } from "../lib/lula/museum";
import { CABINETS, cabSpot, museumSpots, PLANS, RACES, walk } from "../lib/lula/world";

let bad = 0;
const wrong = (s: string) => (bad++, console.log("WRONG", s));
const still: Wish = { x: 0, z: 0, run: false, hop: false, fly: false, lift: 0, roll: 0 };
/** Goes one way for a while. `hops`: seconds in when Space is pressed. */
function go(m: Mover, w: Partial<Wish>, secs: number, hops: number[] = [], fps = 60) {
  const seen: Beat[] = [];
  let fly = w.fly ?? false;
  for (let i = 0; i < secs * fps; i++) {
    const b = move(m, { ...still, ...w, fly, hop: hops.some((h) => Math.floor(h * fps) === i) }, 1 / fps);
    if (b.includes("takeoff")) fly = true;
    if (b.includes("landed")) fly = false;
    seen.push(...b);
  }
  return seen;
}
const say = (name: string, ok: boolean, m: Mover, seen: Beat[]) => {
  console.log(`${ok ? "ok   " : "WRONG"} ${name}: ends at ${m.x.toFixed(1)}, ${m.y.toFixed(1)}, ${m.z.toFixed(1)}. ${seen.join(" ")}`);
  if (!ok) bad++;
};
for (const fps of [60, 24]) {
  console.log(`${fps} frames a second`);
  let m = newMover(88, -52, 0);
  let s = go(m, { z: 1, run: true }, 9.5, [], fps);
  say("down the canal at a sprint", m.z > 55 && s.includes("vault") && s.includes("slide"), m, s);
  m = newMover(88, -36, 0);
  s = go(m, { x: 0.6, z: 0.8, run: true }, 2.2, [0.05], fps);
  say("along the canal wall", s.includes("wall"), m, s);
  m = newMover(88, -36, 0);
  s = go(m, { x: 0.6, z: 0.8, run: true }, 0.8, [0.05], fps);
  s.push(...go(m, { x: -0.7, z: 0.7, run: true }, 1.4, [0.02], fps));
  say("kick off one wall to the other", s.filter((b) => b === "wall").length > 1 && s.includes("kick"), m, s);
  m = newMover(-66, 25, 0);
  s = go(m, { x: -0.7, z: 0.7, run: true }, 5, [], fps);
  say("up the park steps", s.includes("climb") || s.includes("vault"), m, s);
  m = newMover(-90, 0, 0);
  s = go(m, { x: -1, run: true }, 3, [], fps);
  say("the river bank stops a runner", m.x > -99 && m.y < 1, m, s);
  m = newMover(-94, 0, 0);
  s = go(m, { x: -1, run: true }, 3, [0.05], fps);
  say("a jump at the river turns into flying", m.y > 1 && s.includes("takeoff"), m, s);
  m = newMover(0, 9, Math.PI);
  s = go(m, { fly: true, lift: 1 }, 2.5, [], fps);
  s.push(...go(m, { fly: true, z: -1 }, 2.4, [], fps), ...go(m, { fly: true, lift: -1 }, 5, [], fps));
  say("land on a roof", m.mode === "ground", m, s);
}
/* Everywhere, any way, for a long time. Seven players, a minute and a half each. */
const seen = new Set<string>();
for (let seed = 1; seed <= 60; seed++) {
  const r = rng(seed * 7919);
  const m = newMover(0, 9, 0);
  let w: Wish = { ...still };
  let fly = false;
  let last = { x: m.x, z: m.z, t: 0 };
  for (let t = 0, turn = 0; t < 90; t += 1 / 40) {
    if (t > turn) {
      const a = r() * 6.283;
      const k = r() < 0.12 ? 0 : 1;
      w = { x: Math.sin(a) * k, z: Math.cos(a) * k, run: r() < 0.6, hop: false, fly, lift: r() < 0.5 ? 0 : r() < 0.5 ? -1 : 1, roll: 0 };
      turn = t + 0.4 + r() * 2;
    }
    const b = move(m, { ...w, fly, hop: r() < 0.03, roll: r() < 0.02 ? (r() < 0.5 ? 1 : -1) : 0 }, 1 / 40);
    b.forEach((x) => seen.add(x));
    if (actOf(m)) seen.add(`(${actName(actOf(m))})`);
    if (b.includes("takeoff")) fly = true;
    if (b.includes("landed")) fly = false;
    if (![m.x, m.y, m.z, m.vx, m.vy, m.vz, m.r].every(Number.isFinite)) (wrong(`seed ${seed}: a broken number`), (t = 99));
    if (Math.abs(m.x) > HALF || Math.abs(m.z) > HALF || m.y < -0.01) (wrong(`seed ${seed}: out of bounds at ${m.x}, ${m.y}, ${m.z}`), (t = 99));
    const s = inside(m.x, m.y, m.z, 1, 0.2);
    if (s && m.mode !== "climb") (wrong(`seed ${seed}: inside something at ${m.x.toFixed(1)}, ${m.y.toFixed(1)}, ${m.z.toFixed(1)} (${m.mode}, ${s.map((n) => (n ?? 0).toFixed(1))})`), (t = 99));
    if (Math.hypot(m.x - last.x, m.z - last.z) > 3) last = { x: m.x, z: m.z, t };
    else if (t - last.t > 25) (wrong(`seed ${seed}: stuck at ${m.x.toFixed(1)}, ${m.y.toFixed(1)}, ${m.z.toFixed(1)}`), (t = 99));
  }
}
console.log("Moves used while wandering:", [...seen].join(" "));
/* Doors and starting lines are clear */
for (const s of [...PLANS.plaza.spots, PLANS.plaza.start]) if (inside(s.x, 0, s.z)) wrong(`something is in the way at ${s.x}, ${s.z}`);
if (RACES.length !== 3) wrong("a race lost its gate");
/* A friend you call over is never put in a wall */
for (const b of BUILDINGS) if (walk("plaza", b.x, b.z - b.d - 1, 0, 1.4, 0)[1] !== b.z - b.d - 1 && floorUnder(b.x, 0, b.z - b.d + 0.4) > 0) wrong("walked into a building");
/* Every place you can walk into: from the door, you can get to everything in it. */
for (const area of ["mall", "museum", "arcade", "cabinets", "theater"] as const) {
  const plan = PLANS[area];
  const step = 0.5;
  const been = new Set<string>();
  const next: [number, number][] = [[plan.start.x, plan.start.z]];
  while (next.length) {
    const [x, z] = next.pop()!;
    const key = `${Math.round(x / step)},${Math.round(z / step)}`;
    if (been.has(key)) continue;
    been.add(key);
    for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
      const [a, b] = walk(area, x, z, dx, dz);
      if (Math.hypot(a - x, b - z) > step * 0.9) next.push([a, b]);
    }
  }
  const at = [...been].map((k) => k.split(",").map((n) => +n * step));
  const spots = [...plan.spots, ...(area === "museum" ? museumSpots(EXHIBITS.map((e) => e.id), ART.map((a) => a.id)) : []), ...(area === "cabinets" ? CABINETS.map((c) => cabSpot(c, "")) : [])];
  for (const s of spots) if (!at.some(([x, z]) => Math.hypot(x - s.x, z - s.z) < 0.8)) wrong(`${area}: can't get to ${s.id}`);
  console.log(`${area}: ${spots.length} things, all in reach of the door`);
}
console.log(`${SOLIDS.length} solid things.`);
console.log(bad ? `${bad} wrong` : "The district checks out.");
process.exit(bad ? 1 : 0);
