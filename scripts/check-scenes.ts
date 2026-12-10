/**
 * Checks for the interactive scenes, without a browser or a database:
 *
 *   npm run check:scenes
 *
 * For every scene in the registry (components/network/scenes/index.tsx):
 * - it has its parts: index.tsx, view-3d.tsx, view-flat.tsx, model.ts, copy.ts
 * - it's listed in the staff gallery and has a name on the syllabus
 * - every "Try this" task it lists is one it can mark done, and every task it
 *   marks is one it lists (so no task is impossible to finish)
 * - the 3D view has at least two things to tap or drag (docs/ART_DIRECTION.md)
 * - the Diagram view has keyboard controls
 * - it resets the pointer cursor if it changes it
 * And every scene used by a course step exists in the registry.
 */
import { readFileSync, existsSync, readdirSync } from "fs";
import { join, resolve } from "path";
import { FATHER_FORWARD } from "./network-content/father-forward";
import { TECH_READY_YOUTH } from "./network-content/tech-ready-youth";
import { FACILITATOR_COURSE } from "./network-content/facilitator-course";
import { PRESS_START } from "./network-content/press-start";

const ROOT = resolve(process.cwd(), "components/network/scenes");

/** Scenes whose one handler is a shared hit box used by many things (say what). */
const SHARED_HIT: Record<string, string> = {
  "data-center": "every element, rack and cooling unit uses the same Hit box",
};
/** Labs that are a document to read, with no 3D view by design (SceneFrame's flatOnly). */
const FLAT_ONLY = new Set(["read-it", "real-or-not", "say-it", "side-by-side", "fast-forward", "the-month"]);
const read = (path: string) => (existsSync(path) ? readFileSync(path, "utf8") : "");

const problems: string[] = [];
const warnings: string[] = [];
let checks = 0;
function expect(ok: boolean, what: string) {
  checks += 1;
  if (!ok) problems.push(what);
}

const registry = read(join(ROOT, "index.tsx"));
const block = registry.slice(registry.indexOf("export const SCENES"));
const scenes = [...block.matchAll(/^\s*"?([a-z0-9-]+)"?\s*:\s*entry\(/gm)].map((m) => m[1]);
expect(scenes.length >= 12, `scene registry readable (found ${scenes.length})`);

const gallery = read(resolve(process.cwd(), "app/(admin)/learning-network/scenes/scene-gallery.tsx"));
const syllabus = read(resolve(process.cwd(), "lib/network/syllabus.ts"));

for (const scene of scenes) {
  const dir = join(ROOT, scene);
  const parts = FLAT_ONLY.has(scene) ? ["index.tsx", "view-flat.tsx", "model.ts"] : ["index.tsx", "view-3d.tsx", "view-flat.tsx", "model.ts"];
  for (const part of parts) {
    expect(existsSync(join(dir, part)), `${scene}: has ${part}`);
  }
  if (!existsSync(join(dir, "copy.ts"))) warnings.push(`${scene}: words still live in the code, not in copy.ts (needed before translation)`);
  expect(new RegExp(`["']?${scene}["']?\\s*:\\s*\\[`).test(gallery), `${scene}: has presets in the staff scene gallery`);
  expect(new RegExp(`(^|[\\s{,])["']?${scene}["']?\\s*:\\s*["']`, "m").test(syllabus), `${scene}: has a name in lib/network/syllabus.ts`);

  const index = read(join(dir, "index.tsx"));
  const listed = new Set([...index.matchAll(/\{\s*id:\s*"([a-z0-9-]+)",\s*label:/g)].map((m) => m[1]));
  const marked = new Set([...index.matchAll(/\bmark\(\s*"([a-z0-9-]+)"/g)].map((m) => m[1]));
  const logic = index + read(join(dir, "model.ts"));
  const marksByValue = /\bmark\(\s*[A-Za-z_]/.test(index);
  for (const id of listed) {
    // Marked by name, or (when marks come from a variable) named somewhere besides the task list.
    const elsewhere = (logic.match(new RegExp(`["']${id}["']`, "g")) ?? []).length > 1;
    expect(marked.has(id) || (marksByValue && elsewhere), `${scene}: task "${id}" is listed but nothing marks it done`);
  }
  for (const id of marked) expect(listed.has(id), `${scene}: marks task "${id}" that isn't in its task list`);

  // Everything in the folder except the controller, the Diagram and plain modules draws the 3D view.
  const threeD = readdirSync(dir)
    .filter((f) => f.endsWith(".tsx") && f !== "index.tsx" && f !== "view-flat.tsx" && !/^(copy|model)\./.test(f))
    .map((f) => read(join(dir, f)))
    .join("\n");
  const handlers = (threeD.match(/\bon(Click|PointerDown|PointerUp)\s*[=:]/g) ?? []).length;
  // A scene may route every tap through one shared hit-box component.
  const shared = SHARED_HIT[scene];
  if (FLAT_ONLY.has(scene)) {
    // Flat-only labs may split the Diagram into helper files; none may draw 3D.
    const threeLib = /from\s+["']@react-three\/|from\s+["']three["']/.test(threeD);
    expect(!threeLib && /flatOnly/.test(index), `${scene}: is flat-only, so it passes flatOnly and has no 3D parts`);
  } else {
    expect(handlers >= 2 || !!shared, `${scene}: the 3D view has ${handlers} tap or drag handler(s) (want 2 or more)`);
  }
  if (/document\.body\.style\.cursor\s*=/.test(threeD)) {
    const resets = /style\.cursor\s*=[^;\n]*(""|'')/.test(threeD) || /setCursor\(\s*(""|''|false)\s*\)/.test(threeD);
    expect(resets, `${scene}: changes the cursor but never resets it`);
  }

  const flat = read(join(dir, "view-flat.tsx"));
  // A flat-only lab may keep its controls in the frame's action bar (index.tsx).
  const controls = FLAT_ONLY.has(scene) ? flat + index : flat;
  const keyboard = /<button\b|<SceneButton\b|onKeyDown\s*[=:]|role="button"|role="application"|tabIndex|<select\b|<input\b/.test(controls);
  expect(keyboard, `${scene}: the Diagram view has no keyboard controls`);
}

for (const course of [FATHER_FORWARD, TECH_READY_YOUTH, FACILITATOR_COURSE, PRESS_START]) {
  for (const ch of course.chapters) {
    for (const item of ch.items) {
      if (item.kind === "interactive") {
        expect(scenes.includes(item.scene), `"${course.title}" step "${item.key}" uses unknown scene "${item.scene}"`);
      }
    }
  }
}

console.log(`Scene check: ${scenes.length} scenes\n`);
if (warnings.length) {
  console.log("To look at (not failures):");
  for (const w of warnings) console.log(`  · ${w}`);
  console.log("");
}
if (problems.length) {
  console.log(`${checks - problems.length} passed, ${problems.length} failed:\n`);
  for (const p of problems) console.log(`  ✗ ${p}`);
  process.exit(1);
}
console.log(`All ${checks} checks passed.`);
