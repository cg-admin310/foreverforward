// The course maker. "plan" answers with a plan to edit. "write" streams
// progress a line at a time, then the id of the finished draft. "checks" writes
// the check before and after for a course the educator already has.

import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getOrgBySlug } from "@/lib/network/access";
import { engineEnabled } from "@/lib/network/engine";
import { cleanQuestions, replaceQuestions, writeCourse, writeLesson, writeNewCourse } from "@/lib/network/course-write";
import { Brief, draftPlan, MakerError, Plan, writeChecks, writeDraft } from "@/lib/lula/course-maker";
import { orgOf, schoolOfCourse, schoolOfOrg } from "@/lib/lula/school";
import { getLulaPlayer, type LulaPlayer } from "@/lib/lula/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 300;
const Body = z.discriminatedUnion("step", [z.object({ step: z.literal("plan"), brief: Brief }), z.object({ step: z.literal("write"), brief: Brief, plan: Plan }), z.object({ step: z.literal("checks"), courseId: z.uuid() })]);
const bad = (error: string, status: number) => NextResponse.json({ error }, { status });
const DAILY = 8;

export async function POST(request: NextRequest) {
  const me = await getLulaPlayer();
  if (!me?.canTeach) return bad("Only LULA Educators can do that.", 403);
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return bad(parsed.error.issues[0]?.message ?? "Check the form and try again.", 400);
  if (!engineEnabled()) return bad("The course maker isn't on yet. You can still build a course by hand.", 503);
  if (parsed.data.step === "checks") return checks(me, parsed.data.courseId);
  const school = schoolOfCourse(parsed.data.brief.grade);
  if (!me.teaches.includes(school)) return bad("You don't teach in that school yet. Ask Forever Forward to add you.", 403);
  const org = await getOrgBySlug(orgOf(school));
  if (!org) return bad("LULA isn't set up yet.", 503);
  const body = parsed.data;

  if (body.step === "plan") {
    try {
      return NextResponse.json({ plan: await draftPlan(body.brief) });
    } catch (e) {
      if (!(e instanceof MakerError)) console.error("Course plan failed:", e);
      return bad(e instanceof MakerError ? e.message : "The course maker is having trouble. Try again in a minute.", 502);
    }
  }

  const db = createAdminClient();
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count } = await db.from("net_courses").select("id", { count: "exact", head: true }).eq("org_id", org.id).eq("created_by", me.memberId).gte("created_at", since);
  if ((count ?? 0) >= DAILY) return bad("That's a lot of courses for one day. Come back tomorrow.", 429);

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(out) {
      let open = true;
      const send = (e: object) => {
        if (!open) return;
        try {
          out.enqueue(encoder.encode(`${JSON.stringify(e)}\n`));
        } catch {
          open = false;
        }
      };
      // Keeps the connection awake while it thinks.
      const beat = setInterval(() => send({}), 10_000);
      const made: string[] = [];
      let courseId: string | null = null;
      try {
        const total = body.plan.lessons.length;
        const w = await writeDraft(body.brief, body.plan, (n) => send({ say: `Writing lesson ${Math.min(n, total)} of ${total}` }));
        send({ say: "Saving your draft" });
        const ctx = { orgId: org.id, isHost: false, memberId: me.memberId };
        const need = <T,>(r: { success: boolean; data?: T; error?: string }): T => {
          if (!r.success) throw new MakerError(r.error ?? "That didn't save.");
          return r.data as T;
        };
        for (const l of w.lessons) {
          const minutes = Math.max(3, Math.min(30, l.minutes));
          made.push(need(await writeLesson(db, ctx, { title: l.title, topic: "school", summary: l.summary, body: l.body, keyPoints: l.key_points, estMinutes: minutes, isShared: false, status: "published", questions: l.quiz })).id);
        }
        const audience = `Grade ${body.brief.grade}${body.brief.standard ? `, aligned to ${body.brief.standard}` : ""}`.slice(0, 200);
        courseId = need(await writeNewCourse(db, ctx, { title: body.brief.title, audience, summary: body.plan.summary })).id;
        need(
          await writeCourse(db, ctx, courseId, {
            title: body.brief.title,
            summary: body.plan.summary,
            audience,
            coverImageUrl: null,
            estMinutes: w.lessons.reduce((n, l) => n + Math.max(3, Math.min(30, l.minutes)), 15),
            passThreshold: 70,
            isShared: false,
            status: "draft",
            items: made.map((lessonId, i) => ({ kind: "lesson", title: w.lessons[i].title, body: "", lessonId })),
            tests: { pretest: w.before, posttest: w.after, final: [] },
          })
        );
        send({ courseId });
      } catch (e) {
        if (!(e instanceof MakerError)) console.error("Course maker failed:", e);
        // Don't leave half a course behind.
        if (courseId) await db.from("net_courses").delete().eq("id", courseId);
        if (made.length) await db.from("net_lessons").delete().in("id", made);
        send({ error: e instanceof MakerError ? e.message : "The course maker is having trouble. Try again in a minute." });
      } finally {
        clearInterval(beat);
        if (open) out.close();
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}

async function checks(me: LulaPlayer, courseId: string) {
  const db = createAdminClient();
  const { data: c } = await db.from("net_courses").select("title, created_by, org:net_orgs!inner(slug), items:net_course_items(position, lesson:net_lessons(title, body, key_points))").eq("id", courseId).in("org.slug", me.teaches.map(orgOf)).maybeSingle();
  if (!c || c.created_by !== me.memberId) return bad("That course isn't yours.", 403);
  // A new check would make scores already taken mean something else.
  const { count } = await db.from("net_attempts").select("id, enrollment:net_enrollments!inner(offering:net_offerings!inner(course_id))", { count: "exact", head: true }).in("kind", ["pretest", "posttest"]).eq("enrollment.offering.course_id", courseId);
  if (count) return bad("Kids have already taken these checks, so they can't be replaced.", 409);
  type Item = { position: number; lesson: { title: string; body: string; key_points: string[] | null } | null };
  const lessons = (c.items as unknown as Item[]).sort((a, b) => a.position - b.position).flatMap((i) => (i.lesson ? [{ ...i.lesson, key_points: i.lesson.key_points ?? [] }] : []));
  if (!lessons.length) return bad("Add a lesson first.", 400);
  try {
    const w = await writeChecks(schoolOfOrg((c.org as unknown as { slug: string }).slug)!, c.title, lessons);
    const [pre, post] = [cleanQuestions(w.before), cleanQuestions(w.after)];
    if (!pre.rows || !post.rows || pre.rows.length !== post.rows.length) throw new MakerError("Those checks came back with pieces missing. Try again.");
    const error = (await replaceQuestions(db, { kind: "pretest", courseId }, pre.rows)) ?? (await replaceQuestions(db, { kind: "posttest", courseId }, post.rows));
    if (error) throw new MakerError("That didn't save. Try again.");
    return NextResponse.json({ questions: pre.rows.length });
  } catch (e) {
    if (!(e instanceof MakerError)) console.error("Course checks failed:", e);
    return bad(e instanceof MakerError ? e.message : "The course maker is having trouble. Try again in a minute.", 502);
  }
}
