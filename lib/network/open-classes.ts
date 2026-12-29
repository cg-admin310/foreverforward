// Open classes (cohorts) across the Learning Network, for the public "find a
// class" lists: adult classes on /network, teen classes on their Lula page. A class is listed when its
// organization switched "listed" on (migration 026), it is planned or running,
// hasn't ended, belongs to an active organization, and teaches one of Forever
// Forward's signature courses. Before migration 026 the query errors and the
// list is empty, so nothing is ever shown without an organization's say-so. Partner organizations'
// own courses are never listed here: partners get their courses from us.
//
// Only what a visitor needs to pick a class is returned: course, organization,
// dates and the schedule note. Join codes and instructors stay private.

import { createAdminClient } from "@/lib/supabase/admin";
import { startPath } from "@/lib/signup";
import { FACILITATOR_COURSE_SLUG } from "@/lib/network/learning-rules";
import { isTeenClass } from "@/lib/data/learning-network";

export interface OpenClass {
  id: string;
  name: string;
  courseSlug: string;
  courseTitle: string;
  audience: string | null;
  orgSlug: string;
  orgName: string;
  /** Taught by Forever Forward itself rather than a partner organization. */
  isHost: boolean;
  startsOn: string | null;
  endsOn: string | null;
  scheduleNote: string | null;
  /** Running now, rather than starting later. */
  running: boolean;
  /** Where a visitor goes to join: the org's sign-up, or its "Get on the list" form for this course while sign-up is closed. */
  joinHref: string;
}

function today(): string {
  // Classes are kept in Los Angeles dates.
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
}

/** Classes for young adults and adults, or the ones for teens. Never both in one list. */
export async function getOpenClasses(audience: "adults" | "teens" = "adults"): Promise<OpenClass[]> {
  try {
    const db = createAdminClient();
    const { data: cohorts, error } = await db
      .from("net_cohorts")
      .select("id, name, org_id, offering_id, starts_on, ends_on, schedule_note, status")
      .eq("listed", true)
      .in("status", ["planned", "active"]);
    if (error || !cohorts?.length) return [];

    const now = today();
    const live = (cohorts as {
      id: string;
      name: string;
      org_id: string;
      offering_id: string;
      starts_on: string | null;
      ends_on: string | null;
      schedule_note: string | null;
      status: "planned" | "active";
    }[]).filter((c) => !c.ends_on || c.ends_on >= now);
    if (!live.length) return [];

    const [{ data: orgs }, { data: offerings }] = await Promise.all([
      db
        .from("net_orgs")
        .select("id, slug, name, is_host")
        .eq("status", "active")
        .in("id", [...new Set(live.map((c) => c.org_id))]),
      db
        .from("net_offerings")
        .select("id, course_id, status")
        .eq("status", "active")
        .in("id", [...new Set(live.map((c) => c.offering_id))]),
    ]);
    const offeringById = new Map(((offerings ?? []) as { id: string; course_id: string }[]).map((o) => [o.id, o]));
    const courseIds = [...new Set([...offeringById.values()].map((o) => o.course_id))];
    if (!courseIds.length) return [];

    const { data: courses } = await db
      .from("net_courses")
      .select("id, slug, title, audience, tier, status")
      .eq("status", "published")
      .eq("tier", "signature")
      .neq("slug", FACILITATOR_COURSE_SLUG)
      .in("id", courseIds);
    const courseById = new Map(
      ((courses ?? []) as { id: string; slug: string; title: string; audience: string | null }[]).map((c) => [c.id, c])
    );
    const orgById = new Map(
      ((orgs ?? []) as { id: string; slug: string; name: string; is_host: boolean | null }[]).map((o) => [o.id, o])
    );

    return live
      .flatMap((c): OpenClass[] => {
        const org = orgById.get(c.org_id);
        const offering = offeringById.get(c.offering_id);
        const course = offering ? courseById.get(offering.course_id) : undefined;
        if (!org || !course || isTeenClass(course.slug) !== (audience === "teens")) return [];
        return [
          {
            id: c.id,
            name: c.name,
            courseSlug: course.slug,
            courseTitle: course.title,
            audience: course.audience,
            orgSlug: org.slug,
            orgName: org.name,
            isHost: Boolean(org.is_host),
            startsOn: c.starts_on,
            endsOn: c.ends_on,
            scheduleNote: c.schedule_note,
            running: c.status === "active" || (!!c.starts_on && c.starts_on <= now),
            joinHref: startPath(org.slug, c.offering_id),
          },
        ];
      })
      .sort((a, b) => (a.startsOn ?? "9999").localeCompare(b.startsOn ?? "9999"));
  } catch {
    // The list is a convenience: if it can't load, the page shows the waitlist.
    return [];
  }
}
