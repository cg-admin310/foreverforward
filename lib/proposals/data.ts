// Reading the private pages by key, and the private packet amounts. Server only.
//
// Production reads the sponsor_proposals and sponsor_settings tables with the
// service role (neither has public policies). In development, when the
// database doesn't have the row, the pages fall back to git-ignored files in
// docs/private/ and to made-up samples, so they can be built without a
// database.

import { createAdminClient } from "@/lib/supabase/admin";
import { SAMPLE_PACKETS, SAMPLE_PROPOSAL } from "./sample";
import type { PacketAmounts, PacketRequest, Proposal } from "./types";

const KEY = /^[a-z0-9-]{8,80}$/;
const dev = process.env.NODE_ENV !== "production";

type Row = { key: string; data: unknown; active: boolean; kind?: string | null };

async function readRow(key: string): Promise<Row | null> {
  try {
    const db = createAdminClient();
    // "*" rather than naming kind: before migration 025 runs, the column isn't there yet.
    const { data, error } = await db.from("sponsor_proposals").select("*").eq("key", key).maybeSingle();
    if (!error && data) return data as Row;
  } catch {
    // No database here (local development without Supabase): fall through.
  }
  return null;
}

/** A printer-maker proposal (/proposals/<key>). */
export async function getProposal(key: string): Promise<Proposal | null> {
  if (!KEY.test(key)) return null;
  const row = await readRow(key);
  if (row) return row.active && (row.kind ?? "printer") === "printer" ? ({ ...(row.data as Proposal), key: row.key } as Proposal) : null;
  if (!dev) return null;
  if (key === SAMPLE_PROPOSAL.key) return SAMPLE_PROPOSAL;
  return readLocal<Proposal>("proposals", key);
}

/** A person's sponsorship packet (/packet/<key>). */
export async function getPacket(key: string): Promise<PacketRequest | null> {
  if (!KEY.test(key)) return null;
  const row = await readRow(key);
  if (row) return row.active && row.kind === "packet" ? ({ ...(row.data as PacketRequest), key: row.key, kind: "packet" } as PacketRequest) : null;
  if (!dev) return null;
  const sample = SAMPLE_PACKETS.find((s) => s.key === key);
  if (sample) return sample;
  return readLocal<PacketRequest>("packets", key);
}

/** The suggested gift per option. Empty when none are set: the page then shows no amounts. */
export async function getPacketAmounts(): Promise<PacketAmounts> {
  try {
    const db = createAdminClient();
    const { data, error } = await db.from("sponsor_settings").select("data").eq("id", "packet-amounts").maybeSingle();
    if (!error && data?.data) return data.data as PacketAmounts;
  } catch {
    // No database here: fall through.
  }
  if (!dev) return {};
  try {
    const { readFile } = await import("node:fs/promises");
    const path = await import("node:path");
    return JSON.parse(await readFile(path.join(process.cwd(), "docs", "private", "packet.json"), "utf8")) as PacketAmounts;
  } catch {
    return {};
  }
}

async function readLocal<T extends { key: string }>(folder: string, key: string): Promise<T | null> {
  try {
    const { readdir, readFile } = await import("node:fs/promises");
    const path = await import("node:path");
    const dir = path.join(process.cwd(), "docs", "private", folder);
    for (const file of await readdir(dir)) {
      if (!file.endsWith(".json")) continue;
      const p = JSON.parse(await readFile(path.join(dir, file), "utf8")) as T;
      if (p.key === key) return p;
    }
  } catch {
    // No local files.
  }
  return null;
}
