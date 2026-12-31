// Races every kind of course with made-up drivers, so no layout can trap anybody.
//   npx tsx scripts/check-skyline.ts
import { clock, firstPart, makeCourse, newRunner, partAt, SKY, step, type Course, type Keys, type Runner } from "../lib/lula/skyline";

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
      if (t.kind === "gap" && far < 3 && far > -1 && !p.air) k.jump = true;
      if (t.kind === "bar" && far < p.speed * 0.3 && far > 0) k.slide = p.slide > 0.5;
    }
  } else {
    const ring = ahead.find((t) => t.kind === "ring");
    if (ring) [k.x, k.y] = [Math.max(-1, Math.min(1, (ring.u - p.u) * 0.7)), Math.max(-1, Math.min(1, (ring.h - p.h) * 0.8))];
  }
  return k;
}
const HANDS_OFF: Keys = { x: 0, y: 0, jump: false, slide: false, boost: false };
const race = (seed: number, how: "good" | "boost" | "none" | "mash", dt = 1 / 60) => {
  const c = makeCourse(seed);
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
const seeds = Array.from({ length: 200 }, (_, i) => i * 7919 + (i % 2));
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
console.log(bad ? `${bad} wrong` : "Skyline Run checks out.");
process.exit(bad ? 1 : 0);
