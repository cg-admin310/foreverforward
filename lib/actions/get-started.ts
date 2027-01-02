"use server";

// "Get started": an adult tells us who they are and gets their private page by
// email. The answer is the same whether or not we know them, so nobody can use
// it to find out who is a client. With a phone number and no email, they're
// saved in Leads and the team gets a note to call them instead.

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { alertStaff } from "@/lib/email/notify";
import { SLOW_DOWN, underLimit } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { welcomeAdult } from "@/lib/travis/client";

const REASONS = ["Better work or a new career", "Learning tech", "Support as a parent", "Something else"] as const;
const Form = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(120),
  email: z.union([z.literal(""), z.email("Enter a full email address, like name@example.com.").max(200)]),
  phone: z.string().trim().max(40),
  reason: z.enum(REASONS, "Pick what brings you here."),
  adult: z.literal(true, "This form is for people 18 and older."),
  website: z.string(),
});
const digits = (phone: string) => phone.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");

/** Saves a call back in Leads. Asking twice updates the one that's waiting. Returns its id, or null if it didn't save. */
async function saveCallBack(name: string, phone: string, reason: string): Promise<string | null> {
  try {
    const db = createAdminClient();
    const [first, ...rest] = name.split(/\s+/);
    const lead = { first_name: first, last_name: rest.join(" "), notes: `Get started: call them back, they left no email.\nWhat brings them: ${reason}.` };
    const { data: waiting } = await db.from("leads").select("id").eq("phone", phone).eq("source", "get_started").eq("status", "new").limit(1).maybeSingle();
    const { data, error } = waiting
      ? await db.from("leads").update(lead).eq("id", waiting.id).select("id").single()
      : await db.from("leads").insert({ ...lead, email: "", phone, lead_type: "program", status: "new", source: "get_started" }).select("id").single();
    if (error) throw error;
    revalidatePath("/leads");
    return data.id;
  } catch (err) {
    console.error("Saving a call back failed:", err);
    return null;
  }
}

export type GetStartedInput = { name: string; email: string; phone: string; reason: string; adult: boolean; website: string };

export async function getStarted(input: GetStartedInput): Promise<{ success: true } | { success: false; error: string; field?: string }> {
  const r = Form.safeParse({ ...input, email: input.email.trim() });
  if (!r.success) return { success: false, error: r.error.issues[0]?.message ?? "Check the form and try again.", field: String(r.error.issues[0]?.path[0] ?? "") };
  const d = r.data;
  // The hidden field only bots fill in.
  if (d.website) return { success: true };
  if (!(await underLimit("get-started", 10))) return { success: false, error: SLOW_DOWN };
  if (!d.email) {
    if (!d.phone) return { success: false, error: "Enter an email or a phone number, so we can reach you.", field: "email" };
    if (digits(d.phone).length !== 10) return { success: false, error: "Enter a 10-digit phone number, including the area code.", field: "phone" };
    // No email means no private page. Say yes only once the request is saved or
    // the team has the note.
    const n = digits(d.phone);
    const phone = `(${n.slice(0, 3)}) ${n.slice(3, 6)}-${n.slice(6)}`;
    const leadId = await saveCallBack(d.name, phone, d.reason);
    const told = await alertStaff({
      tag: "get-started",
      subject: `Get started, call back: ${d.name}`,
      heading: "Someone wants a call back.",
      summary: `${d.name} filled in the Get started form with a phone number and no email.`,
      rows: [["Name", d.name], ["Phone", phone], ["What brings them", d.reason]],
      adminPath: leadId ? `/leads/${leadId}` : "/travis",
      adminLabel: leadId ? "Open in Leads" : "Open cases",
      todo: `Call them.${leadId ? "" : " This didn't save to Leads, so this email is the only record."} They have no case yet: add one once you have an email for them.`,
    }).catch((err) => {
      console.error("Get started (phone) failed:", err);
      return false;
    });
    return leadId || told ? { success: true } : { success: false, error: "That didn't send. Try again, or call (323) 970-7083." };
  }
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
