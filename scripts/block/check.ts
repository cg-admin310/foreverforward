// Checks the home page neighborhood without a browser:
// - the sun: sunrise and sunset in South LA land within 4 minutes of the
//   published times on four dates through the year;
// - geometry: every pin, spot, light box, story point and item sits inside the
//   painting;
// - files: every picture the page asks for exists and carries the AI tag;
// - weight: what a phone loads up front stays under budget.
//
//   npm run check:block

import { existsSync, readFileSync, statSync } from "fs";
import { BLOCK, PLACE_CROP, SCREEN, STORY } from "../../lib/data/block";
import { BLOCK_ITEMS } from "../../lib/data/block-items";
import { PHASES, sunPosition } from "../../lib/block/sun";
import plates from "../../lib/data/block-plates.json";

let failures = 0;
const fail = (msg: string) => {
  failures++;
  console.error(`  FAIL ${msg}`);
};
const ok = (msg: string) => console.log(`  ok   ${msg}`);

/* Sun ------------------------------------------------------------------- */

// Published sunrise/sunset for Los Angeles, local time, from timeanddate.com
// (read December 1, 2026; e.g. https://www.timeanddate.com/sun/usa/los-angeles?month=9&year=2026).
// Their point is downtown; ours is South LA, about a quarter minute later.
const SUN = [
  { date: "2026-03-20", offset: -7, rise: "06:56", set: "19:04" },
  { date: "2026-06-21", offset: -7, rise: "05:42", set: "20:07" },
  { date: "2026-09-22", offset: -7, rise: "06:41", set: "18:49" },
  { date: "2026-12-21", offset: -8, rise: "06:54", set: "16:47" },
];
const TOLERANCE_MIN = 4;

/** Minutes after local midnight when the sun's upper edge crosses the horizon (-0.833°). */
function crossing(date: string, offset: number, rising: boolean): number {
  const midnightUtc = Date.parse(`${date}T00:00:00Z`) - offset * 3600_000;
  let prev = sunPosition(new Date(midnightUtc)).elevation;
  for (let m = 1; m < 24 * 60; m++) {
    const e = sunPosition(new Date(midnightUtc + m * 60_000)).elevation;
    if (rising ? prev < -0.833 && e >= -0.833 : prev >= -0.833 && e < -0.833) return m;
    prev = e;
  }
  return NaN;
}
const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

console.log("Sun");
for (const d of SUN) {
  const rise = crossing(d.date, d.offset, true);
  const set = crossing(d.date, d.offset, false);
  const dr = Math.abs(rise - toMin(d.rise));
  const ds = Math.abs(set - toMin(d.set));
  const line = `${d.date}: rise ${fmt(rise)} (published ${d.rise}), set ${fmt(set)} (published ${d.set})`;
  if (dr <= TOLERANCE_MIN && ds <= TOLERANCE_MIN) ok(line);
  else fail(line);
}

/* Geometry --------------------------------------------------------------- */

console.log("Geometry");
const inside = (label: string, p: { x: number; y: number }) => {
  if (p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1) fail(`${label} at (${p.x}, ${p.y}) is outside the painting`);
};
for (const p of BLOCK) {
  inside(`${p.id} pin`, p.pin);
  inside(`${p.id} spot`, p.spot);
  inside(`${p.id} lights`, p.lights);
  inside(`${p.id} lights end`, { x: p.lights.x + p.lights.w, y: p.lights.y + p.lights.h });
}
inside("screen", SCREEN);
inside("screen end", { x: SCREEN.x + SCREEN.w, y: SCREEN.y + SCREEN.h });
inside("dish", STORY.dish);
inside("satellite", STORY.satellite);
for (const it of BLOCK_ITEMS) {
  inside(`item ${it.id}`, it.at);
  if (it.sprite) inside(`item ${it.id} drawing`, { x: it.sprite.x + it.sprite.w, y: it.sprite.bottom });
}
if (!failures) ok(`${BLOCK.length} places, ${BLOCK_ITEMS.length} items, the screen and the story points are inside the painting`);

/* Files ------------------------------------------------------------------ */

console.log("Files");
const pub = (p: string) => `public${p}`;
const need: string[] = [];
for (const ph of PHASES) for (const w of plates.widths) for (const ext of ["avif", "webp"]) need.push(`/images/block/v1/plate-${ph}-${w}.${ext}`);
for (const w of [1600, 2688]) need.push(`/images/block/v1/lights-${w}.webp`);
for (const id of ["bus", "car", "lowrider", "cargo-bike", "robot", "drone"]) need.push(`/images/block/v1/sprite-${id}.webp`);
for (const n of [1, 2, 3, 4, 5]) need.push(`/images/block/v1/screen-${n}.webp`);
for (const p of BLOCK) for (const w of [800, 1200]) for (const ext of ["avif", "webp"]) need.push(`/images/block/v1/${PLACE_CROP[p.id]}-${w}.${ext}`);
for (const it of BLOCK_ITEMS) need.push(it.thumb);
const missing = [...new Set(need)].filter((p) => !existsSync(pub(p)));
const untagged = [...new Set(need)].filter((p) => existsSync(pub(p)) && !readFileSync(pub(p)).includes("digitalsourcetype/"));
missing.forEach((p) => fail(`missing ${p}`));
untagged.forEach((p) => fail(`no AI tag in ${p}`));
if (!missing.length && !untagged.length) ok(`${new Set(need).size} files present and tagged as AI-made`);

/* Weight ----------------------------------------------------------------- */

console.log("Weight");
const kb = (p: string) => statSync(pub(p)).size / 1024;
const heaviestPlate = Math.max(...PHASES.map((ph) => kb(`/images/block/v1/plate-${ph}-1600.avif`)));
const street = ["bus", "car", "lowrider", "cargo-bike", "robot", "drone"].reduce((t, id) => t + kb(`/images/block/v1/sprite-${id}.webp`), 0);
const items = BLOCK_ITEMS.filter((i) => i.sprite).reduce((t, i) => t + kb(i.thumb), 0);
const screen = kb("/images/block/v1/screen-1.webp");
const firstView = heaviestPlate + street + items + screen;
const BUDGET_KB = 1200;
const line = `phone first view about ${firstView.toFixed(0)} KB (painting ${heaviestPlate.toFixed(0)}, street ${street.toFixed(0)}, items ${items.toFixed(0)}, screen ${screen.toFixed(0)}); budget ${BUDGET_KB} KB`;
if (firstView <= BUDGET_KB) ok(line);
else fail(line);

console.log(failures ? `\n${failures} problem(s)` : "\nAll good.");
process.exit(failures ? 1 : 0);
