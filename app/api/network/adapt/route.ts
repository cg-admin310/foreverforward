import Anthropic from "@anthropic-ai/sdk";
import { createAdminClient, type AdminClient } from "@/lib/supabase/admin";
import { authorizeOrg } from "@/lib/network/access";
import { isStandard } from "@/lib/network/constants";
import {
  engineDailyLimit,
  engineEnabled,
  engineUsedToday,
  findVariant,
  logEngineUsage,
  parseEngineRequest,
  sampleOf,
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
 * POST { orgId, lessonId, style, lens, lensLabel?, mode: "sample" | "full" }
 * Streams the lesson rewritten for that style + lens as plain text.
 * A version that was already written comes straight from the cache.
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

  // The plain version is the lesson as written.
  if (isStandard(req.style, req.lens)) {
    return text(mode === "sample" ? sampleOf(source.body) : source.body);
  }

  const memberId = access.viewer.member.id;
  // Preset lenses share one version; a member's own topic gets a private one.
  const owner = variantOwner(req, memberId);
  const usage = { memberId, orgId, lessonId, mode } as const;

  const cached = await findVariant(db, lessonId, req.style, req.lens, owner);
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
