// Checks the learning paths and the courses they lean on.
//   npm run check:paths
// Every step has to point at something real, and every course question has to
// have its answer in range, different options, and three questions per level.

import { ACADEMY, type Item } from "../lib/lula/academy";
import { PATHS, step } from "../lib/lula/paths";
import { CLASSES } from "../lib/lula/little/classes";
import { PICS } from "../lib/lula/little/pics";
import { EMPTY_SAVE } from "../lib/lula/save";

const bad: string[] = [];
for (const p of PATHS) {
  const seen = new Set<string>();
  for (const s of p.steps) {
    if (!step(s, EMPTY_SAVE)) bad.push(`${p.id}: no ${s[0]} called ${s[1]}`);
    if (seen.has(s.join(":"))) bad.push(`${p.id}: ${s.join(":")} is there twice`);
    seen.add(s.join(":"));
  }
  if (p.steps.length < 4) bad.push(`${p.id}: fewer than four steps`);
}
for (const school of ["middle", "high"] as const) {
  for (const b of ["math", "words", "science", "talk", "mind"]) if (!PATHS.some((p) => p.school === school && p.bucket === b)) bad.push(`${school}: no ${b} path`);
}
for (const c of ACADEMY) {
  if (!PATHS.some((p) => p.school === c.school && p.steps.some(([k, i]) => k === "course" && i === c.id))) bad.push(`${c.id}: not on a ${c.school} path`);
  const ask = (where: string, q: { q: string; options: string[]; right: number; why: string }) => {
    if (q.right < 0 || q.right >= q.options.length) bad.push(`${c.id} ${where}: answer out of range: ${q.q}`);
    if (new Set(q.options).size !== q.options.length) bad.push(`${c.id} ${where}: same option twice: ${q.q}`);
    if (!q.why.trim()) bad.push(`${c.id} ${where}: no reason: ${q.q}`);
  };
  for (const l of c.lessons) {
    l.ask.forEach((q) => ask(l.id, q));
    for (const way of Object.values(l.ways)) if (!way.length) bad.push(`${c.id} ${l.id}: an empty way`);
    if (l.lab && typeof l.lab === "object" && "lines" in l.lab && (l.lab.right < 0 || l.lab.right >= l.lab.lines.length)) bad.push(`${c.id} ${l.id}: lab answer out of range`);
  }
  for (const [name, pool] of [["before", c.before], ["after", c.after]] as [string, Item[]][]) {
    pool.forEach((q) => ask(name, q));
    for (const lv of [1, 2, 3]) if (pool.filter((q) => q.lv === lv).length !== 3) bad.push(`${c.id} ${name}: level ${lv} needs three questions`);
  }
}
const ids = new Set<string>();
for (const k of CLASSES) {
  if (ids.has(k.id)) bad.push(`class ${k.id}: there twice`);
  ids.add(k.id);
  if (k.lessons.length !== 3) bad.push(`class ${k.id}: needs three lessons`);
  for (const l of k.lessons) {
    if (new Set(l.options).size !== 3) bad.push(`class ${k.id}, ${l.t}: same option twice`);
    if (!l.pages.length || !l.why || !l.go) bad.push(`class ${k.id}, ${l.t}: something is empty`);
    for (const pg of l.pages) {
      if (!pg.pic && !pg.solo && !pg.show) bad.push(`class ${k.id}, ${l.t}: a page with no picture`);
      if (pg.pic && !(PICS as readonly string[]).includes(pg.pic)) bad.push(`class ${k.id}, ${l.t}: no picture called ${pg.pic}`);
      if (pg.say.split(/[.!?]/).some((x) => x.trim().split(/\s+/).length > 19)) bad.push(`class ${k.id}, ${l.t}: a sentence is too long for a little kid: ${pg.say}`);
    }
  }
}
if (bad.length) {
  console.error(bad.join("\n"));
  process.exit(1);
}
console.log(`${PATHS.length} paths, ${ACADEMY.length} courses and ${CLASSES.length} little classes check out.`);
