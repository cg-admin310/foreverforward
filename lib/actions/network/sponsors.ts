"use server";

// Sponsors. Every organization keeps its own list of sponsors.
//
// - Partner organizations place up to four sponsor pages in courses they build
//   themselves (the course builder saves those; see saveCourse).
// - Forever Forward assigns a sponsor to each of the four slots on its
//   signature courses. A slot's sponsor presents one chapter: its name, colors,
//   logo, typeface and kind of business take over that chapter's scenes.
//
// Only an organization's admins can add, edit, delete or assign sponsors.

import { revalidatePath, revalidateTag } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { authorizeOrg, NOT_ALLOWED } from "@/lib/network/access";
import { MAX_SPONSOR_SLOTS, normalizeHex, orgPath } from "@/lib/network/constants";
import { isMissing } from "@/lib/network/missing";
import { parseVideoUrl } from "@/lib/network/video";
import type { ActionResult, BusinessType, NetSponsor } from "@/lib/network/types";

const BUSINESS_TYPES: BusinessType[] = ["store", "restaurant", "office", "clinic", "warehouse", "school"];
const FONTS = ["sans", "condensed", "serif", "rounded"];

export interface SponsorUse {
  courseId: string;
  courseTitle: string;
  slot: number;
  /** For Forever Forward courses: the chapter this slot presents. */
  chapter: string | null;
  /** Members who reached the sponsored chapter (or saw the sponsor page), across every org offering the course. */
  reached: number;
  /** Of those, how many finished the course. */
  finished: number;
}

export interface SponsorRow extends NetSponsor {
  uses: SponsorUse[];
}

export interface SignatureSlots {
  courseId: string;
  title: string;
  slots: { slot: number; sponsorId: string | null; chapters: string[] }[];
}

export interface SponsorsData {
  sponsors: SponsorRow[];
  /** Forever Forward only: its signature courses and who holds each slot. */
  signature: SignatureSlots[];
  isHost: boolean;
}

export async function getSponsors(orgId: string): Promise<ActionResult<SponsorsData>> {
  const access = await authorizeOrg(orgId, "admin");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const [{ data: sponsors }, { data: courses }] = await Promise.all([
    db.from("net_sponsors").select("*").eq("org_id", orgId).order("name"),
    db.from("net_courses").select("id, title, tier").eq("org_id", orgId),
  ]);
  const courseList = (courses ?? []) as { id: string; title: string; tier: string }[];
  const courseIds = courseList.map((c) => c.id);
  const [{ data: slots }, { data: modules }] = await Promise.all([
    courseIds.length
      ? db.from("net_course_sponsors").select("course_id, slot, sponsor_id").in("course_id", courseIds)
      : Promise.resolve({ data: [] }),
    courseIds.length
      ? db.from("net_course_modules").select("course_id, title, sponsor_slot, position").in("course_id", courseIds).not("sponsor_slot", "is", null).order("position")
      : Promise.resolve({ data: [] }),
  ]);
  const slotRows = (slots ?? []) as { course_id: string; slot: number; sponsor_id: string }[];
  const moduleRows = (modules ?? []) as { course_id: string; title: string; sponsor_slot: number }[];
  const titleOf = new Map(courseList.map((c) => [c.id, c.title]));
  const chaptersFor = (courseId: string, slot: number) =>
    moduleRows.filter((m) => m.course_id === courseId && m.sponsor_slot === slot).map((m) => m.title);

  // The sponsor report: who reached each sponsored chapter or page. Counts
  // only, never names, across every org that offers the course.
  const usedCourseIds = [...new Set(slotRows.map((r) => r.course_id))];
  const [{ data: offerings }, { data: items }] = await Promise.all([
    usedCourseIds.length ? db.from("net_offerings").select("id, course_id").in("course_id", usedCourseIds) : Promise.resolve({ data: [] }),
    usedCourseIds.length
      ? db.from("net_course_items").select("id, course_id, module_id, kind, sponsor_slot").in("course_id", usedCourseIds)
      : Promise.resolve({ data: [] }),
  ]);
  const offeringRows = (offerings ?? []) as { id: string; course_id: string }[];
  const { data: enrollments } = offeringRows.length
    ? await db.from("net_enrollments").select("offering_id, status, completed_item_ids").in("offering_id", offeringRows.map((o) => o.id))
    : { data: [] };
  const courseOfOffering = new Map(offeringRows.map((o) => [o.id, o.course_id]));
  const enrollmentRows = ((enrollments ?? []) as { offering_id: string; status: string; completed_item_ids: unknown }[]).map((e) => ({
    courseId: courseOfOffering.get(e.offering_id),
    finished: e.status === "completed",
    done: new Set(Array.isArray(e.completed_item_ids) ? (e.completed_item_ids as string[]) : []),
  }));
  const itemRows = (items ?? []) as { id: string; course_id: string; module_id: string | null; kind: string; sponsor_slot: number | null }[];
  const { data: modulesWithSlot } = usedCourseIds.length
    ? await db.from("net_course_modules").select("id, course_id, sponsor_slot").in("course_id", usedCourseIds).not("sponsor_slot", "is", null)
    : { data: [] };
  const reachFor = (courseId: string, slot: number) => {
    const chapterIds = new Set(
      ((modulesWithSlot ?? []) as { id: string; course_id: string; sponsor_slot: number }[])
        .filter((m) => m.course_id === courseId && m.sponsor_slot === slot)
        .map((m) => m.id)
    );
    // A chapter counts as reached when any of its steps is done; a partner's
    // sponsor page counts when the member has moved past it.
    const marker = itemRows
      .filter((it) => it.course_id === courseId && ((it.module_id && chapterIds.has(it.module_id)) || (it.kind === "sponsor" && it.sponsor_slot === slot)))
      .map((it) => it.id);
    const reachedRows = enrollmentRows.filter((e) => e.courseId === courseId && marker.some((id) => e.done.has(id)));
    return { reached: reachedRows.length, finished: reachedRows.filter((e) => e.finished).length };
  };

  const rows: SponsorRow[] = ((sponsors ?? []) as NetSponsor[]).map((s) => ({
    ...s,
    uses: slotRows
      .filter((r) => r.sponsor_id === s.id)
      .map((r) => ({
        courseId: r.course_id,
        courseTitle: titleOf.get(r.course_id) ?? "A course",
        slot: r.slot,
        chapter: chaptersFor(r.course_id, r.slot)[0] ?? null,
        ...reachFor(r.course_id, r.slot),
      })),
  }));

  const signature: SignatureSlots[] = access.org.is_host
    ? courseList
        .filter((c) => c.tier === "signature")
        .map((c) => ({
          courseId: c.id,
          title: c.title,
          slots: Array.from({ length: MAX_SPONSOR_SLOTS }, (_, i) => ({
            slot: i + 1,
            sponsorId: slotRows.find((r) => r.course_id === c.id && r.slot === i + 1)?.sponsor_id ?? null,
            chapters: chaptersFor(c.id, i + 1),
          })),
        }))
    : [];

  return { success: true, data: { sponsors: rows, signature, isHost: access.org.is_host } };
}

export interface SponsorInput {
  name: string;
  logoUrl: string | null;
  logoOnDarkUrl: string | null;
  primaryColor: string;
  accentColor: string;
  font: string;
  message: string;
  linkUrl: string;
  /** A YouTube or Vimeo link, or empty for no video. */
  videoUrl: string;
  businessType: BusinessType;
}

function cleanLink(raw: string): { url: string | null; error?: string } {
  const value = raw.trim();
  if (!value) return { url: null };
  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const u = new URL(withScheme);
    if (u.protocol !== "https:" && u.protocol !== "http:") return { url: null, error: "The link has to be a web address." };
    return { url: u.toString() };
  } catch {
    return { url: null, error: "That link doesn't look like a web address." };
  }
}

/** Only YouTube and Vimeo links. Stored as entered (with https:// added when it was left off). */
function cleanVideo(raw: string | undefined): { url: string | null; error?: string } {
  const value = (raw ?? "").trim();
  if (!value) return { url: null };
  if (value.length > 300 || !parseVideoUrl(value)) {
    return { url: null, error: "That isn't a YouTube or Vimeo video link. Copy the link from the video's Share button." };
  }
  return { url: /^https?:\/\//i.test(value) ? value : `https://${value}` };
}

export async function saveSponsor(
  orgId: string,
  sponsorId: string | null,
  input: SponsorInput
): Promise<ActionResult<{ id: string; videoNotSaved?: boolean }>> {
  const access = await authorizeOrg(orgId, "admin");
  if (!access) return NOT_ALLOWED;
  const name = input.name.trim();
  if (name.length < 2) return { success: false, error: "Give the sponsor a name." };
  const link = cleanLink(input.linkUrl);
  if (link.error) return { success: false, error: link.error };
  const video = cleanVideo(input.videoUrl);
  if (video.error) return { success: false, error: video.error };

  const base = {
    org_id: orgId,
    name: name.slice(0, 80),
    logo_url: input.logoUrl || null,
    logo_on_dark_url: input.logoOnDarkUrl || null,
    primary_color: normalizeHex(input.primaryColor, "#0F1E45"),
    accent_color: normalizeHex(input.accentColor, "#F2A93B"),
    font: FONTS.includes(input.font) ? input.font : "sans",
    message: input.message.trim().slice(0, 400) || null,
    link_url: link.url,
    business_type: BUSINESS_TYPES.includes(input.businessType) ? input.businessType : "office",
    updated_at: new Date().toISOString(),
  };
  const row = { ...base, video_url: video.url };

  const db = createAdminClient();
  if (sponsorId) {
    const { data: existing } = await db.from("net_sponsors").select("org_id").eq("id", sponsorId).maybeSingle();
    if (!existing || existing.org_id !== orgId) return NOT_ALLOWED;
    // A sample stops being a sample once an admin edits it into a real sponsor.
    let { error } = await db.from("net_sponsors").update({ ...row, is_sample: false }).eq("id", sponsorId);
    // Before migration 023 there's no video_url column: save everything else.
    let videoNotSaved = false;
    if (isMissing(error)) {
      ({ error } = await db.from("net_sponsors").update({ ...base, is_sample: false }).eq("id", sponsorId));
      videoNotSaved = !!video.url;
    }
    if (error) return { success: false, error: error.message };
    revalidateSponsors(access.org.slug);
    return { success: true, data: { id: sponsorId, videoNotSaved } };
  }
  let { data, error } = await db.from("net_sponsors").insert(row).select("id").single();
  let videoNotSaved = false;
  if (isMissing(error)) {
    ({ data, error } = await db.from("net_sponsors").insert(base).select("id").single());
    videoNotSaved = !!video.url;
  }
  if (error || !data) return { success: false, error: error?.message ?? "Could not add the sponsor." };
  revalidateSponsors(access.org.slug);
  return { success: true, data: { id: data.id as string, videoNotSaved } };
}

/** The org's pages, and the public Sponsors page (which lists the host's sponsors). */
function revalidateSponsors(orgSlug: string) {
  revalidatePath(orgPath(orgSlug), "layout");
  revalidateTag("public-sponsors", { expire: 0 });
  revalidatePath("/get-involved/sponsor");
}

export async function deleteSponsor(orgId: string, sponsorId: string): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "admin");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: existing } = await db.from("net_sponsors").select("org_id").eq("id", sponsorId).maybeSingle();
  if (!existing || existing.org_id !== orgId) return NOT_ALLOWED;
  // Sponsor pages that showed this sponsor are removed from partner courses too,
  // so members never land on an empty page.
  const { data: slots } = await db.from("net_course_sponsors").select("course_id, slot").eq("sponsor_id", sponsorId);
  for (const s of (slots ?? []) as { course_id: string; slot: number }[]) {
    const { data: course } = await db.from("net_courses").select("tier").eq("id", s.course_id).maybeSingle();
    if (course?.tier !== "signature") {
      await db.from("net_course_items").delete().eq("course_id", s.course_id).eq("kind", "sponsor").eq("sponsor_slot", s.slot);
    }
  }
  const { error } = await db.from("net_sponsors").delete().eq("id", sponsorId);
  if (error) return { success: false, error: error.message };
  revalidateSponsors(access.org.slug);
  return { success: true };
}

/** Forever Forward: put a sponsor in one slot of a signature course, or empty the slot. */
export async function assignSignatureSlot(
  orgId: string,
  courseId: string,
  slot: number,
  sponsorId: string | null
): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "admin");
  if (!access || !access.org.is_host) return NOT_ALLOWED;
  if (!Number.isInteger(slot) || slot < 1 || slot > MAX_SPONSOR_SLOTS) return { success: false, error: "There are four sponsor slots." };
  const db = createAdminClient();
  const { data: course } = await db.from("net_courses").select("org_id, tier").eq("id", courseId).maybeSingle();
  if (!course || course.org_id !== orgId || course.tier !== "signature") return NOT_ALLOWED;
  if (sponsorId) {
    const { data: sponsor } = await db.from("net_sponsors").select("org_id").eq("id", sponsorId).maybeSingle();
    if (!sponsor || sponsor.org_id !== orgId) return NOT_ALLOWED;
    const { error } = await db
      .from("net_course_sponsors")
      .upsert({ course_id: courseId, slot, sponsor_id: sponsorId }, { onConflict: "course_id,slot" });
    if (error) return { success: false, error: error.message };
  } else {
    await db.from("net_course_sponsors").delete().eq("course_id", courseId).eq("slot", slot);
  }
  revalidatePath("/network", "layout");
  revalidateTag("public-sponsors", { expire: 0 });
  revalidatePath("/get-involved/sponsor");
  return { success: true };
}
