"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { findOrCreateMemberAccount } from "@/lib/network/accounts";
import { siteOrigin } from "@/lib/network/safety";
import { authorizeOrg, authorizeStaff, NOT_ALLOWED } from "@/lib/network/access";
import {
  NETWORK_BASE,
  orgPath,
  RESERVED_ORG_SLUGS,
  normalizeHex,
  slugify,
} from "@/lib/network/constants";
import type { ActionResult, NetOrg, OrgJoinMode, OrgStatus } from "@/lib/network/types";
import { withHostBrand } from "@/lib/network/constants";
import { FACILITATOR_COURSE_SLUG } from "@/lib/network/learning-rules";

/* --------------------------------------------------------------------------
 * Network administration (Forever Forward staff)
 * ------------------------------------------------------------------------ */

export interface OrgRow extends NetOrg {
  member_count: number;
  course_count: number;
}

export async function listOrgsForStaff(): Promise<ActionResult<OrgRow[]>> {
  if (!(await authorizeStaff())) return NOT_ALLOWED;
  const db = createAdminClient();
  const [{ data: orgs }, { data: members }, { data: offerings }] = await Promise.all([
    db.from("net_orgs").select("*").order("is_host", { ascending: false }).order("name"),
    db.from("net_org_members").select("org_id").neq("status", "disabled"),
    db.from("net_offerings").select("org_id").eq("status", "active"),
  ]);
  const count = (rows: { org_id: string }[] | null) => {
    const map = new Map<string, number>();
    (rows ?? []).forEach((r) => map.set(r.org_id, (map.get(r.org_id) ?? 0) + 1));
    return map;
  };
  const m = count(members);
  const o = count(offerings);
  return {
    success: true,
    data: ((orgs ?? []) as NetOrg[]).map((org) => ({
      ...org,
      member_count: m.get(org.id) ?? 0,
      course_count: o.get(org.id) ?? 0,
    })),
  };
}

export async function createOrg(input: {
  name: string;
  slug?: string;
  tagline?: string;
  adminName: string;
  adminEmail: string;
  primaryColor?: string;
  accentColor?: string;
}): Promise<ActionResult<{ slug: string; adminCreated: boolean; inviteLink?: string }>> {
  const staff = await authorizeStaff();
  if (!staff) return NOT_ALLOWED;

  const name = input.name.trim();
  if (name.length < 2) return { success: false, error: "Give the organization a name." };
  const slug = slugify(input.slug?.trim() || name);
  if (!slug || RESERVED_ORG_SLUGS.has(slug)) {
    return { success: false, error: "Pick a different web address for this organization." };
  }

  const db = createAdminClient();
  const { data: clash } = await db.from("net_orgs").select("id").eq("slug", slug).maybeSingle();
  if (clash) return { success: false, error: `"${slug}" is already taken. Try another web address.` };

  // Their admin gets an email invite to set their own password (or, if the
  // email can't go out, staff get a one-time link to pass on).
  const account = await findOrCreateMemberAccount(db, {
    email: input.adminEmail,
    fullName: input.adminName,
    inviteRedirect: `${await siteOrigin()}${orgPath(slug, "reset-password")}`,
  });
  if (!account.memberId) return { success: false, error: account.error };

  const { data: staffRow } = await db.from("users").select("id").eq("id", staff.member.id).maybeSingle();
  const { data: org, error } = await db
    .from("net_orgs")
    .insert({
      slug,
      name,
      tagline: input.tagline?.trim() || null,
      primary_color: normalizeHex(input.primaryColor, "#0F1E45"),
      accent_color: normalizeHex(input.accentColor, "#F2A93B"),
      // Left empty: the admin's login email isn't published on the landing page.
      // They can add a public contact email in Site & branding.
      contact_email: null,
      landing_headline: `Welcome to ${name}`,
      created_by: staffRow?.id ?? null,
    })
    .select("id")
    .single();
  if (error || !org) return { success: false, error: error?.message ?? "Could not create the organization." };

  const { error: adminError } = await db
    .from("net_org_members")
    .insert({ org_id: org.id, member_id: account.memberId, role: "admin", status: "active" });
  if (adminError) {
    // Don't leave an organization with no admin: undo and say so.
    await db.from("net_orgs").delete().eq("id", org.id);
    return { success: false, error: "We couldn't make that person the admin, so the organization wasn't created. Try again." };
  }

  revalidatePath("/learning-network");
  revalidatePath(NETWORK_BASE);
  return { success: true, data: { slug, adminCreated: !!account.created, inviteLink: account.inviteLink } };
}

export async function setOrgStatus(orgId: string, status: OrgStatus): Promise<ActionResult> {
  if (!(await authorizeStaff())) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: org } = await db.from("net_orgs").select("is_host").eq("id", orgId).maybeSingle();
  if (!org) return { success: false, error: "Organization not found." };
  if (org.is_host && status !== "active") {
    return { success: false, error: "The host organization can't be suspended." };
  }
  const { error } = await db.from("net_orgs").update({ status }).eq("id", orgId);
  if (error) return { success: false, error: error.message };
  revalidatePath("/learning-network");
  revalidatePath(NETWORK_BASE, "layout");
  return { success: true };
}

/* --------------------------------------------------------------------------
 * Branding + landing page (org admins)
 * ------------------------------------------------------------------------ */

export interface OrgSettingsInput {
  name: string;
  tagline: string;
  about: string;
  logo_url: string | null;
  hero_image_url: string | null;
  primary_color: string;
  accent_color: string;
  website_url: string;
  contact_email: string;
  landing_headline: string;
  landing_body: string;
  landing_points: string[];
  join_mode: OrgJoinMode;
  serves_minors: boolean;
  who_can_post: "everyone" | "leaders";
  /** Ask adult members the optional "who we serve" questions. Never asked of anyone under 18. */
  collect_demographics?: boolean;
}

export async function updateOrgSettings(orgId: string, input: OrgSettingsInput): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "admin");
  if (!access) return NOT_ALLOWED;
  if (input.name.trim().length < 2) return { success: false, error: "The organization needs a name." };

  const website = input.website_url.trim();
  const db = createAdminClient();
  const { error } = await db
    .from("net_orgs")
    .update({
      name: input.name.trim(),
      tagline: input.tagline.trim() || null,
      about: input.about.trim() || null,
      logo_url: input.logo_url || null,
      hero_image_url: input.hero_image_url || null,
      primary_color: normalizeHex(input.primary_color, access.org.primary_color),
      accent_color: normalizeHex(input.accent_color, access.org.accent_color),
      website_url: website ? (/^https?:\/\//i.test(website) ? website : `https://${website}`) : null,
      contact_email: input.contact_email.trim() || null,
      landing_headline: input.landing_headline.trim() || null,
      landing_body: input.landing_body.trim() || null,
      landing_points: input.landing_points.map((p) => p.trim()).filter(Boolean).slice(0, 6),
      join_mode: input.join_mode === "approval" ? "approval" : "open",
      serves_minors: !!input.serves_minors,
      who_can_post: input.who_can_post === "leaders" ? "leaders" : "everyone",
      ...(typeof input.collect_demographics === "boolean" ? { collect_demographics: input.collect_demographics } : {}),
    })
    .eq("id", orgId);
  if (error) return { success: false, error: error.message };
  revalidatePath(`${NETWORK_BASE}/${access.org.slug}`, "layout");
  return { success: true };
}

/* --------------------------------------------------------------------------
 * Public directory (network home)
 * ------------------------------------------------------------------------ */

export interface DirectoryCourse {
  offeringId: string;
  courseSlug: string;
  /** The course's cover picture, if it has one. */
  cover: string | null;
  /** Offered by the host organization (Forever Forward). */
  isHost: boolean;
  orgSlug: string;
  orgName: string;
  title: string;
  summary: string | null;
  audience: string | null;
  delivery: string;
  priceCents: number;
  estMinutes: number | null;
}

export interface NetworkDirectory {
  orgs: Pick<
    NetOrg,
    "id" | "slug" | "name" | "tagline" | "logo_url" | "primary_color" | "accent_color" | "is_host"
  >[];
  courses: DirectoryCourse[];
}

export async function getNetworkDirectory(): Promise<NetworkDirectory> {
  const db = createAdminClient();
  const { data: orgs } = await db
    .from("net_orgs")
    .select("id, slug, name, tagline, logo_url, primary_color, accent_color, is_host")
    .eq("status", "active")
    .order("is_host", { ascending: false })
    .order("name");
  const orgList = ((orgs ?? []) as NetworkDirectory["orgs"]).map((o) => withHostBrand(o));
  if (orgList.length === 0) return { orgs: [], courses: [] };

  const { data: offerings } = await db
    .from("net_offerings")
    .select("id, org_id, course_id, delivery, price_cents")
    .eq("status", "active")
    .in("org_id", orgList.map((o) => o.id));
  const offs = (offerings ?? []) as {
    id: string;
    org_id: string;
    course_id: string;
    delivery: string;
    price_cents: number;
  }[];
  if (offs.length === 0) return { orgs: orgList, courses: [] };

  const { data: courses } = await db
    .from("net_courses")
    .select("id, slug, title, summary, audience, est_minutes, cover_image_url")
    .eq("status", "published")
    // The facilitator training is for leaders, not the public listing.
    .neq("slug", FACILITATOR_COURSE_SLUG)
    .in("id", [...new Set(offs.map((o) => o.course_id))]);
  const courseById = new Map(
    ((courses ?? []) as {
      id: string;
      slug: string;
      title: string;
      summary: string | null;
      audience: string | null;
      est_minutes: number | null;
      cover_image_url: string | null;
    }[]).map((c) => [c.id, c])
  );
  const orgById = new Map(orgList.map((o) => [o.id, o]));

  return {
    orgs: orgList,
    courses: offs
      .filter((o) => courseById.has(o.course_id))
      .map((o) => {
        const c = courseById.get(o.course_id)!;
        const org = orgById.get(o.org_id)!;
        return {
          offeringId: o.id,
          orgSlug: org.slug,
          orgName: org.name,
          courseSlug: c.slug,
          cover: c.cover_image_url,
          isHost: Boolean(org.is_host),
          title: c.title,
          summary: c.summary,
          audience: c.audience,
          delivery: o.delivery,
          priceCents: o.price_cents,
          estMinutes: c.est_minutes,
        };
      }),
  };
}
