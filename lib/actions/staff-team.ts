"use server";

// The staff team, from Settings. Admins only: add a person, change a role,
// turn a login off or on, send a link to set a password.
//
// Two rules hold everywhere here, so the team can never lock itself out:
// nobody changes their own role or turns themselves off, and the last admin
// who can sign in is never demoted or turned off.

import { revalidatePath } from "next/cache";
import { getStaffFor, type StaffUser } from "@/lib/auth";
import { staffAdded, staffSetPassword } from "@/lib/email/staff";
import { sendEmail } from "@/lib/resend";
import { ROLE_NAMES } from "@/lib/staff/areas";
import { passwordLink } from "@/lib/staff/password-link";
import { createAdminClient, type AdminClient } from "@/lib/supabase/admin";
import type { UserRole } from "@/types/database";

export interface TeamResult {
  ok: boolean;
  /** What to tell the admin, in plain words. */
  message: string;
  /** A one-time link to hand over yourself, only when the email didn't go out. */
  link?: string;
}

const ADMINS_ONLY = "Only an admin can change the staff team.";
const isRole = (r: string): r is UserRole => Object.prototype.hasOwnProperty.call(ROLE_NAMES, r);

async function admin(): Promise<StaffUser | null> {
  const staff = await getStaffFor("/settings");
  return staff.role === "super_admin" ? staff : null;
}

/** How many admins can sign in, leaving one person out. */
async function otherAdmins(db: AdminClient, leaveOut: string): Promise<number | null> {
  const { data, error } = await db.from("users").select("id, is_active").eq("role", "super_admin").neq("id", leaveOut);
  if (error) return null;
  return (data as { is_active: boolean | null }[]).filter((u) => u.is_active !== false).length;
}


export async function addStaff(input: { name: string; email: string; role: string }): Promise<TeamResult> {
  const me = await admin();
  if (!me) return { ok: false, message: ADMINS_ONLY };

  const name = input.name.trim().slice(0, 120);
  const email = input.email.trim().toLowerCase();
  if (!name) return { ok: false, message: "Type their name." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.endsWith(".invalid")) return { ok: false, message: "Type a real email address." };
  if (!isRole(input.role)) return { ok: false, message: "Pick a role." };

  const db = createAdminClient();
  const { data: already, error: lookError } = await db.from("users").select("id, is_active").eq("email", email).maybeSingle();
  if (lookError) return { ok: false, message: "We couldn't check the staff list just now. Nothing was added. Try again." };
  if (already) {
    return { ok: false, message: already.is_active === false ? "That email is already on the staff list, with its login turned off. Turn it back on below." : "That email is already on the staff list." };
  }

  // A brand new login gets an invite link. Someone who already has a login on the site
  // (a class site, a family page) keeps their password and is simply added to the staff list.
  let made = await passwordLink(db, email, "invite", name);
  const isNewLogin = !!made.userId;
  if (!made.userId && made.taken) made = await passwordLink(db, email, "recovery");
  if (!made.userId) return { ok: false, message: "We couldn't make their login just now. Nothing was added. Try again in a minute." };

  const { error: rowError } = await db.from("users").insert({ id: made.userId, email, full_name: name, role: input.role, is_active: true });
  if (rowError) {
    console.error("[addStaff] staff row:", rowError.message);
    // Only take back a login this call made. Never delete one that was already there.
    if (isNewLogin) await db.auth.admin.deleteUser(made.userId);
    return { ok: false, message: "They weren't added. Try again." };
  }

  const role = ROLE_NAMES[input.role];
  const by = me.full_name || "An admin";
  const mail = isNewLogin ? staffSetPassword({ name, role, link: made.link!, isNew: true, by }) : staffAdded({ name, role, by });
  const sent = await sendEmail({ to: email, subject: mail.subject, html: mail.html, text: mail.text, tags: [{ name: "kind", value: "staff" }] });

  revalidatePath("/settings");
  if (!isNewLogin) {
    return { ok: true, message: sent.success ? `${name} is on the team as ${role}. They already had a login on the site, so they sign in with the same password. We emailed them.` : `${name} is on the team as ${role}. They already had a login on the site, so they sign in with the same password. The email to them didn't go out, so tell them yourself.` };
  }
  if (sent.success) return { ok: true, message: `${name} is on the team as ${role}. We emailed them a link to set their password.` };
  return { ok: true, message: `${name} is on the team as ${role}, but the email didn't go out. Send them this link yourself. It works once, for about a day.`, link: made.link };
}

export async function setStaffRole(id: string, role: string): Promise<TeamResult> {
  const me = await admin();
  if (!me) return { ok: false, message: ADMINS_ONLY };
  if (!isRole(role)) return { ok: false, message: "Pick a role." };
  if (id === me.id) return { ok: false, message: "You can't change your own role. Ask another admin." };

  const db = createAdminClient();
  const { data: them, error } = await db.from("users").select("id, full_name, role").eq("id", id).maybeSingle();
  if (error) return { ok: false, message: "That didn't save. Try again." };
  if (!them) return { ok: false, message: "That person isn't on the staff list any more. Load the page again." };
  if (them.role === role) return { ok: true, message: "No change." };
  if (them.role === "super_admin") {
    const left = await otherAdmins(db, id);
    if (left === null) return { ok: false, message: "We couldn't check who else is an admin, so nothing was changed. Try again." };
    if (left === 0) return { ok: false, message: "They are the only admin who can sign in. Make someone else an admin first." };
  }

  const { data: saved, error: saveError } = await db.from("users").update({ role }).eq("id", id).select("id");
  if (saveError || !saved?.length) return { ok: false, message: "That didn't save. Try again." };
  revalidatePath("/settings");
  return { ok: true, message: `${them.full_name || "They"} ${them.full_name ? "is" : "are"} now ${ROLE_NAMES[role]}. Their menu changes the next time they open a page.` };
}

export async function setStaffLogin(id: string, on: boolean): Promise<TeamResult> {
  const me = await admin();
  if (!me) return { ok: false, message: ADMINS_ONLY };
  if (id === me.id) return { ok: false, message: "You can't turn off your own login. Ask another admin." };

  const db = createAdminClient();
  const { data: them, error } = await db.from("users").select("id, full_name, role").eq("id", id).maybeSingle();
  if (error) return { ok: false, message: "That didn't save. Try again." };
  if (!them) return { ok: false, message: "That person isn't on the staff list any more. Load the page again." };
  if (!on && them.role === "super_admin") {
    const left = await otherAdmins(db, id);
    if (left === null) return { ok: false, message: "We couldn't check who else is an admin, so nothing was changed. Try again." };
    if (left === 0) return { ok: false, message: "They are the only admin who can sign in. Make someone else an admin first." };
  }

  const { data: saved, error: saveError } = await db.from("users").update({ is_active: on }).eq("id", id).select("id");
  if (saveError || !saved?.length) return { ok: false, message: "That didn't save. Try again." };
  revalidatePath("/settings");
  const who = them.full_name || "This person";
  return { ok: true, message: on ? `${who} can sign in to the staff area again.` : `${who} can no longer open the staff area. Nothing of theirs was deleted.` };
}

/** Emails a one-time link to set a new password (or a first one, if they never signed in). */
export async function sendStaffLink(id: string): Promise<TeamResult> {
  const me = await admin();
  if (!me) return { ok: false, message: ADMINS_ONLY };

  const db = createAdminClient();
  const { data: them, error } = await db.from("users").select("id, email, full_name, role, is_active").eq("id", id).maybeSingle();
  if (error) return { ok: false, message: "That didn't go through. Try again." };
  if (!them) return { ok: false, message: "That person isn't on the staff list any more. Load the page again." };
  if (them.is_active === false) return { ok: false, message: "Their login is turned off. Turn it on first." };

  const { data: found } = await db.auth.admin.getUserById(id);
  if (!found?.user) return { ok: false, message: "We couldn't find their login. Tell whoever looks after the site." };
  // Someone who never confirmed their email can only take an invite link; anyone else takes a reset link.
  const first = !found.user.email_confirmed_at;
  let made = await passwordLink(db, them.email, first ? "invite" : "recovery", them.full_name ?? undefined);
  if (!made.link && first) made = await passwordLink(db, them.email, "recovery");
  if (!made.link) return { ok: false, message: "We couldn't make a link just now. Try again in a minute." };

  const name = them.full_name || "";
  const mail = staffSetPassword({ name, role: ROLE_NAMES[them.role] ?? them.role, link: made.link, isNew: !found.user.last_sign_in_at, by: me.full_name || "An admin" });
  const sent = await sendEmail({ to: them.email, subject: mail.subject, html: mail.html, text: mail.text, tags: [{ name: "kind", value: "staff" }] });
  if (sent.success) return { ok: true, message: `We emailed ${name || them.email} a link to set a password. It works once, for about a day.` };
  return { ok: true, message: "The email didn't go out. Send them this link yourself. It works once, for about a day.", link: made.link };
}

/** Anyone on staff can fix their own name. It shows in the menu, in emails they send and on who-did-what lines. */
export async function setMyName(name: string): Promise<TeamResult> {
  const staff = await getStaffFor("/settings");
  const clean = name.replace(/\s+/g, " ").trim();
  if (clean.length < 2 || clean.length > 80) return { ok: false, message: "Type your name, 2 to 80 letters." };
  const { data, error } = await createAdminClient().from("users").update({ full_name: clean }).eq("id", staff.id).select("id");
  if (error || !data?.length) {
    if (error) console.error("Saving a staff name:", error);
    return { ok: false, message: "Your name didn't save. Try again." };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Your name is saved." };
}
