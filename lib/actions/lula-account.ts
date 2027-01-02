"use server";

// A parent or guardian's own account: their name and phone, and asking a person
// to change their email or close the account. Passwords and signing out happen
// in the browser, with the session they already have. Nothing here touches a kid.

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { after } from "next/server";
import { z } from "zod";
import { routeFormSubmission } from "@/lib/actions/lead-routing";
import { getAuthUser } from "@/lib/auth";
import { detailsChanged } from "@/lib/email/lula";
import { deliver } from "@/lib/email/notify";
import { getViewer } from "@/lib/network/access";
import { createAdminClient } from "@/lib/supabase/admin";

type Result = { success: true } | { success: false; error: string };
const no = (error: string) => ({ success: false as const, error });
const ok = { success: true as const };
const AGAIN = "That didn't save. Try again.";
const SIGN_IN = "Sign in as a parent or guardian first.";

/** The signed-in grown-up with a family account, or null. Never a kid. */
async function me() {
  const [viewer, login] = await Promise.all([getViewer().catch(() => null), getAuthUser().catch(() => null)]);
  if (!viewer?.member.is_active || !login?.email) return null;
  const db = createAdminClient();
  const { data: row } = await db.from("lula_parents").select("phone, verified_at, verified_email").eq("member_id", viewer.member.id).maybeSingle();
  return row ? { db, id: viewer.member.id, name: viewer.member.full_name ?? "", email: login.email.toLowerCase(), phone: (row.phone as string) ?? "" } : null;
}

/** What the account page needs beyond the family page: the phone we have for them. */
export async function loadAccount(): Promise<{ phone: string } | null> {
  const p = await me();
  return p ? { phone: p.phone } : null;
}

const Details = z.object({
  name: z.string().trim().min(2, "Your name, please.").max(120),
  phone: z.string().trim().max(40).regex(/^[\d\s()+.\-x]*$/i, "Check the phone number."),
});
export async function saveDetails(input: unknown): Promise<Result> {
  const p = await me();
  if (!p) return no(SIGN_IN);
  const r = Details.safeParse(input);
  if (!r.success) return no(r.error.issues[0].message);
  const what = [...(r.data.name !== p.name ? [`Your name is now ${r.data.name}.`] : []), ...(r.data.phone !== p.phone ? [r.data.phone ? `Your phone is now ${r.data.phone}.` : "Your phone number was taken off."] : [])];
  if (!what.length) return ok;
  const [a, b] = await Promise.all([
    p.db.from("members").update({ full_name: r.data.name, phone: r.data.phone || null }).eq("id", p.id),
    p.db.from("lula_parents").update({ phone: r.data.phone }).eq("member_id", p.id),
  ]);
  if (a.error || b.error) return no(AGAIN);
  // The kid accounts they made carry their name as the guardian. The consent record keeps the name they gave that day.
  if (r.data.name !== p.name) {
    const { data: kids } = await p.db.from("lula_kids").select("kid_id").eq("parent_id", p.id);
    if (kids?.length) await p.db.from("members").update({ guardian_name: r.data.name }).in("id", kids.map((k) => k.kid_id as string));
  }
  after(() => deliver(p.email, detailsChanged({ name: r.data.name, what }), { tag: "lula-account" }));
  revalidatePath("/lula", "layout");
  return ok;
}

/** One ask at a time: a second one inside ten minutes is the same person pressing twice. */
const askedKey = (what: string) => `lula_asked_${what}`;
const justAsked = async (what: string) => !!(await cookies()).get(askedKey(what));
/** Only once it's saved, so an ask that failed can be sent again. */
const markAsked = async (what: string) => (await cookies()).set(askedKey(what), "1", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 600, path: "/lula" });
const SENT_ALREADY = "We already have that. A person will write back.";

/**
 * Writes it where staff keep every ask, so it can't get lost in an inbox. That
 * also emails staff, and emails the parent a copy of what they asked, at the
 * address on the account now. So the words have to read right to both.
 */
async function keep(p: { name: string; email: string; phone: string }, subject: string, message: string): Promise<boolean> {
  const [firstName, ...rest] = (p.name || "LULA parent").split(/\s+/);
  const saved = await routeFormSubmission({ formType: "contact", formData: { firstName, lastName: rest.join(" "), email: p.email, phone: p.phone || undefined, topic: "LULA", subject, message } });
  return saved.success;
}

const NewEmail = z.object({ email: z.email("Check the new email address.").max(200).transform((e) => e.toLowerCase()) });
/**
 * Their email is how we know they're the parent: consent, invites and what we
 * send about a kid all hang on it. So a person checks before it changes.
 */
export async function askEmailChange(input: unknown): Promise<Result> {
  const p = await me();
  if (!p) return no(SIGN_IN);
  const r = NewEmail.safeParse(input);
  if (!r.success) return no(r.error.issues[0].message);
  if (r.data.email === p.email) return no("That's the email you already use.");
  if (r.data.email.endsWith(".invalid")) return no("Enter an email you can check.");
  if (await justAsked("email")) return no(SENT_ALREADY);
  const said = `Asked from the account page, signed in.\nSign-in email now: ${p.email}\nNew email asked for: ${r.data.email}\n\nNothing has changed yet. A person checks with you at both addresses first, because this email is how we know you're the parent or guardian. If you didn't ask for this, reply right away and change your password.`;
  if (!(await keep(p, "Change my LULA sign-in email", said))) return no("That didn't go through. Try again, or email hello@4everforward.net.");
  await markAsked("email");
  return ok;
}

const Close = z.object({ why: z.string().trim().max(1000), sure: z.literal(true, "Check the box to say you mean it.") });
/** Asks a person to close the account. Nothing is deleted here. */
export async function askToClose(input: unknown): Promise<Result> {
  const p = await me();
  if (!p) return no(SIGN_IN);
  const r = Close.safeParse(input);
  if (!r.success) return no(r.error.issues[0].message);
  if (await justAsked("close")) return no(SENT_ALREADY);
  const { data: rows } = await p.db.from("lula_kids").select("username, member:members!inner(full_name)").eq("parent_id", p.id);
  const kids = ((rows ?? []) as unknown as { username: string | null; member: { full_name: string | null } }[]).map((k) => (k.member.full_name ?? "").trim().split(/\s+/)[0] || "A kid");
  const said = `Asked from the account page, signed in as ${p.email}.\nKid accounts made by this account: ${kids.length ? kids.join(", ") : "none"}\n${r.data.why ? `Why: ${r.data.why}\n` : ""}\nNothing is deleted yet. A person writes back to make sure it's you first. Closing the account also deletes the kid accounts it made, with their points, planets and games, and that can't be undone. If you didn't ask for this, or changed your mind, reply right away.`;
  if (!(await keep(p, "Close my LULA account", said))) return no("That didn't go through. Try again, or email hello@4everforward.net.");
  await markAsked("close");
  return ok;
}
