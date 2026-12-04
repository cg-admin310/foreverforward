// Turns the private proposal files into SQL for the live database:
//   npx tsx scripts/proposals/sync.ts <out.sql> [dir]
// Each file becomes an upsert into sponsor_proposals (migration 024). With
// --amounts, the packet's suggested gifts (docs/private/packet.json) become the
// sponsor_settings row 'packet-amounts' too (migration 025). Keys, content and
// amounts stay out of the repository: the files live in the git-ignored
// docs/private, and the SQL goes wherever you point it.

import { readdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import type { Proposal } from "../../lib/proposals/types";

const argv = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const withAmounts = process.argv.includes("--amounts");
const out = argv[0];
const dir = argv[1] ?? path.join("docs", "private", "proposals");
if (!out) {
  console.error("Usage: npx tsx scripts/proposals/sync.ts <out.sql> [dir]");
  process.exit(1);
}

const rows = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .map((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8")) as Proposal);

const tag = "$pp$";
const sql = [
  "BEGIN;",
  ...rows.map((p) => {
    const json = JSON.stringify(p);
    if (json.includes(tag)) throw new Error(`${p.company}: content contains ${tag}`);
    return `INSERT INTO sponsor_proposals (key, company, data, active, updated_at)
VALUES ('${p.key}', ${tag}${p.company}${tag}, ${tag}${json}${tag}::jsonb, TRUE, NOW())
ON CONFLICT (key) DO UPDATE SET company = EXCLUDED.company, data = EXCLUDED.data, updated_at = NOW();`;
  }),
  ...(withAmounts
    ? (() => {
        const json = readFileSync(path.join("docs", "private", "packet.json"), "utf8");
        JSON.parse(json); // must be valid
        if (json.includes(tag)) throw new Error(`packet.json contains ${tag}`);
        return [
          `INSERT INTO sponsor_settings (id, data, updated_at) VALUES ('packet-amounts', ${tag}${json.trim()}${tag}::jsonb, NOW())
ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW();`,
        ];
      })()
    : []),
  "COMMIT;",
].join("\n");
writeFileSync(out, sql + "\n");
console.log(`Wrote ${rows.length} proposal(s)${withAmounts ? " and the packet amounts" : ""} to ${out}`);
