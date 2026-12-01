// Runs one Higgsfield image generation, downloads the result, and records
// what made it in docs/brand/art-log.json (prompt, model, flags, job id,
// credits, checksum), so every image on the site can be traced and redone.
//
//   npx tsx scripts/art/generate.ts --id block-a --out art/block/candidates \
//     --model nano_banana_pro --aspect 21:9 --res 2k --ref art/block/layout-21x9.png \
//     --prompt-file art/block/prompts/block-a.txt
//
// Optional: --quality high (gpt_image_2), --extra "--background transparent".

import { spawnSync } from "child_process";
import { createHash } from "crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}
function args(name: string): string[] {
  const out: string[] = [];
  process.argv.forEach((a, i) => {
    if (a === `--${name}` && process.argv[i + 1]) out.push(process.argv[i + 1]);
  });
  return out;
}

const id = arg("id");
const outDir = arg("out") ?? "art/block/candidates";
const model = arg("model") ?? "nano_banana_pro";
const promptFile = arg("prompt-file");
const prompt = promptFile ? readFileSync(promptFile, "utf8").trim() : arg("prompt");
if (!id || !prompt) {
  console.error("Need --id and --prompt or --prompt-file");
  process.exit(1);
}

const cli = ["generate", "create", model, "--prompt", prompt, "--wait", "--wait-timeout", "15m", "--json"];
const aspect = arg("aspect");
const res = arg("res");
const quality = arg("quality");
if (aspect) cli.push("--aspect_ratio", aspect);
if (res) cli.push("--resolution", res);
if (quality) cli.push("--quality", quality);
for (const ref of args("ref")) cli.push("--image", ref);
const extra = arg("extra");
if (extra) cli.push(...extra.split(" ").filter(Boolean));

const started = new Date().toISOString();
const run = spawnSync("higgsfield", cli, { encoding: "utf8", maxBuffer: 20 * 1024 * 1024 });
if (run.status !== 0) {
  console.error(run.stderr || run.stdout);
  process.exit(run.status ?? 1);
}

// The CLI prints JSON; find the first result URL and the job id in it.
const text = run.stdout;
let parsed: unknown = null;
try {
  parsed = JSON.parse(text);
} catch {
  // Some versions print progress lines before the JSON.
  const start = text.indexOf("{");
  parsed = start >= 0 ? JSON.parse(text.slice(start)) : null;
}
const flat = JSON.stringify(parsed);
// Prefer the full result over the compressed preview ("min_result_url", which drops transparency).
const url =
  (flat.match(/"result_url"\s*:\s*"(https:\/\/[^"]+)"/) ?? [])[1] ?? (flat.match(/https:\/\/[^"]+\.(?:png|jpg|jpeg|webp)/i) ?? [])[0];
const job = (flat.match(/"(?:id|job_id|jobId)"\s*:\s*"([^"]+)"/) ?? [])[1] ?? null;
const status = (flat.match(/"status"\s*:\s*"([^"]+)"/) ?? [])[1] ?? null;
if (!url) {
  console.error(`No image URL in the result (status ${status}).`);
  console.error(text.slice(0, 2000));
  process.exit(2);
}

async function main() {
  const resp = await fetch(url!);
  if (!resp.ok) throw new Error(`download failed: ${resp.status}`);
  const buf = Buffer.from(await resp.arrayBuffer());
  mkdirSync(outDir, { recursive: true });
  const ext = path.extname(new URL(url!).pathname) || ".png";
  const file = path.join(outDir, `${id}${ext}`);
  writeFileSync(file, buf);

  const logPath = "docs/brand/art-log.json";
  mkdirSync(path.dirname(logPath), { recursive: true });
  const log: unknown[] = existsSync(logPath) ? JSON.parse(readFileSync(logPath, "utf8")) : [];
  log.push({
    id,
    file,
    model,
    aspect: aspect ?? null,
    resolution: res ?? null,
    quality: quality ?? null,
    references: args("ref"),
    extra: extra ?? null,
    prompt,
    job,
    status,
    started,
    sha256: createHash("sha256").update(buf).digest("hex"),
    verdict: "candidate",
  });
  writeFileSync(logPath, JSON.stringify(log, null, 2) + "\n");
  console.log(`${id}: ${file} (${(buf.length / 1024).toFixed(0)} KB, job ${job})`);
}

main().catch((e) => {
  console.error(e);
  process.exit(3);
});
