// Races every kind of course with made-up drivers, so no layout can trap anybody.
//   npx tsx scripts/check-skyline.ts
// The district's two tracks get raced too, and measured against the buildings.
import { BEDS, BLOCKS, GREENHOUSES, BUILDINGS, HUBS, SOLIDS, TRACKS, type TrackId } from "../lib/lula/district";
import { AFTER, clock, firstPart, floorAt, makeCourse, newRunner, partAt, place, roadAt, ROLL_FOR, sideOf, SKY, step, type Course, type Keys, type Runner } from "../lib/lula/skyline";

let bad = 0;
const wrong = (m: string) => (bad++, bad < 15 && console.log("WRONG", m));
/** Looks ahead and does the right thing, a little late if `slow`. */
function drive(c: Course, p: Runner, boost: boolean): Keys {
  const k: Keys = { x: 0, y: 0, jump: false, slide: false, boost };
  const ahead = c.things.filter((t) => !p.used.has(t) && t.s + t.len > p.s && t.s < p.s + 46);
  if (p.part === "run") {
    const block = ahead.filter((t) => t.kind === "wall" && t.s < p.s + 30);
    let want = p.u;
    if (block.length) want = [-3.6, -2.5, 0, 2.5, 3.6].filter((u) => block.every((t) => Math.abs(u - t.u) > t.w + 0.5)).sort((a, b) => Math.abs(a - p.u) - Math.abs(b - p.u))[0] ?? 0;
    k.x = Math.max(-1, Math.min(1, (want - p.u) * 1.2));
    for (const t of ahead) {
      const far = t.s - p.s;
      if (t.kind === "low" && Math.abs(p.u - t.u) < t.w + 0.4 && far < p.speed * 0.3 && far > 0 && !p.air) k.jump = true;
      // Up to the nearer wall, and run along it.
      if (t.kind === "panel" && far < 7 && far > -t.len + 6 && !p.wall && !p.air && Math.abs(p.u - t.u * 2) < 3) k.jump = far < 2;
      if (t.kind === "panel" && far < 14 && !p.wall && c.things.find((o) => o.kind === "panel" && Math.abs(o.s - t.s) < 1 && o.s + o.len > p.s) === t) k.x = Math.sign(t.u);
      if (t.kind === "gap" && t.len < 12 && far < 3 && far > -1 && !p.air) k.jump = true;
      if (t.kind === "bar" && far < p.speed * 0.3 && far > 0) k.slide = p.slide > 0.5;
    }
  } else {
    const ring = ahead.find((t) => t.kind === "ring");
    // Something is about to be right where they are.
    if (p.roll > ROLL_FOR + 0.2) k.jump = ahead.some((t) => t.kind === "pod" && t.s - p.s < 9 && t.s > p.s && Math.hypot(sideOf(t, p.t + (t.s - p.s) / FLY_AT) - p.u, t.h - p.h) < 2.6);
    if (ring) [k.x, k.y] = [Math.max(-1, Math.min(1, (ring.u - p.u) * 0.7)), Math.max(-1, Math.min(1, (ring.h - p.h) * 0.8))];
  }
  return k;
}
const FLY_AT = 26;
const HANDS_OFF: Keys = { x: 0, y: 0, jump: false, slide: false, boost: false };
const race = (seed: number, how: "good" | "boost" | "none" | "mash", dt = 1 / 60, c = makeCourse(seed)) => {
  const p = newRunner(c, true);
  let missed = 0;
  for (let i = 0; i < 400 / dt && !p.done; i++) {
    const k = how === "none" ? HANDS_OFF : how === "mash" ? { x: Math.sin(i / 25), y: Math.cos(i / 31), jump: i % 40 < 5, slide: i % 90 < 5, boost: true } : drive(c, p, how === "boost");
    step(c, p, k, dt);
    if (!Number.isFinite(p.s + p.u + p.h)) return wrong(`seed ${seed}: lost the player`), { p, c, missed };
    if (p.part === "fly" && (p.h > SKY.high + 0.01 || Math.abs(p.u) > SKY.side + 0.01)) wrong(`seed ${seed}: out of the sky`);
  }
  missed = c.things.filter((t) => t.kind === "ring").length - p.rings;
  return { p, c, missed };
};
const show = (name: string, list: { p: Runner; missed: number }[]) => {
  const t = list.map((x) => x.p.t).sort((a, b) => a - b);
  console.log(name.padEnd(12), `time ${clock(t[0])} to ${clock(t[t.length - 1])}, bumps ${(list.reduce((n, x) => n + x.p.bumps, 0) / list.length).toFixed(1)}, rings missed ${(list.reduce((n, x) => n + x.missed, 0) / list.length).toFixed(1)}, caught the runaway ${list.filter((x) => x.p.caught).length} of ${list.length}, at ${(list.reduce((n, x) => n + (x.p.caught ? x.p.caught / x.p.t : 0), 0) / Math.max(1, list.filter((x) => x.p.caught).length)).toFixed(2)} of the way`);
};
const seeds = Array.from({ length: +(process.argv[2] ?? 200) }, (_, i) => i * 7919 + (i % 2));
for (const how of ["good", "boost", "none", "mash"] as const) {
  const all = seeds.map((s) => race(s, how)!);
  show(how, all as never);
  all.forEach((x, i) => {
    if (!x.p.done) wrong(`seed ${seeds[i]} ${how}: never finished`);
    if (how === "good" && x.p.bumps > 1) wrong(`seed ${seeds[i]}: ${x.p.bumps} bumps driving well (${firstPart(seeds[i])} first)`);
  });
}
// A slow computer has to get about the same race as a fast one.
for (const s of seeds.slice(0, 40)) {
  const [a, b] = [race(s, "good", 1 / 60)!, race(s, "good", 1 / 25)!];
  if (Math.abs(a.p.t - b.p.t) > 2.5) wrong(`seed ${s}: ${a.p.t.toFixed(1)} s smooth, ${b.p.t.toFixed(1)} s choppy`);
}
const c = makeCourse(8);
if (JSON.stringify(c) !== JSON.stringify(makeCourse(8))) wrong("the same number made two courses");
if (partAt(c, 1) !== "run" || partAt(makeCourse(9), 1) !== "fly") wrong("the first part is mixed up");

/* The district's tracks */
for (const id of Object.keys(TRACKS) as TrackId[]) {
  const c = TRACKS[id];
  for (const how of ["good", "boost", "none", "mash"] as const) {
    const x = race(1, how, 1 / 60, c)!;
    console.log(id.padEnd(11), how.padEnd(5), `${clock(x.p.t)}, bumps ${x.p.bumps}, rings missed ${x.missed}, dodges ${x.p.dodges}`);
    if (!x.p.done) wrong(`${id} ${how}: never finished`);
    if (how === "good" && x.p.bumps > 1) wrong(`${id}: ${x.p.bumps} bumps driving well`);
  }
  // Nothing solid may stand in the lane, unless the track put it there.
  const at = { x: 0, z: 0, yaw: 0 };
  const big = [...BUILDINGS, ...Object.values(HUBS)];
  // And no planter, park wall or glass house stands where people run.
  if (c.first === "run")
    for (let s = 0; s < c.end + AFTER / 2; s += 1)
      for (const k of [-1, 0, 1]) {
        place(c, s, k * roadAt(c, s), at);
        for (const [x, z, w, d] of [...BEDS.map((b) => [b.x, b.z, b.w, b.d]), ...BLOCKS, ...GREENHOUSES.map((g) => [g.x, g.z, g.w, g.d])]) if (Math.abs(at.x - x) < w + 0.3 && Math.abs(at.z - z) < d + 0.3) wrong(`${id}: something at ${x}, ${z} is in the way at ${s} m`);
      }
  const seen = new Set<string>();
  for (let s = -8; s < c.end + (id === "sky-dash" ? 0 : AFTER / 2); s += 1)
    for (const k of [-1, -0.5, 0, 0.5, 1]) {
      const run = c.first === "run";
      place(c, s, k * roadAt(c, s), at);
      for (const b of big) {
        const inside = b.style === "tower" ? Math.hypot(at.x - b.x, at.z - b.z) < b.w + 0.4 : Math.abs(at.x - b.x) < b.w + 0.2 && Math.abs(at.z - b.z) < b.d + 0.2;
        if (inside && b.h > (run ? 0 : floorAt(c, s) + SKY.low)) seen.add(`${id}: a ${b.style} at ${b.x.toFixed(0)}, ${b.z.toFixed(0)} is in the lane at ${s} m`);
      }
    }
  [...seen].slice(0, 12).forEach(wrong);
}
if (SOLIDS.some((s) => s.some((n) => n !== undefined && !Number.isFinite(n)))) wrong("a building has a broken number");
console.log(bad ? `${bad} wrong` : "Skyline Run checks out.");
process.exit(bad ? 1 : 0);
