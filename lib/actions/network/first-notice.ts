"use server";

// "Join the network" on /network: someone asks to hear first when enrollment
// opens for a course (Father Forward, Tech Ready Youth, Money Moves...) and
// about the self-paced courses. It saves a lead (source "network_member") and
// emails the foundation inbox. It is not an account: accounts stay invitation
// only, and a class invitation comes once a class with dates is set.

import { z } from "zod";
import { routeFormSubmission } from "@/lib/actions/lead-routing";
import { sendEmail } from "@/lib/resend";
import { CONTACT_INFO } from "@/lib/constants";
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
const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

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

  // Best effort: the lead is saved either way.
  try {
    await sendEmail({
      to: CONTACT_INFO.email,
      subject: `Learning Network: ${r.name} wants first notice`,
      html: `<p><strong>${escape(r.name)}</strong> (${escape(r.email)}${r.phone ? `, ${escape(r.phone)}` : ""}) joined the Learning Network list.</p>
<p>For: ${FOR_LABEL[r.forWhom]}${r.zip ? ` · ZIP ${escape(r.zip)}` : ""}</p>
<p>Wants to hear about: ${labels.length ? escape(labels.join(", ")) : "anything new"}</p>`,
      replyTo: r.email,
    });
  } catch {
    // Saved in Leads regardless.
  }
  return { success: true };
}
