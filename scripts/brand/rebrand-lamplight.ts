// Moves hard-coded colors from the old black/gold/olive palette to Lamplight.
//
//   npx tsx scripts/brand/rebrand-lamplight.ts          # rewrite files
//   npx tsx scripts/brand/rebrand-lamplight.ts --check  # list what would change, exit 1 if anything
//
// Safe to run again: no Lamplight color is also an old color, and surface
// classes are only added once. After merging a branch that still has old
// colors, take that branch's version of the file and run this again.
//
// What it does, in app/, components/ and lib/ (.ts, .tsx, .css):
// 1. Tailwind arbitrary colors (text-[#555555], hover:bg-[#C9A84C]/20, ...).
//    Muted, subtle and accent *text* become surface-aware variables
//    (text-[var(--ff-muted)] etc., defined in app/globals.css), because the
//    same class is used on light and dark sections. Focus rings and focus
//    borders become var(--ff-ring). Everything else maps to a fixed color.
// 2. Bare hex and rgb() values (inline styles, SVG, charts, emails) map to
//    fixed colors.
// 3. Adds .ff-dark / .ff-light next to unprefixed dark and light background
//    classes, so the variables above flip on dark sections.
// 4. On a line with a marigold background, white text becomes midnight
//    (white on marigold is 2:1).

import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const DIRS = ["app", "components", "lib"];
const SKIP = [/^components\/brand\//, /^lib\/brand\//, /^app\/\(brand\)\//];
const CHECK = process.argv.includes("--check");

/** Old color -> Lamplight color (fixed). */
const FIXED: Record<string, string> = {
  "1A1A1A": "0F1E45", // black -> midnight
  "141413": "0A1533", // deepest black -> deep midnight
  "121211": "0F1E45", // ember stage -> midnight stage
  "2D2D2D": "1B2D5C", // raised dark surface
  "444444": "33447A", // borders on dark
  C9A84C: "F2A93B", // gold -> marigold
  E8D48B: "FFC85C", // light gold -> lamplight
  A68A2E: "D98A1C", // dark gold -> deep marigold (fills and gradients)
  "977A22": "0F1E45", // old dark-gold focus color
  FBF6E9: "FEF4E2", // gold-tinted surface
  "5A7247": "2B4C9B", // olive -> secondary blue
  "7A9A63": "5B7FD1",
  "3D5030": "1F3A7A",
  EFF4EB: "E8EEFB",
  FAFAF8: "F5F7FC", // off-white -> paper
  F5F3EF: "ECEFF7", // warm grey -> cool grey
  "555555": "4A5677", // text grey -> muted
  "888888": "5B6785", // light text grey -> subtle
  DDDDDD: "CBD2E3", // border grey -> line
};

/** Old text colors whose right value depends on the surface. */
const TEXT_VARS: Record<string, string> = {
  "555555": "--ff-muted",
  "888888": "--ff-subtle",
  C9A84C: "--ff-accent",
  A68A2E: "--ff-accent",
};

/** Old colors that were focus or ring indicators. */
const RING_COLORS = new Set(["C9A84C", "A68A2E", "977A22", "E8D48B"]);

const RGB: Record<string, string> = {
  "26,26,26": "15,30,69",
  "20,20,19": "10,21,51",
  "201,168,76": "242,169,59",
  "232,212,139": "255,200,92",
  "166,138,46": "217,138,28",
  "90,114,71": "43,76,155",
};

const DARK_BG = ["bg-[#0F1E45]", "bg-[#0A1533]", "bg-[#1B2D5C]", "bg-brand-black", "bg-brand-black-soft"];
const LIGHT_BG = [
  "bg-white",
  "bg-[#FFFFFF]",
  "bg-[#F5F7FC]",
  "bg-[#ECEFF7]",
  "bg-[#FEF4E2]",
  "bg-[#E8EEFB]",
  "bg-brand-offwhite",
  "bg-brand-warm",
  "bg-brand-gold-bg",
  "bg-brand-olive-bg",
];

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

function walk(dir: string, out: string[]) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const rel = relative(ROOT, p);
    if (SKIP.some((r) => r.test(rel + (statSync(p).isDirectory() ? "/" : "")))) continue;
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx?|css)$/.test(name)) out.push(p);
  }
}

const UTIL =
  /((?:[a-z0-9-]+:)*)(text|bg|border(?:-[trblxyse])?|ring|ring-offset|outline|from|via|to|divide|fill|stroke|shadow|decoration|accent|caret|placeholder)-\[#([0-9a-fA-F]{6})\]/g;

function rewrite(src: string, isCss: boolean): string {
  let s = src;

  // 1. Tailwind arbitrary colors.
  s = s.replace(UTIL, (m, variants: string, util: string, hexRaw: string) => {
    const hex = hexRaw.toUpperCase();
    if (!(hex in FIXED)) return m;
    const focus = /(^|:)(focus|focus-visible|focus-within)(:|$)/.test(variants);
    if ((util === "ring" || util === "outline" || (focus && util.startsWith("border"))) && RING_COLORS.has(hex)) {
      return `${variants}${util}-[var(--ff-ring)]`;
    }
    if (util === "text" && hex in TEXT_VARS) return `${variants}text-[var(${TEXT_VARS[hex]})]`;
    return `${variants}${util}-[#${FIXED[hex]}]`;
  });

  // 2. Bare hex values and rgb() triples.
  s = s.replace(/#([0-9a-fA-F]{6})(?![0-9a-fA-F])/g, (m, hexRaw: string) => {
    const hex = hexRaw.toUpperCase();
    if (!(hex in FIXED)) return m;
    if (isCss && hex === "977A22") return "var(--ff-ring)";
    return `#${FIXED[hex]}`;
  });
  s = s.replace(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g, (m, r, g, b) => {
    const to = RGB[`${r},${g},${b}`];
    if (!to) return m;
    const spaced = /,\s/.test(m);
    return m.slice(0, m.indexOf("(") + 1) + (spaced ? to.split(",").join(", ") : to);
  });

  if (isCss) return s;

  // 3. Surface classes next to unprefixed background classes.
  const surface = (classes: string[], marker: string) => {
    for (const c of classes) {
      const re = new RegExp(`(^|[\\s"'\`{])(${esc(c)}(?:/(\\d+))?)(?=[\\s"'\`}]|$)(?! ${marker})`, "gm");
      s = s.replace(re, (m, pre: string, token: string, alpha?: string) => {
        if (alpha && Number(alpha) < 80) return m;
        return `${pre}${token} ${marker}`;
      });
    }
  };
  surface(DARK_BG, "ff-dark");
  surface(LIGHT_BG, "ff-light");

  // 4. White text on marigold fills.
  s = s
    .split("\n")
    .map((line) =>
      /(^|[\s"'`])(bg-\[#F2A93B\]|bg-brand-gold|from-\[#F2A93B\])(?=[\s"'`/])/.test(line)
        ? line.replace(/(^|[\s"'`])text-white(?=[\s"'`])/g, "$1text-[#0F1E45]")
        : line,
    )
    .join("\n");

  return s;
}

const files: string[] = [];
for (const d of DIRS) walk(join(ROOT, d), files);

let changed = 0;
for (const f of files) {
  const src = readFileSync(f, "utf8");
  const out = rewrite(src, f.endsWith(".css"));
  if (out !== src) {
    changed++;
    if (CHECK) console.log(`would change ${relative(ROOT, f)}`);
    else writeFileSync(f, out);
  }
}
console.log(`${CHECK ? "Would change" : "Changed"} ${changed} of ${files.length} files.`);
if (CHECK && changed > 0) process.exit(1);
