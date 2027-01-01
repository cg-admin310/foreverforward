import "server-only";
// Slows down a flood of the same request from one address. It counts per
// running copy of the site, so it's a speed bump, not a wall: the wall is the
// firewall in Vercel. Keep limits loose. A whole school or an event shares one
// address.

import { headers } from "next/headers";

const hits = new Map<string, number[]>();

/** False when this address has done `what` too many times in the last ten minutes. */
export async function underLimit(what: string, max = 30): Promise<boolean> {
  const h = await headers();
  const who = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "anon";
  const key = `${what}:${who}`;
  const now = Date.now();
  const mine = (hits.get(key) ?? []).filter((t) => now - t < 600_000);
  if (mine.length >= max) return false;
  if (hits.size > 5000) hits.clear();
  hits.set(key, [...mine, now]);
  return true;
}

export const SLOW_DOWN = "That's a lot at once. Wait a few minutes and try again, or call us at (323) 970-7083.";
