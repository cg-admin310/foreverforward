// Reading a proposal by its private key. Server only.
//
// Production reads the sponsor_proposals table with the service role (the
// table has no public policies). In development, when the database doesn't
// have the row, the page falls back to the git-ignored files in
// docs/private/proposals/*.json, and to the made-up sample, so the page can be
// built without a database.

import { createAdminClient } from "@/lib/supabase/admin";
import { SAMPLE_PROPOSAL } from "./sample";
import type { Proposal } from "./types";

const KEY = /^[a-z0-9-]{8,80}$/;

export async function getProposal(key: string): Promise<Proposal | null> {
  if (!KEY.test(key)) return null;
  try {
    const db = createAdminClient();
    const { data, error } = await db.from("sponsor_proposals").select("key, data, active").eq("key", key).maybeSingle();
    if (!error && data) return data.active ? ({ ...(data.data as Proposal), key: data.key } as Proposal) : null;
  } catch {
    // No database here (local development without Supabase): fall through.
  }
  if (process.env.NODE_ENV === "production") return null;
  if (key === SAMPLE_PROPOSAL.key) return SAMPLE_PROPOSAL;
  return readLocal(key);
}

async function readLocal(key: string): Promise<Proposal | null> {
  try {
    const { readdir, readFile } = await import("node:fs/promises");
    const path = await import("node:path");
    const dir = path.join(process.cwd(), "docs", "private", "proposals");
    for (const file of await readdir(dir)) {
      if (!file.endsWith(".json")) continue;
      const p = JSON.parse(await readFile(path.join(dir, file), "utf8")) as Proposal;
      if (p.key === key) return p;
    }
  } catch {
    // No local files.
  }
  return null;
}
