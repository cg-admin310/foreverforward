import Anthropic from "@anthropic-ai/sdk";
import { createAdminClient, type AdminClient } from "@/lib/supabase/admin";
import { authorizeOrg } from "@/lib/network/access";
import { TEEN_COURSE_SLUGS, isStandard } from "@/lib/network/constants";
import { READERS } from "@/lib/lula/course-maker";
import { schoolOfOrg } from "@/lib/lula/school";
import { ADULT_AGE, ageOn } from "@/lib/network/safety";
import {
  authoredTeenBody,
  engineDailyLimit,
  engineEnabled,
  engineUsedToday,
  findVariant,
  logEngineUsage,
  parseEngineRequest,
  sampleOf,
  variantLens,
  saveVariant,
  streamRewrite,
  variantOwner,
} from "@/lib/network/engine";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

function json(body: Record<string, unknown>, status: number) {
  return Response.json(body, { status });
}

function text(body: string) {
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

/** A member may read a lesson that sits in a course they are enrolled in. */
async function memberHasLesson(
  db: AdminClient,
  orgId: string,
  memberId: string,
  lessonId: string
): Promise<boolean> {
  const { data: enrollments } = await db
    .from("net_enrollments")
    .select("offering_id")
    .eq("org_id", orgId)
    .eq("member_id", memberId)
    .eq("access", "active");
  const offeringIds = ((enrollments ?? []) as { offering_id: string }[]).map((e) => e.offering_id);
  if (offeringIds.length === 0) return false;
  const { data: offerings } = await db.from("net_offerings").select("course_id").in("id", offeringIds);
  const courseIds = ((offerings ?? []) as { course_id: string }[]).map((o) => o.course_id);
  if (courseIds.length === 0) return false;
  const { count } = await db
    .from("net_course_items")
    .select("id", { count: "exact", head: true })
    .eq("lesson_id", lessonId)
    .in("course_id", courseIds);
  return (count ?? 0) > 0;
}

/**
 * Present mode puts a lesson on the wall for a whole room. When the course
 * being presented is one written for teenagers, the room reads the teen
 * version even though the presenter is an adult. The browser only names the
 * course step it is showing; the course is looked up here.
 */
async function presentingToTeens(db: AdminClient, courseItemId: string, lessonId: string): Promise<boolean> {
  const { data: item } = await db
    .from("net_course_items")
    .select("course_id, lesson_id")
    .eq("id", courseItemId)
    .maybeSingle();
  if (!item || item.lesson_id !== lessonId) return false;
  const { data: course } = await db.from("net_courses").select("slug, tier").eq("id", item.course_id).maybeSingle();
  return !!course && course.tier === "signature" && TEEN_COURSE_SLUGS.includes(course.slug as string);
}

/**
 * POST { orgId, lessonId, style, lens, lensLabel?, mode: "sample" | "full", courseItemId? }
 * Streams the lesson rewritten for that style + lens as plain text.
 * A version that was already written comes straight from the cache.
 * A learner under 18 reads the hand-written teen version as the plain lesson
 * (when there is one); so does present mode for a teen course (courseItemId).
 * Errors: 410 unavailable (staff blocked that version), 429 daily_limit,
 * 503 engine_off. The browser falls back to the plain lesson for each.
 */
export async function POST(request: Request) {
  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  const orgId = typeof payload.orgId === "string" ? payload.orgId : "";
  const lessonId = typeof payload.lessonId === "string" ? payload.lessonId : "";
  const mode = payload.mode === "sample" ? "sample" : "full";
  const courseItemId = typeof payload.courseItemId === "string" ? payload.courseItemId : "";
  const req = parseEngineRequest(payload);
  if (!orgId || !lessonId || !req) return json({ error: "bad_request" }, 400);

  const access = await authorizeOrg(orgId, "member");
  if (!access) return json({ error: "not_allowed" }, 403);

  const db = createAdminClient();
  const { data: lesson } = await db
    .from("net_lessons")
    .select("id, org_id, title, body, key_points, is_shared, status")
    .eq("id", lessonId)
    .maybeSingle();
  if (!lesson) return json({ error: "not_found" }, 404);

  const teacherCanSee =
    access.canTeach && (lesson.org_id === orgId || (lesson.is_shared && lesson.status === "published"));
  if (!teacherCanSee && !(await memberHasLesson(db, orgId, access.viewer.member.id, lessonId))) {
    return json({ error: "not_allowed" }, 403);
  }

  const source = {
    title: lesson.title as string,
    body: lesson.body as string,
    key_points: Array.isArray(lesson.key_points) ? (lesson.key_points as string[]) : [],
  };

  const memberId = access.viewer.member.id;
  const standard = isStandard(req.style, req.lens);
  // A learner under 18 gets examples from a teenager's life, in a version kept
  // apart from the one adults read. Staff previewing a lesson read the adult
  // one, except in present mode for a teen course, where the room is teens.
  if (!access.canTeach) {
    const { data: who } = await db.from("members").select("date_of_birth").eq("id", memberId).maybeSingle();
    const dob = (who as { date_of_birth: string | null } | null)?.date_of_birth ?? null;
    const age = dob ? ageOn(dob) : null;
    if (age !== null && age < ADULT_AGE) req.audience = "teen";
  } else if (standard && courseItemId && (await presentingToTeens(db, courseItemId, lessonId))) {
    req.audience = "teen";
  }

  const school = req.audience === "teen" ? schoolOfOrg(access.org.slug) : null;
  if (school) req.readers = READERS[school];

  // For a teen, the hand-written teen version stands in for the lesson as
  // written: it is what they read by default and what a rewrite starts from.
  // Blocked or missing, it is the original lesson, exactly as for an adult.
  if (req.audience === "teen") {
    const teenBody = await authoredTeenBody(db, lessonId);
    if (teenBody) source.body = teenBody;
  }

  // The plain version is the lesson as written. The model is never called for it.
  if (standard) {
    return text(mode === "sample" ? sampleOf(source.body) : source.body);
  }

  // Preset lenses share one version; a member's own topic gets a private one.
  const owner = variantOwner(req, memberId);
  const usage = { memberId, orgId, lessonId, mode } as const;

  const cached = await findVariant(db, lessonId, req.style, variantLens(req), owner);
  // Staff blocked this version: it is never served or rewritten. The member
  // reads the plain lesson (staff can delete it instead to allow a fresh one).
  if (cached?.blocked) return json({ error: "unavailable" }, 410);
  // A stale version (written before the current picture blocks) is written again below.
  if (cached && !cached.stale) {
    await logEngineUsage(db, { ...usage, cached: true });
    return text(mode === "sample" ? sampleOf(cached.body) : cached.body);
  }

  if (!engineEnabled()) return json({ error: "engine_off" }, 503);

  // Daily limit: only requests that call the model count (see engine.ts).
  if (!access.viewer.isStaff && (await engineUsedToday(db, memberId)) >= engineDailyLimit()) {
    return json(
      {
        error: "daily_limit",
        message:
          "You've used today's rewrites. The plain version is right here, and you can pick a new style again tomorrow.",
      },
      429
    );
  }
  // Logged before the model is called so requests made at the same time still count.
  await logEngineUsage(db, { ...usage, cached: false });

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let open = true;
      const send = (chunk: string) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          open = false; // reader went away; keep going so the version still gets cached
        }
      };
      try {
        const rewrite = streamRewrite(source, req, mode);
        rewrite.on("text", send);
        const final = await rewrite.finalMessage();
        const body = final.content
          .map((block) => (block.type === "text" ? block.text : ""))
          .join("")
          .trim();
        // Only a complete, natural finish is worth keeping for everyone else.
        if (mode === "full" && final.stop_reason === "end_turn" && body.length > 200) {
          await saveVariant(db, lessonId, req, body, owner);
        } else if (final.stop_reason !== "end_turn" && !(mode === "sample" && body)) {
          send("\n\n[[engine-incomplete]]");
        }
      } catch (error) {
        if (error instanceof Anthropic.RateLimitError) {
          console.warn("lesson engine rate limited");
        } else if (error instanceof Anthropic.APIError) {
          console.error(`lesson engine API error ${error.status}: ${error.message}`);
        } else {
          console.error("lesson engine error", error);
        }
        send("\n\n[[engine-incomplete]]");
      } finally {
        if (open) controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
