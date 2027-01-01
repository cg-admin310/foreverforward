"use server";

// "Join the network" on /network: someone asks to hear first when enrollment
// opens for a course (Father Forward, Tech Ready Youth, Money Moves...) and
// about the self-paced courses. It saves a lead (source "network_member") and
// emails the foundation inbox. It is not an account: accounts stay invitation
// only, and a class invitation comes once a class with dates is set.

import { z } from "zod";
import { routeFormSubmission } from "@/lib/actions/lead-routing";
import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { alertStaff, deliver, unsubscribeHeaders, unsubscribeUrl } from "@/lib/email/notify";
import { networkListJoined } from "@/lib/email/messages";
import { FIRST_NOTICE_OPTIONS } from "@/lib/data/learning-network";

const ids = FIRST_NOTICE_OPTIONS.map((o) => o.id) as [string, ...string[]];

const Input = z.object({
  name: z.string().trim().min(2, "Your name, please.").max(120),
  email: z.string().trim().email("An email we can reach you at, please.").max(200),
  phone: z.string().trim().max(40).optional(),
  zip: z.string().trim().max(10).optional(),
  forWhom: z.enum(["me", "teen", "both"]),
  interests: z.array(z.enum(ids)).max(ids.length),
  /** A field people never see: anything in it means a bot filled the form. */
  website: z.string().max(0).optional(),
});

export type FirstNoticeInput = z.input<typeof Input>;

const FOR_LABEL = { me: "Me", teen: "My teen", both: "Me and my teen" } as const;

export async function joinNetworkList(
  input: FirstNoticeInput
): Promise<{ success: true } | { success: false; error: string }> {
  const parsed = Input.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Please check the form and try again." };
  }
  const r = parsed.data;
  if (r.website) return { success: true };

  const [firstName, ...rest] = r.name.split(/\s+/);
  const labels = r.interests.map((id) => FIRST_NOTICE_OPTIONS.find((o) => o.id === id)?.label ?? id);

  const saved = await routeFormSubmission({
    formType: "network_member",
    formData: {
      firstName,
      lastName: rest.join(" "),
      email: r.email,
      phone: r.phone || undefined,
      zip: r.zip || undefined,
      forWhom: FOR_LABEL[r.forWhom],
      interests: labels,
      interestIds: r.interests,
    },
  });
  if (!saved.success) {
    return { success: false, error: "That didn't go through. Please try again, or email us." };
  }

  // A confirmation to them and a note to the inbox, after the response.
  // Best effort: the lead is saved either way.
  const leadId = saved.data?.leadId;
  after(async () => {
    await Promise.all([
      deliver(r.email, networkListJoined({ name: firstName, interests: labels, unsubscribeUrl: unsubscribeUrl(r.email, "newsletter") }), { tag: "network-list", headers: unsubscribeHeaders(r.email, "newsletter") }),
      // They asked to hear from us again, so an old opt-out no longer stops a class invitation.
      createAdminClient().from("newsletter_subscribers").update({ unsubscribed_at: null }).eq("email", r.email.toLowerCase()),
      alertStaff({
        tag: "network-list",
        subject: `Learning Network list: ${r.name}`,
        heading: "Someone wants first notice",
        summary: `${r.name} joined the Learning Network list${labels.length ? ` for ${labels.join(", ")}` : ""}.`,
        rows: [
          ["Name", r.name],
          ["Email", r.email],
          ["Phone", r.phone ?? ""],
          ["ZIP", r.zip ?? ""],
          ["For", FOR_LABEL[r.forWhom]],
          ["Wants to hear about", labels.join(", ") || "Anything new"],
        ],
        adminPath: leadId ? `/leads/${leadId}` : "/leads",
        adminLabel: "Open in Leads",
        replyTo: r.email,
        todo: "When a class with dates is set for one of these courses, send them the invitation.",
      }),
    ]);
  });
  return { success: true };
}
