"use server";

// "Forgot your password?" on the staff sign-in page. Anyone can reach this without
// signing in, so it is careful in four ways:
//   1. It always gives the same answer, whether or not the email is on the staff list,
//      so nobody can use it to find out who works here.
//   2. It only ever emails the address that is already on the staff list. The link is
//      never shown on the page.
//   3. The looking-up and sending happen after the answer has gone back (`after`), so the page
//      answers just as fast for an email that is on the staff list as for one that isn't.
//   4. It is slowed down twice: per visitor (lib/rate-limit), and per staff member in the
//      database (one link every 15 minutes, five a day), so nobody can flood a staff inbox.

import { after } from "next/server";
import { staffSetPassword } from "@/lib/email/staff";
import { SLOW_DOWN, underLimit } from "@/lib/rate-limit";
import { sendEmail } from "@/lib/resend";
import { EMAIL_SITE_URL } from "@/lib/site";
import { ROLE_NAMES } from "@/lib/staff/areas";
import { passwordLink } from "@/lib/staff/password-link";
import { createAdminClient } from "@/lib/supabase/admin";

const SAME_ANSWER =
  "If that email is on the staff list, a link to set a new password is on its way. It works once, for about a day. Nothing in a few minutes? Check your spam folder, then ask an admin.";
const KIND = "staff_password_link";

export async function askForStaffLink(emailTyped: string): Promise<{ ok: boolean; message: string }> {
  if (!(await underLimit("staff-forgot", 5))) return { ok: false, message: SLOW_DOWN };
  const email = String(emailTyped ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) return { ok: false, message: "Type the email address you sign in with." };
  after(() => sendLinkIfStaff(email));
  return { ok: true, message: SAME_ANSWER };
}

/** Runs after the page has its answer. Every way out is silent: the page already said the same thing. */
async function sendLinkIfStaff(email: string): Promise<void> {
  try {
    const db = createAdminClient();
    const { data: them } = await db.from("users").select("id, email, full_name, role, is_active").eq("email", email).maybeSingle();
    // Not staff, or their login is turned off: say the same thing and send nothing.
    if (!them || them.is_active === false) return;

    // One link every 15 minutes and five a day for each person. If this can't be checked, send nothing.
    const dayAgo = new Date(Date.now() - 86_400_000).toISOString();
    const { data: lately, error: latelyError } = await db.from("activities").select("created_at").eq("activity_type", KIND).eq("performed_by", them.id).gte("created_at", dayAgo).order("created_at", { ascending: false }).limit(10);
    if (latelyError) {
      console.error("[askForStaffLink] couldn't check recent links:", latelyError.message);
      return;
    }
    const newest = lately?.[0]?.created_at as string | undefined;
    if ((lately?.length ?? 0) >= 5 || (newest && Date.now() - Date.parse(newest) < 15 * 60_000)) return;

    const { data: found } = await db.auth.admin.getUserById(them.id);
    if (!found?.user) return;
    // Someone who never confirmed their email can only take an invite link; anyone else takes a reset link.
    const first = !found.user.email_confirmed_at;
    // The link always points at the site's own fixed address, never at one read from this request.
    let made = await passwordLink(db, them.email, first ? "invite" : "recovery", them.full_name ?? undefined, EMAIL_SITE_URL);
    if (!made.link && first) made = await passwordLink(db, them.email, "recovery", undefined, EMAIL_SITE_URL);
    if (!made.link) {
      console.error("[askForStaffLink] couldn't make a link");
      return;
    }

    // Written down before the email goes, so a send that fails still counts against the limit.
    await db.from("activities").insert({ activity_type: KIND, description: "Asked for a link to set a new staff password", metadata: { from: "sign-in page" }, performed_by: them.id });

    const mail = staffSetPassword({ name: them.full_name || "", role: ROLE_NAMES[them.role] ?? them.role, link: made.link, isNew: false, by: "", self: true });
    const sent = await sendEmail({ to: them.email, subject: mail.subject, html: mail.html, text: mail.text, tags: [{ name: "kind", value: "staff" }] });
    if (!sent.success) console.error("[askForStaffLink] the email didn't go out:", sent.error);
  } catch (err) {
    console.error("[askForStaffLink]", err);
  }
}
