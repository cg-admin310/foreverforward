import "server-only";

import { siteOrigin } from "@/lib/network/safety";
import type { AdminClient } from "@/lib/supabase/admin";

/**
 * A one-time link to the set-password page. Made here, so it doesn't lean on the login service's own emails.
 *
 * `origin`: the site address the link points at. Left out, it is read from the request, which is fine
 * when a signed-in admin is asking. Anything a signed-out visitor can trigger MUST pass the site's own
 * fixed address (EMAIL_SITE_URL), so a forged request can never make us email a link to someone else's site.
 */
export async function passwordLink(db: AdminClient, email: string, type: "invite" | "recovery", fullName?: string, origin?: string): Promise<{ link?: string; userId?: string; taken?: boolean }> {
  const { data, error } = await db.auth.admin.generateLink(type === "invite" ? { type, email, options: { data: { full_name: fullName ?? "" } } } : { type, email });
  if (error || !data?.properties?.hashed_token || !data.user) {
    return { taken: /already|registered|exists/i.test(error?.message ?? "") };
  }
  const link = `${origin ?? (await siteOrigin())}/login/set-password?token_hash=${encodeURIComponent(data.properties.hashed_token)}&type=${type}`;
  return { link, userId: data.user.id };
}
