import "server-only";
// A client's private page, opened from an email with no account. The address
// is the link's id plus a signature only this server can make, so the database
// alone isn't enough to open one. /my/<key> trades it for a cookie, which
// keeps the key out of the address bar, page counts and referrers.

import { createHmac, timingSafeEqual } from "node:crypto";
import type { AdminClient } from "@/lib/supabase/admin";
import { emailUrl } from "@/lib/site";

export const CLIENT_COOKIE = "ff_my";
const DAYS = 30;
const DAY = 86_400_000;

function sign(id: string): string {
  const secret = process.env.EMAIL_LINK_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error("No secret to sign client links with");
  return createHmac("sha256", secret).update(`client-link:${id}`).digest("base64url").slice(0, 32);
}

const keyFor = (id: string) => `${id.replace(/-/g, "")}${sign(id)}`;

/** The link id inside a key, if the signature is ours. */
export function readKey(key: string): string | null {
  const m = /^([0-9a-f]{8})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{12})([\w-]{32})$/.exec(key);
  if (!m) return null;
  const id = m.slice(1, 6).join("-");
  const want = Buffer.from(sign(id));
  const got = Buffer.from(m[6]);
  return want.length === got.length && timingSafeEqual(want, got) ? id : null;
}

/** An address for this person's page that works for at least another week. */
export async function clientUrl(db: AdminClient, participantId: string, staffId: string | null = null): Promise<string> {
  const { data: live } = await db
    .from("client_links")
    .select("id")
    .eq("participant_id", participantId)
    .is("revoked_at", null)
    .gt("expires_at", new Date(Date.now() + 7 * DAY).toISOString())
    .order("created_at", { ascending: false })
    .limit(1);
  let id = live?.[0]?.id as string | undefined;
  if (!id) {
    const { data, error } = await db
      .from("client_links")
      .insert({ participant_id: participantId, created_by: staffId, expires_at: new Date(Date.now() + DAYS * DAY).toISOString() })
      .select("id")
      .single();
    if (error) throw new Error(`client link: ${error.message}`);
    id = data.id as string;
  }
  return emailUrl(`/my/${keyFor(id)}`);
}

/** Closes every link this person has, for example when an email went to the wrong address. */
export async function closeLinks(db: AdminClient, participantId: string): Promise<void> {
  await db.from("client_links").update({ revoked_at: new Date().toISOString() }).eq("participant_id", participantId).is("revoked_at", null);
}
