"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthUser } from "@/lib/auth";
import { authorizeOrg, getOrgBySlug, NOT_ALLOWED } from "@/lib/network/access";
import { findOrCreateMemberAccount } from "@/lib/network/accounts";
import { orgPath } from "@/lib/network/constants";
import { SELF_SIGNUP_OPEN, SIGNUP_CLOSED_MESSAGE } from "@/lib/signup";
import {
  ageOn,
  ADULT_AGE,
  AGE_BLOCK_COOKIE,
  checkAge,
  TOO_YOUNG_MESSAGE,
  requestGuardianConsent,
  siteOrigin,
  tellMemberGuardianAgreed,
  type JoinDetails,
} from "@/lib/network/safety";
import type { ActionResult, OrgMemberStatus, OrgRole } from "@/lib/network/types";

/** True if this browser recently entered an under-13 birth date. */
async function ageBlocked(): Promise<boolean> {
  return !!(await cookies()).get(AGE_BLOCK_COOKIE);
}

/** Remembers an under-13 answer for a day (no personal data, just a flag). */
async function blockAge(): Promise<void> {
  (await cookies()).set(AGE_BLOCK_COOKIE, "1", { httpOnly: true, sameSite: "lax", secure: true, maxAge: 60 * 60 * 24, path: "/" });
}

/* --------------------------------------------------------------------------
 * Joining an org
 * ------------------------------------------------------------------------ */

/**
 * Branded registration: creates the login + member row and joins the org.
 * The client signs in with the same credentials afterwards.
 */
export async function registerForOrg(
  input: {
    orgSlug: string;
    fullName: string;
    email: string;
    password: string;
  } & JoinDetails
): Promise<ActionResult<{ status: OrgMemberStatus; guardian: "emailed" | "not_emailed" | null }>> {
  if (!SELF_SIGNUP_OPEN) return { success: false, error: SIGNUP_CLOSED_MESSAGE };
  const org = await getOrgBySlug(input.orgSlug);
  if (!org || org.status !== "active") {
    return { success: false, error: "This organization isn't accepting sign-ups right now." };
  }
  if (input.fullName.trim().length < 2) return { success: false, error: "Tell us your name." };
  if (await ageBlocked()) return { success: false, error: TOO_YOUNG_MESSAGE };
  const age = checkAge(org, { date_of_birth: null, guardian_name: null, guardian_email: null }, input);
  if (!age.ok) {
    if (age.tooYoung) await blockAge();
    return { success: false, error: age.error };
  }

  const db = createAdminClient();
  const email = input.email.trim().toLowerCase();
  const { data: existing } = await db.from("members").select("id").eq("email", email).maybeSingle();
  if (existing) {
    return {
      success: false,
      error: "You already have an account on the network. Sign in and you'll be added here.",
    };
  }

  const account = await findOrCreateMemberAccount(db, {
    email,
    fullName: input.fullName.trim(),
    password: input.password,
  });
  if (!account.memberId) return { success: false, error: account.error };
  if (!account.created) {
    return { success: false, error: "That email already has a login. Sign in instead." };
  }

  await db
    .from("members")
    .update({ date_of_birth: age.birthDate, guardian_name: age.guardian?.name ?? null, guardian_email: age.guardian?.email ?? null })
    .eq("id", account.memberId);

  // Teens wait for a guardian's consent; everyone else follows the org's join setting.
  const status: OrgMemberStatus = age.minor || org.join_mode === "approval" ? "pending" : "active";
  const { error } = await db
    .from("net_org_members")
    .insert({ org_id: org.id, member_id: account.memberId, role: "member", status });
  if (error) return { success: false, error: error.message };
  let guardian: "emailed" | "not_emailed" | null = null;
  if (age.minor && age.guardian) {
    const r = await requestGuardianConsent(db, {
      orgId: org.id,
      orgName: org.name,
      memberId: account.memberId,
      memberName: input.fullName.trim(),
      guardianName: age.guardian.name,
      guardianEmail: age.guardian.email,
    });
    guardian = r.emailed ? "emailed" : "not_emailed";
  }
  return { success: true, data: { status, guardian } };
}

/**
 * Adds the signed-in person to the org (used right after sign-in, after
 * setting a password from an invite, and by the "Join" button for people who
 * already have a network account).
 *
 * Anyone who already belongs gets their standing back, whatever the sign-up
 * setting. While self sign-up is closed, only people an instructor or admin
 * put in one of this org's courses (an enrollment here) can join; everyone
 * else is told accounts are by invitation. Joiners go through the same age
 * and guardian rules as signing up fresh.
 */
export async function joinOrg(
  orgSlug: string,
  details: JoinDetails = {}
): Promise<
  ActionResult<{
    status: OrgMemberStatus | "needs_details";
    needs?: "birth_date" | "guardian";
    message?: string;
    /** For a teen just added: whether the consent email reached their parent or guardian. */
    guardian?: "emailed" | "not_emailed";
  }>
> {
  const user = await getAuthUser();
  if (!user) return { success: false, error: "Sign in first." };
  const org = await getOrgBySlug(orgSlug);
  if (!org) return { success: false, error: "Organization not found." };

  const db = createAdminClient();

  // Staff are super-admins everywhere; they don't need a membership row.
  const { data: staff } = await db.from("users").select("id, is_active").eq("id", user.id).maybeSingle();
  if (staff && staff.is_active !== false) return { success: true, data: { status: "active" } };

  // Already a member (admin, instructor or learner, at any standing).
  const { data: existing } = await db
    .from("net_org_members")
    .select("status")
    .eq("org_id", org.id)
    .eq("member_id", user.id)
    .maybeSingle();
  if (existing) return { success: true, data: { status: existing.status as OrgMemberStatus } };

  if (!SELF_SIGNUP_OPEN) {
    // Put in a class or course here by an instructor or admin: that's the invitation.
    const { data: invited } = await db
      .from("net_enrollments")
      .select("id")
      .eq("org_id", org.id)
      .eq("member_id", user.id)
      .limit(1);
    if (!invited || invited.length === 0) return { success: false, error: `You're signed in, but that account isn't part of ${org.name}. Ask your instructor to add you, or get on the list for the next class.` };
  }

  if (org.status !== "active") {
    return { success: false, error: "This organization isn't accepting new members right now." };
  }

  const { data: member } = await db
    .from("members")
    .select("id, full_name, date_of_birth, guardian_name, guardian_email")
    .eq("id", user.id)
    .maybeSingle();
  if (!member) {
    const { error } = await db.from("members").insert({
      id: user.id,
      email: (user.email ?? "").toLowerCase(),
      full_name: (user.user_metadata?.full_name as string | undefined) || null,
      kind: "other",
    });
    if (error) return { success: false, error: error.message };
  }

  // The same age and guardian rules as signing up fresh, for people who
  // already have a network account.
  const onFile = {
    date_of_birth: (member?.date_of_birth as string | null) ?? null,
    guardian_name: (member?.guardian_name as string | null) ?? null,
    guardian_email: (member?.guardian_email as string | null) ?? null,
  };
  if (!onFile.date_of_birth && (await ageBlocked())) return { success: false, error: TOO_YOUNG_MESSAGE };
  const age = checkAge(org, onFile, details);
  if (!age.ok) {
    if (age.tooYoung && !onFile.date_of_birth) await blockAge();
    if (age.needs) return { success: true, data: { status: "needs_details", needs: age.needs, message: age.error } };
    return { success: false, error: age.error };
  }
  await db
    .from("members")
    .update({ date_of_birth: age.birthDate, guardian_name: age.guardian?.name ?? onFile.guardian_name, guardian_email: age.guardian?.email ?? onFile.guardian_email })
    .eq("id", user.id);

  // Teens wait for a guardian's consent. Adults follow the org's join setting,
  // except while sign-up is closed: then they're here because whoever runs
  // their class added them, and that counts as the org saying yes (the same
  // as adding an adult who already has an account).
  const status: OrgMemberStatus = age.minor || (SELF_SIGNUP_OPEN && org.join_mode === "approval") ? "pending" : "active";
  const { error } = await db
    .from("net_org_members")
    .insert({ org_id: org.id, member_id: user.id, role: "member", status });
  if (error) return { success: false, error: error.message };
  let guardian: "emailed" | "not_emailed" | undefined;
  if (age.minor && age.guardian) {
    const r = await requestGuardianConsent(db, {
      orgId: org.id,
      orgName: org.name,
      memberId: user.id,
      memberName: (member?.full_name as string | null) || (user.user_metadata?.full_name as string | undefined) || "Your teen",
      guardianName: age.guardian.name,
      guardianEmail: age.guardian.email,
    });
    guardian = r.emailed ? "emailed" : "not_emailed";
  }
  return { success: true, data: { status, guardian } };
}

/* --------------------------------------------------------------------------
 * Managing the roster (org admins)
 * ------------------------------------------------------------------------ */

export interface RosterRow {
  membershipId: string;
  memberId: string;
  name: string;
  email: string;
  role: OrgRole;
  status: OrgMemberStatus;
  joinedAt: string;
  courseCount: number;
  completedCount: number;
  /** Under 18, by the birth date on file. */
  minor: boolean;
  /** For minors in orgs that serve them: where the guardian's consent stands. */
  guardian: { status: "waiting" | "confirmed" | "declined"; email: string } | null;
}

export async function listOrgMembers(orgId: string): Promise<ActionResult<RosterRow[]>> {
  if (!(await authorizeOrg(orgId, "admin"))) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: rows } = await db
    .from("net_org_members")
    .select("id, member_id, role, status, created_at")
    .eq("org_id", orgId)
    .order("created_at", { ascending: false });
  const list = (rows ?? []) as {
    id: string;
    member_id: string;
    role: OrgRole;
    status: OrgMemberStatus;
    created_at: string;
  }[];
  if (list.length === 0) return { success: true, data: [] };

  const ids = list.map((r) => r.member_id);
  const [{ data: members }, { data: enrollments }, { data: consents }] = await Promise.all([
    db.from("members").select("id, full_name, email, date_of_birth").in("id", ids),
    db.from("net_enrollments").select("member_id, status").eq("org_id", orgId).in("member_id", ids),
    db.from("net_guardian_consents").select("member_id, status, guardian_email").eq("org_id", orgId).in("member_id", ids),
  ]);
  const byId = new Map(
    ((members ?? []) as { id: string; full_name: string | null; email: string; date_of_birth: string | null }[]).map((m) => [m.id, m])
  );
  const consentOf = new Map(
    ((consents ?? []) as { member_id: string; status: "waiting" | "confirmed" | "declined"; guardian_email: string }[]).map((c) => [c.member_id, c])
  );
  const stats = new Map<string, { total: number; done: number }>();
  ((enrollments ?? []) as { member_id: string; status: string }[]).forEach((e) => {
    const s = stats.get(e.member_id) ?? { total: 0, done: 0 };
    s.total += 1;
    if (e.status === "completed") s.done += 1;
    stats.set(e.member_id, s);
  });

  return {
    success: true,
    data: list.map((r) => {
      const m = byId.get(r.member_id);
      return {
        membershipId: r.id,
        memberId: r.member_id,
        name: m?.full_name || m?.email || "Member",
        email: m?.email ?? "",
        role: r.role,
        status: r.status,
        joinedAt: r.created_at,
        courseCount: stats.get(r.member_id)?.total ?? 0,
        completedCount: stats.get(r.member_id)?.done ?? 0,
        minor: !!m?.date_of_birth && (ageOn(m.date_of_birth) ?? ADULT_AGE) < ADULT_AGE,
        guardian: consentOf.has(r.member_id)
          ? { status: consentOf.get(r.member_id)!.status, email: consentOf.get(r.member_id)!.guardian_email }
          : null,
      };
    }),
  };
}

async function adminCount(orgId: string): Promise<number> {
  const db = createAdminClient();
  const { count } = await db
    .from("net_org_members")
    .select("id", { count: "exact", head: true })
    .eq("org_id", orgId)
    .eq("role", "admin")
    .eq("status", "active");
  return count ?? 0;
}

export async function updateMembership(
  orgId: string,
  membershipId: string,
  patch: { status?: OrgMemberStatus; role?: OrgRole }
): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "admin");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: row } = await db
    .from("net_org_members")
    .select("id, member_id, role, status")
    .eq("id", membershipId)
    .eq("org_id", orgId)
    .maybeSingle();
  if (!row) return { success: false, error: "Member not found." };

  if (row.member_id === access.viewer.member.id && !access.viewer.isStaff) {
    return { success: false, error: "You can't change your own access. Ask another admin." };
  }
  const losesAdmin =
    row.role === "admin" &&
    row.status === "active" &&
    ((patch.role && patch.role !== "admin") || (patch.status && patch.status !== "active"));
  if (losesAdmin && (await adminCount(orgId)) <= 1) {
    return { success: false, error: "An organization needs at least one active admin." };
  }

  if (patch.status === "active" && row.status !== "active") {
    const { data: consent } = await db
      .from("net_guardian_consents")
      .select("status")
      .eq("org_id", orgId)
      .eq("member_id", row.member_id)
      .maybeSingle();
    if (consent && consent.status !== "confirmed") {
      return {
        success: false,
        error: "Their parent or guardian hasn't agreed yet. Record a signed consent form first, or wait for them to respond to the email.",
      };
    }
  }

  const update: Record<string, string> = {};
  if (patch.status && ["active", "pending", "disabled"].includes(patch.status)) update.status = patch.status;
  if (patch.role && ["admin", "instructor", "member"].includes(patch.role)) update.role = patch.role;
  if (Object.keys(update).length === 0) return { success: true };

  const { error } = await db.from("net_org_members").update(update).eq("id", membershipId);
  if (error) return { success: false, error: error.message };
  revalidatePath(orgPath(access.org.slug, "manage/members"));
  return { success: true };
}

/** An admin adds someone directly (creates their login if they're new). */
export async function addMember(
  orgId: string,
  input: { fullName: string; email: string; password?: string; role: OrgRole; confirmedAdult?: boolean }
): Promise<ActionResult<{ created: boolean; inviteLink?: string }>> {
  const access = await authorizeOrg(orgId, "admin");
  if (!access) return NOT_ALLOWED;
  // Adding someone directly skips the age and guardian checks, so it's for adults only.
  // Teens sign up through the join page, which asks a parent or guardian.
  if (!input.confirmedAdult) {
    return { success: false, error: "Confirm this person is 18 or older. Teens join through your join page, which asks a parent or guardian." };
  }
  const db = createAdminClient();
  const { data: known } = await db
    .from("members")
    .select("date_of_birth")
    .eq("email", input.email.trim().toLowerCase())
    .maybeSingle();
  const knownAge = known?.date_of_birth ? ageOn(known.date_of_birth as string) : null;
  if (knownAge !== null && knownAge < ADULT_AGE) {
    return { success: false, error: "Their account says they're under 18. Send them your join page instead, so a parent or guardian can say yes." };
  }
  // New people get an email invite with a link to set their own password.
  const account = await findOrCreateMemberAccount(db, {
    email: input.email,
    fullName: input.fullName.trim(),
    password: input.password,
    inviteRedirect: `${await siteOrigin()}${orgPath(access.org.slug, "reset-password")}`,
  });
  if (!account.memberId) return { success: false, error: account.error };

  const role: OrgRole = ["admin", "instructor", "member"].includes(input.role) ? input.role : "member";
  const { error } = await db
    .from("net_org_members")
    .upsert(
      { org_id: orgId, member_id: account.memberId, role, status: "active" },
      { onConflict: "org_id,member_id" }
    );
  if (error) return { success: false, error: error.message };
  revalidatePath(orgPath(access.org.slug, "manage/members"));
  return { success: true, data: { created: !!account.created, inviteLink: account.inviteLink } };
}

/** An admin records a parent or guardian's consent (for example, a signed paper form) and lets the member in. */
export async function recordGuardianConsent(orgId: string, membershipId: string): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "admin");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: row } = await db
    .from("net_org_members")
    .select("member_id")
    .eq("id", membershipId)
    .eq("org_id", orgId)
    .maybeSingle();
  if (!row) return { success: false, error: "Member not found." };
  const now = new Date().toISOString();
  const { error } = await db
    .from("net_guardian_consents")
    .update({ status: "confirmed", confirmed_by: "admin", confirmed_at: now, updated_at: now })
    .eq("org_id", orgId)
    .eq("member_id", row.member_id);
  if (error) return { success: false, error: error.message };
  await db.from("net_org_members").update({ status: "active" }).eq("id", membershipId);
  revalidatePath(orgPath(access.org.slug, "manage/members"));
  return { success: true };
}

/** An admin sends the parent or guardian's consent email again (same address, a fresh link). */
export async function resendGuardianConsent(orgId: string, membershipId: string): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "admin");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: row } = await db
    .from("net_org_members")
    .select("member_id, members!inner(full_name)")
    .eq("id", membershipId)
    .eq("org_id", orgId)
    .maybeSingle();
  if (!row) return { success: false, error: "Member not found." };
  const { data: consent } = await db
    .from("net_guardian_consents")
    .select("guardian_name, guardian_email, status")
    .eq("org_id", orgId)
    .eq("member_id", row.member_id)
    .maybeSingle();
  if (!consent || consent.status !== "waiting") {
    return { success: false, error: "There's no guardian request waiting for this member." };
  }
  const r = await requestGuardianConsent(db, {
    orgId,
    orgName: access.org.name,
    memberId: row.member_id as string,
    memberName: (row.members as unknown as { full_name: string | null }).full_name ?? "",
    guardianName: consent.guardian_name as string,
    guardianEmail: consent.guardian_email as string,
  });
  if (!r.emailed) {
    return { success: false, error: "The email didn't go out. Use a paper consent form and record it here instead." };
  }
  return { success: true };
}

/**
 * The link the parent or guardian uses to say yes or no, for an admin to pass
 * on another way (a text message) when the email didn't arrive. It grants
 * nothing an admin can't already do with "Record consent".
 */
export async function guardianConsentLink(orgId: string, membershipId: string): Promise<ActionResult<{ link: string }>> {
  const access = await authorizeOrg(orgId, "admin");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: row } = await db
    .from("net_org_members")
    .select("member_id")
    .eq("id", membershipId)
    .eq("org_id", orgId)
    .maybeSingle();
  if (!row) return { success: false, error: "Member not found." };
  const { data: consent } = await db
    .from("net_guardian_consents")
    .select("token, status")
    .eq("org_id", orgId)
    .eq("member_id", row.member_id)
    .maybeSingle();
  if (!consent || consent.status !== "waiting" || !consent.token) {
    return { success: false, error: "There's no guardian request waiting for this member." };
  }
  return { success: true, data: { link: `${await siteOrigin()}/network/guardian/${consent.token as string}` } };
}

export interface GuardianRequest {
  orgName: string;
  orgSlug: string;
  memberFirstName: string;
  guardianName: string;
  status: "waiting" | "confirmed" | "declined";
  /** The org also approves each new member itself. */
  orgApproves: boolean;
}

/** What a guardian sees when they open the link in their email. The token is the only key. */
export async function getGuardianRequest(token: string): Promise<GuardianRequest | null> {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const db = createAdminClient();
  const { data: c } = await db.from("net_guardian_consents").select("org_id, member_id, guardian_name, status").eq("token", token).maybeSingle();
  if (!c) return null;
  const [{ data: org }, { data: member }] = await Promise.all([
    db.from("net_orgs").select("name, slug, join_mode").eq("id", c.org_id).maybeSingle(),
    db.from("members").select("full_name").eq("id", c.member_id).maybeSingle(),
  ]);
  if (!org) return null;
  return {
    orgName: org.name as string,
    orgSlug: org.slug as string,
    memberFirstName: ((member?.full_name as string | null) ?? "").split(/\s+/)[0] || "Your teen",
    guardianName: c.guardian_name as string,
    status: c.status as GuardianRequest["status"],
    orgApproves: org.join_mode === "approval",
  };
}

/**
 * The guardian agrees or says no, from the link in their email.
 *
 * A yes covers the parent-consent requirement only. It never stands in for an
 * org's own approval: in orgs with join_mode "approval", a pending membership
 * stays pending until an admin approves it on the Members page. Admins can't
 * approve a teen before the guardian agrees (updateMembership refuses, and the
 * Members page shows no Approve button), so a membership that is still
 * pending here hasn't been approved by the org; one that is already active was
 * let in by an admin (added directly, or a paper form recorded). `memberAccess`
 * says where the teen stands afterwards: null when nothing changed for them
 * (a no, a repeat yes, or access turned off).
 */
export async function respondAsGuardian(
  token: string,
  agree: boolean
): Promise<ActionResult<{ status: "confirmed" | "declined"; memberAccess: "active" | "pending" | null }>> {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return { success: false, error: "That link isn't valid." };
  const db = createAdminClient();
  const { data: c } = await db
    .from("net_guardian_consents")
    .select("id, org_id, member_id, guardian_name, status, org:net_orgs(slug)")
    .eq("token", token)
    .maybeSingle();
  if (!c) return { success: false, error: "That link isn't valid." };
  // On LULA a yes comes from a parent or guardian's own account, not from a link.
  if (agree && (c.org as unknown as { slug: string } | null)?.slug.match(/^lula(-|$)/)) {
    return { success: false, error: "Set up a parent or guardian account first, at 4everforward.net/lula/family." };
  }
  const now = new Date().toISOString();
  const status = agree ? "confirmed" : "declined";
  const { error } = await db
    .from("net_guardian_consents")
    .update({ status, confirmed_by: agree ? "guardian" : null, confirmed_at: agree ? now : null, updated_at: now })
    .eq("id", c.id);
  if (error) return { success: false, error: "That didn't go through. Try again." };
  // A no always closes the door, even after an earlier yes: the teen goes back to
  // waiting, and the waiting page tells them their parent or guardian said no.
  if (!agree) {
    await db
      .from("net_org_members")
      .update({ status: "pending" })
      .eq("org_id", c.org_id)
      .eq("member_id", c.member_id)
      .eq("status", "active");
    return { success: true, data: { status, memberAccess: null } };
  }
  // Only a new yes changes anything for the teen (and sends them an email).
  if (c.status === "confirmed") return { success: true, data: { status, memberAccess: null } };

  const [{ data: org }, { data: membership }, { data: member }] = await Promise.all([
    db.from("net_orgs").select("name, slug, join_mode").eq("id", c.org_id).maybeSingle(),
    db.from("net_org_members").select("id, status").eq("org_id", c.org_id).eq("member_id", c.member_id).maybeSingle(),
    db.from("members").select("email, full_name").eq("id", c.member_id).maybeSingle(),
  ]);
  if (!org || !membership) return { success: true, data: { status, memberAccess: null } };

  let memberAccess: "active" | "pending" | null = null;
  if (membership.status === "active") {
    memberAccess = "active";
  } else if (membership.status === "pending") {
    if (org.join_mode === "approval") {
      memberAccess = "pending";
    } else {
      const { error: activateError } = await db
        .from("net_org_members")
        .update({ status: "active" })
        .eq("id", membership.id)
        .eq("status", "pending");
      memberAccess = activateError ? "pending" : "active";
    }
  }
  // "disabled": an admin turned their access off; a guardian's yes doesn't undo that.

  if (memberAccess && member?.email) {
    await tellMemberGuardianAgreed({
      memberEmail: member.email as string,
      memberName: (member.full_name as string | null) ?? "",
      guardianName: c.guardian_name as string,
      orgName: org.name as string,
      orgSlug: org.slug as string,
      next: memberAccess === "active" ? "start" : "org_approval",
    });
    revalidatePath(orgPath(org.slug as string, "manage/members"));
  }
  return { success: true, data: { status, memberAccess } };
}
