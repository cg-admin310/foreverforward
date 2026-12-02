// The "Start here" checklist for a partner organization: what's done and
// what's next on the way to a first class, worked out from the organization's
// own data so it ticks itself off. Server-only (not a server action); the
// page checks access first.

import { FACILITATOR_COURSE_SLUG } from "@/lib/network/learning-rules";
import type { AdminClient } from "@/lib/supabase/admin";

export interface StartCourse {
  courseId: string;
  offeringId: string;
  slug: string;
  title: string;
  forTeens: boolean;
  classes: number;
  sessions: number;
  learners: number;
}

export interface StartStep {
  key: "course" | "teens" | "facilitator" | "trained" | "class" | "sessions" | "learners";
  done: boolean;
  title: string;
  detail: string;
  /** Path inside the org's manage area, or an absolute network path. */
  href: string;
  action: string;
}

export interface StartChecklist {
  steps: StartStep[];
  courses: StartCourse[];
  done: number;
  total: number;
}

export async function loadStartChecklist(
  db: AdminClient,
  org: { id: string; slug: string; serves_minors: boolean }
): Promise<StartChecklist> {
  const { data: host } = await db.from("net_orgs").select("id").eq("is_host", true).maybeSingle();
  const { data: offerings } = await db
    .from("net_offerings")
    .select("id, course_id, status, net_courses!inner(id, slug, title, org_id, tier, game_mode)")
    .eq("org_id", org.id)
    .eq("status", "active");

  // Member courses: Forever Forward's signature courses (not the facilitator
  // training, which is for leaders) and any course the org built itself.
  const signature = (offerings ?? []).filter((o) => {
    const c = o.net_courses as unknown as { org_id: string; tier: string; slug: string };
    if (c.slug === FACILITATOR_COURSE_SLUG) return false;
    return (c.tier === "signature" && c.org_id === host?.id) || c.org_id === org.id;
  });
  const offeringIds = signature.map((o) => o.id as string);

  const [{ data: cohorts }, { data: sessions }, { data: enrollments }, { data: leaders }] = await Promise.all([
    offeringIds.length
      ? db.from("net_cohorts").select("id, offering_id, instructor_id, status").in("offering_id", offeringIds)
      : Promise.resolve({ data: [] as { id: string; offering_id: string; instructor_id: string | null; status: string }[] }),
    db.from("net_events").select("id, cohort_id").eq("org_id", org.id).not("cohort_id", "is", null),
    offeringIds.length
      ? db.from("net_enrollments").select("id, offering_id").in("offering_id", offeringIds)
      : Promise.resolve({ data: [] as { id: string; offering_id: string }[] }),
    db
      .from("net_org_members")
      .select("member_id, role, status, members!inner(facilitator_trained_at)")
      .eq("org_id", org.id)
      .eq("status", "active")
      .in("role", ["admin", "instructor"]),
  ]);

  const cohortList = cohorts ?? [];
  const sessionsByCohort = new Map<string, number>();
  for (const s of sessions ?? []) {
    const id = s.cohort_id as string;
    sessionsByCohort.set(id, (sessionsByCohort.get(id) ?? 0) + 1);
  }

  const courses: StartCourse[] = signature.map((o) => {
    const c = o.net_courses as unknown as { id: string; slug: string; title: string; game_mode: boolean };
    const mine = cohortList.filter((k) => k.offering_id === o.id);
    return {
      courseId: c.id,
      offeringId: o.id as string,
      slug: c.slug,
      title: c.title,
      forTeens: c.game_mode,
      classes: mine.length,
      sessions: mine.reduce((n, k) => n + (sessionsByCohort.get(k.id) ?? 0), 0),
      learners: (enrollments ?? []).filter((e) => e.offering_id === o.id).length,
    };
  });

  const leaderRows = leaders ?? [];
  const instructors = leaderRows.filter((l) => l.role === "instructor").length;
  const trained = leaderRows.filter(
    (l) => !!(l.members as unknown as { facilitator_trained_at: string | null }).facilitator_trained_at
  ).length;
  const teensCourse = courses.some((c) => c.forTeens);
  const firstCourse = courses[0];
  const classes = cohortList.length;
  const sessionCount = [...sessionsByCohort.values()].reduce((n, v) => n + v, 0);
  const learners = courses.reduce((n, c) => n + c.learners, 0);
  const coursesPath = "manage/courses";
  const classesPath = firstCourse ? `manage/courses/${firstCourse.courseId}/classes` : coursesPath;

  const steps: StartStep[] = [
    {
      key: "course",
      done: courses.length > 0,
      title: "Add or build a course",
      detail:
        courses.length > 0
          ? `You offer ${courses.map((c) => c.title).join(" and ")}.`
          : "Add The Father Forward Project or Tech Ready Youth to your catalog (free for your members), or build your own course.",
      href: coursesPath,
      action: "Open courses",
    },
  ];
  if (teensCourse) {
    steps.push({
      key: "teens",
      done: org.serves_minors,
      title: "Turn on teen membership",
      detail: org.serves_minors
        ? "Teens 13 to 17 can join once a parent or guardian agrees."
        : "Tech Ready Youth is for ages 13 to 18. Turn on \"Teens 13 to 17 can join\" so they can sign up with a guardian's OK.",
      href: "manage/settings",
      action: "Open settings",
    });
  }
  steps.push(
    {
      key: "facilitator",
      done: instructors > 0 || leaderRows.length > 1,
      title: "Name who will lead your classes",
      detail: "Give your facilitators the instructor role so they can run classes, take attendance and read the guide.",
      href: "manage/members",
      action: "Open members",
    },
    {
      key: "trained",
      done: trained > 0,
      title: "Take the facilitator course",
      detail:
        trained > 0
          ? `${trained} of your leaders ${trained === 1 ? "has" : "have"} finished it.`
          : "A 50-minute course on running a session, leading the labs and handling hard moments. Add it from the courses catalog.",
      href: coursesPath,
      action: "Find the course",
    },
    {
      key: "class",
      done: classes > 0,
      title: "Create your first class",
      detail: "A class has dates, a facilitator and a join code your learners use to get in.",
      href: classesPath,
      action: "Open classes",
    },
    {
      key: "sessions",
      done: sessionCount > 0,
      title: "Plan your sessions",
      detail: "Put one session per chapter on the calendar. Each chapter can be run in 60 or 90 minutes.",
      href: classesPath,
      action: "Plan sessions",
    },
    {
      key: "learners",
      done: learners > 0,
      title: "Bring learners in",
      detail: "Share the class join code, or paste your list of names and emails into the class.",
      href: classesPath,
      action: "Add learners",
    }
  );

  return { steps, courses, done: steps.filter((s) => s.done).length, total: steps.length };
}
