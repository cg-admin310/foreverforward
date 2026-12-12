"use server";

// Unsubscribe from the newsletter or from weekly course reminders. The link
// in each email carries a signed token, so it only works for its own address.

import { createAdminClient } from "@/lib/supabase/admin";
import { checkUnsubscribeToken } from "@/lib/email/notify";

export type UnsubscribeList = "newsletter" | "reminders";

export async function unsubscribe(
  list: string,
  rawEmail: string,
  token: string
): Promise<{ success: true } | { success: false; error: string }> {
  const email = rawEmail.trim().toLowerCase();
  if ((list !== "newsletter" && list !== "reminders") || !email || !token) {
    return { success: false, error: "That link isn't complete. Reply to any of our emails and we'll take you off by hand." };
  }
  if (!checkUnsubscribeToken(email, list, token)) {
    return { success: false, error: "That link doesn't match. Reply to any of our emails and we'll take you off by hand." };
  }
  const db = createAdminClient();
  const { error } =
    list === "newsletter"
      ? await db
          .from("newsletter_subscribers")
          .update({ is_active: false, unsubscribed_at: new Date().toISOString(), unsubscribe_reason: "email link" })
          .eq("email", email)
      : await db.from("members").update({ learning_reminders: false }).eq("email", email);
  if (error) return { success: false, error: "That didn't go through. Try again in a minute." };
  return { success: true };
}
