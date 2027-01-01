import { cache } from "react";
import { redirect, notFound } from "next/navigation";
import { getAuthUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { orgPath } from "@/lib/network/constants";
import { canOpen } from "@/lib/staff/areas";
import type { Member } from "@/types/database";
import type { NetOrg, NetOrgMember, OrgRole, OrgMemberStatus } from "@/lib/network/types";
import { withHostBrand } from "@/lib/network/constants";

/**
 * Who is looking at the network right now.
 * - A network identity is a `members` row (shared with the existing portal).
 * - Forever Forward staff (`users`) whose role includes the Learning Network
 *   are network super-admins: they act as an admin of every org. They get a
 *   members row on first visit so they can post and enroll like anyone else.
 *   Other staff roles (sales, events, technician) are ordinary visitors here.
 */
export interface Viewer {
  member: Member;
  isStaff: boolean;
}

export const getViewer = cache(async (): Promise<Viewer | null> => {
  const user = await getAuthUser();
  if (!user) return null;
  const db = createAdminClient();

  const [{ data: member }, { data: staff }] = await Promise.all([
    db.from("members").select("*").eq("id", user.id).maybeSingle(),
    db.from("users").select("id, full_name, is_active, role").eq("id", user.id).maybeSingle(),
  ]);
  const isStaff = !!staff && staff.is_active !== false && canOpen(staff.role, "/learning-network");

  if (member) return { member: member as Member, isStaff };
  if (!isStaff) return null;

  const { data: created } = await db
    .from("members")
    .insert({
      id: user.id,
      email: (user.email ?? "").toLowerCase(),
      full_name: staff?.full_name ?? null,
      kind: "other",
    })
    .select("*")
    .single();
  return created ? { member: created as Member, isStaff: true } : null;
});

export const getOrgBySlug = cache(async (slug: string): Promise<NetOrg | null> => {
  const db = createAdminClient();
  const { data } = await db.from("net_orgs").select("*").eq("slug", slug).maybeSingle();
  return data ? withHostBrand(data as NetOrg) : null;
});

export async function getOrgById(id: string): Promise<NetOrg | null> {
  const db = createAdminClient();
  const { data } = await db.from("net_orgs").select("*").eq("id", id).maybeSingle();
  return data ? withHostBrand(data as NetOrg) : null;
}

export interface OrgAccess {
  org: NetOrg;
  viewer: Viewer | null;
  /** Effective role. Staff are always "admin". Null when not a member. */
  role: OrgRole | null;
  /** Membership standing. Staff are always "active". */
  status: OrgMemberStatus | null;
  /** May use the member portal. */
  isActive: boolean;
  /** Admin or instructor: may create courses, lessons, and events. */
  canTeach: boolean;
  /** Admin: may manage members, offerings, and branding. */
  isAdmin: boolean;
}

async function resolveAccess(org: NetOrg): Promise<OrgAccess> {
  const viewer = await getViewer();
  if (!viewer) {
    return { org, viewer: null, role: null, status: null, isActive: false, canTeach: false, isAdmin: false };
  }
  if (viewer.isStaff) {
    return { org, viewer, role: "admin", status: "active", isActive: true, canTeach: true, isAdmin: true };
  }
  const db = createAdminClient();
  const { data } = await db
    .from("net_org_members")
    .select("role, status")
    .eq("org_id", org.id)
    .eq("member_id", viewer.member.id)
    .maybeSingle();
  const row = data as Pick<NetOrgMember, "role" | "status"> | null;
  const isActive = row?.status === "active" && org.status === "active";
  return {
    org,
    viewer,
    role: row?.role ?? null,
    status: row?.status ?? null,
    isActive,
    isAdmin: isActive && row?.role === "admin",
    canTeach: isActive && (row?.role === "admin" || row?.role === "instructor"),
  };
}

/** For pages: loads the org (404 if missing) and the viewer's standing in it. */
export const getOrgAccess = cache(async (slug: string): Promise<OrgAccess> => {
  const org = await getOrgBySlug(slug);
  if (!org) notFound();
  return resolveAccess(org);
});

/** For pages inside the member portal. Sends everyone else somewhere useful. */
export async function requireOrgMember(slug: string): Promise<OrgAccess & { viewer: Viewer; role: OrgRole }> {
  const access = await getOrgAccess(slug);
  if (!access.viewer) redirect(orgPath(slug, "sign-in"));
  if (!access.isActive) redirect(orgPath(slug, access.status ? "waiting" : "join"));
  return access as OrgAccess & { viewer: Viewer; role: OrgRole };
}

export async function requireOrgTeacher(slug: string) {
  const access = await requireOrgMember(slug);
  if (!access.canTeach) redirect(orgPath(slug, "home"));
  return access;
}

export async function requireOrgAdmin(slug: string) {
  const access = await requireOrgMember(slug);
  if (!access.isAdmin) redirect(orgPath(slug, access.canTeach ? "manage" : "home"));
  return access;
}

/* --------------------------------------------------------------------------
 * For server actions: same checks, but they return null instead of
 * redirecting so the action can answer with an error.
 * ------------------------------------------------------------------------ */

export type Need = "member" | "teacher" | "admin";

export async function authorizeOrg(
  orgId: string,
  need: Need
): Promise<(OrgAccess & { viewer: Viewer }) | null> {
  const org = await getOrgById(orgId);
  if (!org) return null;
  const access = await resolveAccess(org);
  if (!access.viewer || !access.isActive) return null;
  if (need === "teacher" && !access.canTeach) return null;
  if (need === "admin" && !access.isAdmin) return null;
  return access as OrgAccess & { viewer: Viewer };
}

/** Forever Forward staff only (network-level administration). */
export async function authorizeStaff(): Promise<Viewer | null> {
  const viewer = await getViewer();
  return viewer?.isStaff ? viewer : null;
}

export const NOT_ALLOWED = { success: false as const, error: "You don't have access to do that." };
