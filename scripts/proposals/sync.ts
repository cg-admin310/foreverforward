// Turns the private proposal files into SQL for the live database:
//   npx tsx scripts/proposals/sync.ts <out.sql> [dir]
// Each file becomes an upsert into sponsor_proposals (migration 024). Keys
// and content stay out of the repository: the files live in the git-ignored
// docs/private/proposals, and the SQL goes wherever you point it.

import { readdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import type { Proposal } from "../../lib/proposals/types";

const out = process.argv[2];
const dir = process.argv[3] ?? path.join("docs", "private", "proposals");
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
  "COMMIT;",
].join("\n");
writeFileSync(out, sql + "\n");
console.log(`Wrote ${rows.length} proposal(s) to ${out}`);
