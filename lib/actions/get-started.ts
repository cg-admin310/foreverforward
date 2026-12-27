"use server";

// "Get started": an adult tells us who they are and gets their private page by
// email. The answer is the same whether or not we know them, so nobody can use
// it to find out who is a client.

import { after } from "next/server";
import { z } from "zod";
import { alertStaff } from "@/lib/email/notify";
import { createAdminClient } from "@/lib/supabase/admin";
import { welcomeAdult } from "@/lib/travis/client";

const REASONS = ["Better work or a new career", "Learning tech", "Support as a parent", "Something else"] as const;
const Form = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(120),
  email: z.email("Enter a full email address, like name@example.com.").max(200),
  phone: z.string().trim().max(40),
  reason: z.enum(REASONS, "Pick what brings you here."),
  adult: z.literal(true, "This form is for people 18 and older."),
  website: z.string(),
});
export type GetStartedInput = { name: string; email: string; phone: string; reason: string; adult: boolean; website: string };

export async function getStarted(input: GetStartedInput): Promise<{ success: true } | { success: false; error: string; field?: string }> {
  const r = Form.safeParse(input);
  if (!r.success) return { success: false, error: r.error.issues[0]?.message ?? "Check the form and try again.", field: String(r.error.issues[0]?.path[0] ?? "") };
  const d = r.data;
  // The hidden field only bots fill in.
  if (d.website) return { success: true };
  // After the response, so how long it takes says nothing either.
  after(async () => {
    const sent = await welcomeAdult(createAdminClient(), { name: d.name, email: d.email, phone: d.phone, note: `From the website. What brings them: ${d.reason}.` }).catch((err) => {
      console.error("Get started failed:", err);
      return false;
    });
    await alertStaff({
      tag: "get-started",
      subject: `Get started: ${d.name}`,
      heading: "Someone wants to get started.",
      summary: `${d.name} filled in the Get started form.`,
      rows: [["Name", d.name], ["Email", d.email], ["Phone", d.phone], ["What brings them", d.reason], ["Their private page", sent ? "Emailed to them" : "Did NOT go out"]],
      adminPath: "/travis",
      adminLabel: "Open cases",
      replyTo: d.email,
      todo: sent ? "They can book a time themselves. If they don't in a day or two, call them." : "Reach out yourself: their email didn't go out, or they've already asked three times today.",
    });
  });
  return { success: true };
}
