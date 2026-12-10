// Youth safety for the learning network. Server-only helpers (not server
// actions): the actions in lib/actions/network/membership.ts call these after
// checking who's asking.
//
// The rules:
// - Members must be 13 or older. Younger kids take part through a parent or
//   mentor, not with their own account.
// - Members 13 to 17 can only join orgs that serve minors, and need a parent
//   or guardian's consent for each one. Until the guardian agrees (by email
//   link, or an admin records a paper form), the membership waits.
// Not legal advice: have counsel review before real minors join.

import { siteUrl } from "@/lib/site";
import { randomBytes } from "crypto";
import { headers } from "next/headers";
import type { AdminClient } from "@/lib/supabase/admin";
import { generateEmailTemplate, sendEmail } from "@/lib/resend";
import { orgPath } from "@/lib/network/constants";

export const MIN_AGE = 13;
export const ADULT_AGE = 18;

/** Whole years between a birth date (YYYY-MM-DD) and today. */
export function ageOn(birthDate: string, today = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const born = new Date(Date.UTC(y, mo - 1, d));
  if (Number.isNaN(born.getTime()) || born > today) return null;
  let age = today.getUTCFullYear() - y;
  const before = today.getUTCMonth() + 1 < mo || (today.getUTCMonth() + 1 === mo && today.getUTCDate() < d);
  if (before) age -= 1;
  return age;
}

export interface JoinDetails {
  birthDate?: string;
  guardianName?: string;
  guardianEmail?: string;
}

export type AgeDecision =
  | { ok: true; minor: boolean; birthDate: string; guardian: { name: string; email: string } | null }
  | { ok: false; error: string; needs?: "birth_date" | "guardian"; tooYoung?: boolean };

/** Shown to anyone under the minimum age. Neutral: it doesn't invite a second try. */
export const TOO_YOUNG_MESSAGE =
  "Sorry, you can't create an account on the Learning Network. Younger kids can take part in person, with a parent or mentor, at Forever Forward's programs and events.";

/** Set for a day after someone enters an under-13 birth date, so changing the year doesn't get around it. */
export const AGE_BLOCK_COOKIE = "ff_age_block";

/**
 * Decides whether someone can join an org, from their birth date (on file or
 * just entered) and, for minors, a guardian's contact.
 */
export function checkAge(
  org: { name: string; serves_minors: boolean },
  onFile: { date_of_birth: string | null; guardian_name: string | null; guardian_email: string | null },
  details: JoinDetails
): AgeDecision {
  const birthDate = onFile.date_of_birth || details.birthDate?.trim() || "";
  if (!birthDate) return { ok: false, error: "Enter your date of birth.", needs: "birth_date" };
  const age = ageOn(birthDate);
  if (age === null) return { ok: false, error: "Enter your date of birth as a real date.", needs: "birth_date" };
  if (age < MIN_AGE) {
    return { ok: false, error: TOO_YOUNG_MESSAGE, tooYoung: true };
  }
  if (age >= ADULT_AGE) return { ok: true, minor: false, birthDate, guardian: null };
  if (!org.serves_minors) {
    return { ok: false, error: `${org.name} is for adults. Ask a parent or guardian about programs for teens.` };
  }
  const name = (details.guardianName ?? onFile.guardian_name ?? "").trim();
  const email = (details.guardianEmail ?? onFile.guardian_email ?? "").trim().toLowerCase();
  if (name.length < 2 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { ok: false, error: "Because you're under 18, we need a parent or guardian's name and email.", needs: "guardian" };
  }
  return { ok: true, minor: true, birthDate, guardian: { name, email } };
}

/** The site's own address, for links in emails. */
export async function siteOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

/**
 * Records that a guardian's consent is needed for this member in this org and
 * emails the guardian a link to agree. Returns whether the email went out.
 */
export async function requestGuardianConsent(
  db: AdminClient,
  input: { orgId: string; orgName: string; memberId: string; memberName: string; guardianName: string; guardianEmail: string }
): Promise<{ emailed: boolean }> {
  const token = randomBytes(24).toString("base64url");
  await db.from("net_guardian_consents").upsert(
    {
      org_id: input.orgId,
      member_id: input.memberId,
      guardian_name: input.guardianName,
      guardian_email: input.guardianEmail,
      token,
      status: "waiting",
      confirmed_by: null,
      confirmed_at: null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "org_id,member_id" }
  );
  const link = `${await siteOrigin()}/network/guardian/${token}`;
  const first = input.memberName.split(/\s+/)[0] || "Your teen";
  const { data: xrOrg } = await db.from("net_orgs").select("xr_enabled").eq("id", input.orgId).maybeSingle();
  const headsets = xrOrg?.xr_enabled
    ? `<p>${escapeHtml(input.orgName)} also runs headset practice: a virtual data center on a VR headset, played in a clear space the instructor sets up. ${escapeHtml(first)} signs a short safety agreement before using one, and your OK here covers headset practice too. While they play, the instructor can watch the virtual lab on screen, as ${escapeHtml(first)} sees it. Their room and camera are never sent, and nothing is recorded.</p>\n`
    : "";
  const html = generateEmailTemplate({
    heading: `${first} would like to join ${input.orgName}`,
    body: `<p>Hi ${escapeHtml(input.guardianName)},</p>
<p>${escapeHtml(first)} signed up for ${escapeHtml(input.orgName)}'s member site on the Forever Forward Learning Network and listed you as their parent or guardian. Because they're under 18, they can't get in until you agree.</p>
<p>Members take free courses on technology and life skills, see the group's calendar, and post on a members-only wall that the group's leaders can moderate. Other members see only their first name and last initial, on the wall, leaderboards and certificates.</p>
<p>Their journal stays private to them; the group's leaders see course progress and quiz answers so they can help. Some lessons can be reworded by AI to match how they learn.</p>
${headsets}<p>If this wasn't expected, you can say no on the same page, and their request won't go through. Saying yes means you agree to our <a href="${siteUrl("/terms")}">Terms of Use</a> and <a href="${siteUrl("/privacy")}">Privacy Policy</a> for them.</p>
<p style="color:#5B6785;font-size:13px">You're getting this because someone listed this address as a parent or guardian.</p>`,
    ctaText: "Review and decide",
    ctaUrl: link,
  });
  const sent = await sendEmail({
    to: input.guardianEmail,
    subject: `${first} would like to join ${input.orgName}`,
    html,
    text: `${first} would like to join ${input.orgName} on the Forever Forward Learning Network. Review and decide: ${link}`,
  });
  return { emailed: sent.success };
}

/**
 * Tells a teen their parent or guardian said yes, with a link to sign in.
 * `next` says whether they can start now or still wait for the org to approve
 * them. Skips quietly when email isn't set up.
 */
export async function tellMemberGuardianAgreed(input: {
  memberEmail: string;
  memberName: string;
  guardianName: string;
  orgName: string;
  orgSlug: string;
  next: "start" | "org_approval";
}): Promise<{ emailed: boolean }> {
  if (!input.memberEmail) return { emailed: false };
  const link = `${await siteOrigin()}${orgPath(input.orgSlug, "sign-in")}`;
  const first = input.memberName.split(/\s+/)[0] || "there";
  const said = `${input.guardianName.trim() || "Your parent or guardian"} said yes.`;
  const then =
    input.next === "start" ? "You can start now." : `Next, ${input.orgName} will approve your membership.`;
  const detail =
    input.next === "start"
      ? `Sign in to ${input.orgName} and pick up your first course.`
      : `We'll let you in as soon as an admin at ${input.orgName} approves you. You can sign in any time to check.`;
  const html = generateEmailTemplate({
    heading: escapeHtml(`${said} ${then}`),
    body: `<p>Hi ${escapeHtml(first)},</p>
<p>${escapeHtml(said)} ${escapeHtml(then)}</p>
<p>${escapeHtml(detail)}</p>`,
    ctaText: "Sign in",
    ctaUrl: link,
  });
  const sent = await sendEmail({
    to: input.memberEmail,
    subject: `${said} ${then}`,
    html,
    text: `${said} ${then} ${detail} Sign in: ${link}`,
  });
  return { emailed: sent.success };
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
