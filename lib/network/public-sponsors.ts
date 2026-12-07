// Forever Forward's sponsors, for the public sponsor page (/get-involved/sponsor#our-sponsors).
//
// Server only, and not a server action module: it uses the service-role
// client and returns only what's public anyway: real sponsors (never samples)
// of the host organization, and the published course chapters they present.

import { createAdminClient } from "@/lib/supabase/admin";
import type { NetSponsor } from "@/lib/network/types";

export interface PublicSponsorCredit {
  courseTitle: string;
  /** The chapters this sponsor's slot presents; empty for a sponsor page in a course without chapters. */
  chapters: string[];
}

export interface PublicSponsor {
  id: string;
  name: string;
  logoUrl: string | null;
  logoOnDarkUrl: string | null;
  primaryColor: string;
  message: string | null;
  linkUrl: string | null;
  videoUrl: string | null;
  credits: PublicSponsorCredit[];
}

/** The host org's real sponsors, by name. Empty when there are none or the database can't be reached. */
export async function getPublicSponsors(): Promise<PublicSponsor[]> {
  try {
    const db = createAdminClient();
    const { data: host } = await db.from("net_orgs").select("id").eq("is_host", true).maybeSingle();
    if (!host) return [];

    // "*" so this keeps working before migration 023 adds video_url.
    const { data: sponsorRows } = await db
      .from("net_sponsors")
      .select("*")
      .eq("org_id", host.id)
      .eq("is_sample", false)
      .order("name");
    const sponsors = (sponsorRows ?? []) as NetSponsor[];
    if (sponsors.length === 0) return [];

    const { data: slotRows } = await db
      .from("net_course_sponsors")
      .select("course_id, slot, sponsor_id")
      .in("sponsor_id", sponsors.map((s) => s.id));
    const slots = (slotRows ?? []) as { course_id: string; slot: number; sponsor_id: string }[];
    const courseIds = [...new Set(slots.map((s) => s.course_id))];

    const [{ data: courseRows }, { data: moduleRows }] = courseIds.length
      ? await Promise.all([
          db.from("net_courses").select("id, title").in("id", courseIds).eq("status", "published"),
          db
            .from("net_course_modules")
            .select("course_id, title, sponsor_slot, position")
            .in("course_id", courseIds)
            .not("sponsor_slot", "is", null)
            .order("position"),
        ])
      : [{ data: [] }, { data: [] }];
    // Only published courses are named in public.
    const courseTitle = new Map(((courseRows ?? []) as { id: string; title: string }[]).map((c) => [c.id, c.title]));
    const modules = (moduleRows ?? []) as { course_id: string; title: string; sponsor_slot: number }[];

    return sponsors.map((s) => ({
      id: s.id,
      name: s.name,
      logoUrl: s.logo_url,
      logoOnDarkUrl: s.logo_on_dark_url,
      primaryColor: s.primary_color,
      message: s.message,
      linkUrl: s.link_url,
      videoUrl: s.video_url ?? null,
      credits: slots
        .filter((r) => r.sponsor_id === s.id && courseTitle.has(r.course_id))
        .sort((a, b) => a.slot - b.slot)
        .map((r) => ({
          courseTitle: courseTitle.get(r.course_id) as string,
          chapters: modules.filter((m) => m.course_id === r.course_id && m.sponsor_slot === r.slot).map((m) => m.title),
        })),
    }));
  } catch (error) {
    console.error("[sponsors] Could not load the public sponsor list:", error);
    return [];
  }
}
