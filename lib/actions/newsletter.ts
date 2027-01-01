"use server";

import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { alertStaff, deliver, unsubscribeHeaders, unsubscribeUrl } from "@/lib/email/notify";
import { newsletterWelcome } from "@/lib/email/messages";
import { TEEN_ASKED_LOG, TEEN_WAITING } from "@/lib/teen-waitlist";
import type { NewsletterSubscriber, NewsletterSubscriberInsert } from "@/types/database";

export interface ActionResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
}

/** The welcome email, sent after the response for new and returning subscribers. */
function welcome(email: string, source?: string) {
  after(() =>
    deliver(email, newsletterWelcome({ source, unsubscribeUrl: unsubscribeUrl(email, "newsletter") }), {
      tag: "newsletter-welcome",
      headers: unsubscribeHeaders(email, "newsletter"),
    }).then(() => undefined)
  );
}

// Forms that promise an email about one thing. What someone asked for is kept in
// `interests`, so it isn't lost when they're already on the list.
const INTERESTS = new Set(["travis", "events", "the-dad-reset", "crown-work", "movies-on-the-menu", TEEN_WAITING]);

/** A parent is waiting for a teen class: keep the date they asked and tell the team. */
function tellStaff(id: string, email: string, source?: string) {
  if (source !== TEEN_WAITING) return;
  after(async () => {
    const { error } = await createAdminClient()
      .from("activities")
      .insert({ activity_type: TEEN_ASKED_LOG, description: "A parent joined the teen class waiting list", metadata: { subscriber_ids: [id] } });
    if (error) console.error("Logging a teen class request failed:", error);
    await alertStaff({
      tag: "teen-classes",
      subject: "Teen classes: a parent wants to hear first",
      heading: "A parent wants to hear about teen classes",
      summary: "Someone asked on the Families page for an email when the next teen class opens.",
      rows: [["Email", email]],
      adminPath: "/teen-waitlist",
      adminLabel: "Open the waiting list",
      replyTo: email,
      todo: "When a teen class has dates, email everyone on the list.",
    });
  });
}

export async function subscribeToNewsletter(
  rawEmail: string,
  source?: string
): Promise<ActionResult<NewsletterSubscriber>> {
  const email = rawEmail.trim().toLowerCase();
  try {
    const adminClient = createAdminClient();

    // Check if already subscribed
    const { data: existing } = await adminClient
      .from("newsletter_subscribers")
      .select("id, is_active, interests")
      .eq("email", email)
      .single();

    const interest = source && INTERESTS.has(source) ? source : null;

    if (existing) {
      const had: string[] = existing.interests ?? [];
      const isNew = !!interest && !had.includes(interest);
      const interests = isNew ? [...had, interest] : had;
      if (existing.is_active) {
        if (isNew) {
          const { error } = await adminClient.from("newsletter_subscribers").update({ interests }).eq("id", existing.id);
          if (error) return { success: false, error: error.message };
          welcome(email, source);
          tellStaff(existing.id, email, source);
        }
        return { success: true, data: existing as NewsletterSubscriber };
      }
      // Reactivate subscription
      const { data, error } = await adminClient
        .from("newsletter_subscribers")
        .update({ is_active: true, unsubscribed_at: null, interests: interests.length ? interests : null })
        .eq("id", existing.id)
        .select()
        .single();

      if (error) {
        return { success: false, error: error.message };
      }

      welcome(email, source);
      if (isNew) tellStaff(existing.id, email, source);
      return { success: true, data };
    }

    // Create new subscription
    const subscriberData: NewsletterSubscriberInsert = {
      email,
      source: source || "website",
      is_active: true,
      confirmed: false,
      interests: interest ? [interest] : null,
      first_name: null,
      last_name: null,
      confirmed_at: null,
      unsubscribed_at: null,
      unsubscribe_reason: null,
    };

    const { data, error } = await adminClient
      .from("newsletter_subscribers")
      .insert(subscriberData)
      .select()
      .single();

    if (error) {
      console.error("Error subscribing to newsletter:", error);
      return { success: false, error: error.message };
    }

    welcome(email, source);
    tellStaff(data.id, email, source);
    return { success: true, data };
  } catch (error) {
    console.error("Error in subscribeToNewsletter:", error);
    return { success: false, error: "Failed to subscribe" };
  }
}

export async function unsubscribeFromNewsletter(
  email: string,
  reason?: string
): Promise<ActionResult> {
  try {
    const adminClient = createAdminClient();

    const { error } = await adminClient
      .from("newsletter_subscribers")
      .update({
        is_active: false,
        unsubscribed_at: new Date().toISOString(),
        unsubscribe_reason: reason || null,
      })
      .eq("email", email);

    if (error) {
      console.error("Error unsubscribing:", error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error("Error in unsubscribeFromNewsletter:", error);
    return { success: false, error: "Failed to unsubscribe" };
  }
}
