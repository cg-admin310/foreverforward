import "server-only";
// The giving list (/giving/<key>): one general page of everything a gift can
// pay for, with the suggested gifts. It isn't made for one person like a
// packet, and it isn't a page on the site: nothing links to it, search engines
// are told to stay away, and it only opens with the key in the link staff
// send. The key is a signature only this server can make, so it is never in
// the code or the database. "Make a new link" raises the number it signs, and
// every older link stops working.

import { createHmac, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/site";

const ROW = "giving-list";

function secret(): string {
  const s = process.env.EMAIL_LINK_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (s) return s;
  if (process.env.NODE_ENV !== "production") return "dev-only-secret";
  throw new Error("No secret to sign the giving list link with");
}

const keyFor = (version: number) => `list-${createHmac("sha256", secret()).update(`giving-list:${version}`).digest("hex").slice(0, 32)}`;

/** Which link is the live one. 1 until staff make a new link. */
export async function givingVersion(): Promise<number> {
  try {
    const { data, error } = await createAdminClient().from("sponsor_settings").select("data").eq("id", ROW).maybeSingle();
    const v = !error && (data?.data as { version?: unknown } | null)?.version;
    if (typeof v === "number" && Number.isInteger(v) && v >= 1) return v;
  } catch {
    // No database here: the first link.
  }
  return 1;
}

/** Retires every link sent so far. False when it couldn't be saved. */
export async function raiseGivingVersion(): Promise<boolean> {
  const next = (await givingVersion()) + 1;
  try {
    const { error } = await createAdminClient().from("sponsor_settings").upsert({ id: ROW, data: { version: next }, updated_at: new Date().toISOString() });
    return !error;
  } catch {
    return false;
  }
}

export const givingPath = async () => `/giving/${keyFor(await givingVersion())}`;
export const givingUrl = async () => siteUrl(await givingPath());

/** Is this the key in the link staff send now? */
export async function isGivingKey(key: string): Promise<boolean> {
  if (!/^list-[0-9a-f]{32}$/.test(key)) return false;
  const want = Buffer.from(keyFor(await givingVersion()));
  const got = Buffer.from(key);
  return want.length === got.length && timingSafeEqual(want, got);
}
