// Checks what Travis and Sprig tell people: every page they name must open, and
// pages with almost no words to read are listed. Run it against a local server:
//   node node_modules/tsx/dist/cli.mjs scripts/check-helpers.ts http://localhost:3000
// Add a folder to also write out both sets of instructions.

import { writeFileSync } from "node:fs";
import Module from "node:module";

const base = process.argv[2] ?? "https://www.4everforward.net";
const out = process.argv[3];

// "server-only" is a marker Next.js provides. There's nothing in it to run.
const loader = Module as unknown as { _load: (id: string, ...rest: unknown[]) => unknown };
const load = loader._load;
loader._load = (id, ...rest) => (id === "server-only" ? {} : load(id, ...rest));

async function main() {
  const { PUBLIC_SYSTEM } = await import("@/lib/travis/public");
  const { pageWords } = await import("@/lib/travis/pages");
  const { SPRIG_SYSTEM } = await import("@/lib/travis/sprig");
  if (out) {
    writeFileSync(`${out}/travis.txt`, PUBLIC_SYSTEM);
    writeFileSync(`${out}/sprig.txt`, SPRIG_SYSTEM);
  }
  const bad: string[] = [];
  const thin: string[] = [];
  const text = PUBLIC_SYSTEM + SPRIG_SYSTEM;
  if (/undefined|\[object|NaN/.test(text)) bad.push("The instructions have a hole in them (undefined, object or NaN).");
  const readable = new Set([...text.matchAll(/^- (\/[\w\-/]+): /gm)].map((m) => m[1]));
  const named = new Set([...text.matchAll(/(?:^|[\s(])(\/[a-z][\w\-/]*(?:\?[\w=&-]+)?(?:#[\w-]+)?)/gm)].map((m) => m[1]));
  const todo = [...named];
  const worker = async () => {
    for (let link = todo.pop(); link; link = todo.pop()) {
      const [path, hash] = link.split("#");
      const res = await fetch(base + path).catch(() => null);
      if (!res?.ok) {
        bad.push(`${link}: ${res?.status ?? "no answer"}`);
        continue;
      }
      const html = await res.text();
      if (hash && hash !== "ask-sprig" && !html.includes(`id="${hash}"`)) bad.push(`${link}: no "${hash}" on that page`);
      if (readable.has(link) && pageWords(html).length < 300) thin.push(link);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  console.log(`${named.size} links, ${readable.size} pages to read. Travis ${PUBLIC_SYSTEM.length} letters, Sprig ${SPRIG_SYSTEM.length}.`);
  if (thin.length) console.log(`  Mostly a game, so the helpers go by its description: ${thin.sort().join(", ")}`);
  bad.sort().forEach((b) => console.log("  " + b));
  if (bad.length) process.exit(1);
}
main();
