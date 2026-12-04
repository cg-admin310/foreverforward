// Checks the private proposal files before they go to the database:
//   npx tsx scripts/proposals/check.ts [dir]   (default docs/private/proposals)
// Fails on: a missing field, a match without a https source, a quote of 25
// words or more, a tool in an unknown session, an unknown tier, or a page that
// contains one of its own avoidWords. Warns when the company color is too dim
// to see as a shape on the page's midnight background (3:1, WCAG 1.4.11).

import { readdirSync, readFileSync } from "fs";
import path from "path";
import type { Proposal } from "../../lib/proposals/types";
import { SAMPLE_PROPOSAL } from "../../lib/proposals/sample";

const dir = process.argv[2] ?? path.join("docs", "private", "proposals");
const SESSIONS = ["imagine", "invent", "write", "create"];
const TIERS = ["pilot", "starter", "full", "mobile"];
const BG = "#0A1533";

function lum(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

function strings(v: unknown, out: string[] = []): string[] {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
  else if (v && typeof v === "object") Object.entries(v).forEach(([k, x]) => k !== "avoidWords" && strings(x, out));
  return out;
}

let files: { name: string; p: Proposal }[] = [{ name: "sample", p: SAMPLE_PROPOSAL }];
try {
  files = files.concat(
    readdirSync(dir)
      .filter((f) => f.endsWith(".json"))
      .map((f) => ({ name: f, p: JSON.parse(readFileSync(path.join(dir, f), "utf8")) as Proposal }))
  );
} catch {
  console.log(`No folder at ${dir}; checking the sample only.`);
}

let failed = 0;
for (const { name, p } of files) {
  const errs: string[] = [];
  const warns: string[] = [];
  if (!/^[a-z0-9-]{8,80}$/.test(p.key ?? "")) errs.push("key must be 8 to 80 lowercase letters, digits or dashes");
  for (const f of ["company", "color", "headline", "sub", "cta", "replySubject"] as const) if (!p[f]) errs.push(`missing ${f}`);
  if (!/^#[0-9A-Fa-f]{6}$/.test(p.color ?? "")) errs.push("color must be #RRGGBB");
  else if (contrast(p.color, BG) < 3 && p.look !== "plate") warns.push(`color ${p.color} is ${contrast(p.color, BG).toFixed(2)}:1 on midnight; use look "plate"`);
  if (!p.summary?.ask || !p.summary?.get || !p.summary?.why) errs.push("summary needs ask, get and why");
  if (!Array.isArray(p.matches) || p.matches.length < 2) errs.push("needs at least two matches");
  for (const m of p.matches ?? []) {
    if (!m.source?.url?.startsWith("https://")) errs.push(`match "${m.theirs}" needs a https source`);
    if (m.quote && m.quote.split(/\s+/).length >= 25) errs.push(`quote in "${m.theirs}" is 25 words or more`);
  }
  for (const t of p.tools ?? []) if (!SESSIONS.includes(t.session)) errs.push(`tool "${t.name}" has unknown session ${t.session}`);
  for (const t of p.tiers ?? []) if (!TIERS.includes(t)) errs.push(`unknown tier ${t}`);
  if (!p.printer?.modelName || typeof p.printer.slots !== "number") errs.push("printer needs modelName and slots");
  // Whole words only, so "AI" doesn't match inside "explains".
  const text = strings(p).join("\n");
  for (const w of p.avoidWords ?? []) {
    const re = new RegExp(`(^|[^A-Za-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^A-Za-z0-9])`, "i");
    if (re.test(text)) errs.push(`contains an avoided word: "${w}"`);
  }
  if (errs.length) failed++;
  console.log(`${errs.length ? "FAIL" : "ok  "} ${name} (${p.company})${errs.map((e) => `\n     - ${e}`).join("")}${warns.map((w) => `\n     ! ${w}`).join("")}`);
}
process.exit(failed ? 1 : 0);
