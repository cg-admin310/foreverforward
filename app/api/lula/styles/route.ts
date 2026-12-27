// Writes the other versions of Lula lessons: story, pictures and steps.
//
// GET   the schedule in vercel.json, with `Authorization: Bearer <CRON_SECRET>`.
//       Catches lessons built by hand and lessons that changed.
// POST  { courseId } from an educator's lessons page, for their own course.
//       Answers a line at a time: { done, of }.

import { getLulaPlayer } from "@/lib/lula/server";
import { missingStyles, writeStyles } from "@/lib/lula/styles";
import { orgOf } from "@/lib/lula/school";
import { getViewer } from "@/lib/network/access";
import { engineEnabled } from "@/lib/network/engine";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 300;
const ROOM = 200_000;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Not allowed.", { status: 401 });
  if (!engineEnabled()) return Response.json({ off: true });
  const db = createAdminClient();
  const todo = await missingStyles(db, { quietFor: 20 * 60_000 });
  if (new URL(req.url).searchParams.get("dry") === "1") return Response.json({ waiting: todo.length });
  return Response.json({ wrote: await writeStyles(db, todo.slice(0, 12), Date.now() + ROOM), waiting: Math.max(0, todo.length - 12) });
}

export async function POST(req: Request) {
  const no = (error: string, status: number) => Response.json({ error }, { status });
  const [me, viewer] = await Promise.all([getLulaPlayer(), getViewer()]);
  if (!me?.canTeach) return no("Only Lula educators can do that.", 403);
  const { courseId } = (await req.json().catch(() => ({}))) as { courseId?: unknown };
  if (typeof courseId !== "string" || !/^[0-9a-f-]{36}$/i.test(courseId)) return no("That course isn't yours.", 403);
  const db = createAdminClient();
  const { data: c } = await db.from("net_courses").select("created_by, org:net_orgs!inner(slug)").eq("id", courseId).in("org.slug", me.teaches.map(orgOf)).maybeSingle();
  if (!c || (c.created_by !== me.memberId && !viewer?.isStaff)) return no("That course isn't yours.", 403);
  if (!engineEnabled()) return no("This isn't on yet. Kids can still read every lesson as you wrote it.", 503);
  const todo = await missingStyles(db, { courseId });
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(out) {
      let open = true;
      const send = (o: object) => {
        if (!open) return;
        try {
          out.enqueue(enc.encode(`${JSON.stringify(o)}\n`));
        } catch {
          open = false; // They left. Keep writing.
        }
      };
      const beat = setInterval(() => send({}), 10_000);
      send({ done: 0, of: todo.length });
      const wrote = await writeStyles(db, todo, Date.now() + ROOM, (done) => send({ done, of: todo.length })).catch(() => 0);
      send({ finished: true, wrote, of: todo.length });
      clearInterval(beat);
      if (open) out.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}
