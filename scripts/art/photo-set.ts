// Builds the site photo set described in art/photos/set.json.
//
//   npx tsx scripts/art/photo-set.ts generate   # makes any missing candidates (spends credits)
//   npx tsx scripts/art/photo-set.ts sheet      # contact sheet of every candidate
//   npx tsx scripts/art/photo-set.ts install    # writes the JPEGs into public/
//
// Candidates land in art/photos/candidates/set/<name>.webp (git-ignored).
// `install` crops each to the size of the file it replaces (or 2200 wide at
// its aspect for a new file), so pages keep their layout.

import { spawn } from "child_process";
import { existsSync, readFileSync, mkdirSync, readdirSync } from "fs";
import path from "path";
import sharp from "sharp";
import { aiXmp } from "./provenance";

/** `real: true` marks a spot that now holds a real photo: generate and install skip it. */
type Photo = { out: string; aspect: string; from?: string; scene?: string; real?: boolean };
const SET: { photos: Photo[] } = JSON.parse(readFileSync("art/photos/set.json", "utf8"));
const STYLE = readFileSync("art/photos/prompts/_style.txt", "utf8").trim();
const CAND = "art/photos/candidates";
const SETDIR = `${CAND}/set`;
const CONCURRENCY = 3;

const name = (p: Photo) => path.basename(p.out).replace(/\.(jpe?g|png|webp)$/, "");
function source(p: Photo): string | null {
  if (p.from) return `${CAND}/${p.from}`;
  const hit = existsSync(SETDIR) ? readdirSync(SETDIR).find((f) => f.startsWith(`${name(p)}.`)) : undefined;
  return hit ? `${SETDIR}/${hit}` : null;
}

function run(p: Photo): Promise<void> {
  return new Promise((resolve) => {
    const args = ["tsx", "scripts/art/generate.ts", "--id", name(p), "--out", SETDIR, "--model", "nano_banana_pro"];
    args.push("--aspect", p.aspect, "--res", "2k", "--prompt", `${p.scene}\n\n${STYLE}`);
    const child = spawn("npx", args, { stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    child.on("close", (code) => {
      console.log(code === 0 ? out.trim().split("\n").pop() : `FAILED ${name(p)}: ${out.trim().slice(-400)}`);
      resolve();
    });
  });
}

async function generate() {
  mkdirSync(SETDIR, { recursive: true });
  const todo = SET.photos.filter((p) => p.scene && !p.real && !source(p));
  console.log(`${todo.length} to generate (about ${todo.length * 2} credits)`);
  let i = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (i < todo.length) await run(todo[i++]);
    }),
  );
}

function ratio(aspect: string) {
  const [a, b] = aspect.split(":").map(Number);
  return a / b;
}

async function install() {
  for (const p of SET.photos) {
    if (p.real) {
      console.log(`real photo, left alone: ${p.out}`);
      continue;
    }
    const src = source(p);
    if (!src) {
      console.log(`missing ${name(p)}`);
      continue;
    }
    const dest = `public${p.out}`;
    let w = 2200;
    let h = Math.round(w / ratio(p.aspect));
    if (existsSync(dest)) {
      const m = await sharp(dest).metadata();
      w = m.width!;
      h = m.height!;
    }
    mkdirSync(path.dirname(dest), { recursive: true });
    await sharp(src).resize(w, h, { fit: "cover", position: "attention" }).jpeg({ quality: 82, mozjpeg: true }).withXmp(aiXmp()).toFile(dest + ".tmp");
    const { renameSync } = await import("fs");
    renameSync(dest + ".tmp", dest);
    console.log(`${dest} <- ${src} (${w}x${h})`);
  }
}

async function sheet() {
  const files = SET.photos.map(source).filter((s): s is string => !!s);
  const child = spawn("npx", ["tsx", "scripts/art/sheet.ts", "art/photos/sheets/set.jpg", ...files], {
    stdio: "inherit",
    env: { ...process.env, SHEET_COLS: "6", SHEET_CELL: "360" },
  });
  await new Promise((r) => child.on("close", r));
}

const cmd = process.argv[2];
(cmd === "generate" ? generate() : cmd === "install" ? install() : cmd === "sheet" ? sheet() : Promise.reject(new Error("generate | sheet | install"))).catch(
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
