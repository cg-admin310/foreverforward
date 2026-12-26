// The weekly email to parents and guardians: what their kids did on Lula.
// Called once a week by the schedule in vercel.json, with
// `Authorization: Bearer <CRON_SECRET>`.
//
// GET /api/lula/week         send
// GET /api/lula/week?dry=1   count who would get one, send nothing

import { weekAtLula } from "@/lib/email/lula";
import { deliver } from "@/lib/email/notify";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 300;
const SHOW = 8;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Not allowed.", { status: 401 });
  const dry = new URL(req.url).searchParams.get("dry") === "1";
  const db = createAdminClient();
  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  // A year is long enough to look back on. After that we let it go.
  if (!dry) await db.from("lula_activity").delete().lt("at", new Date(Date.now() - 365 * 86_400_000).toISOString());
  let sent = 0;
  let quiet = 0;
  for (let from = 0; ; from += 50) {
    const { data: parents, error } = await db
      .from("lula_parents")
      .select("member_id, verified_email, member:members!inner(full_name), kids:lula_kids(kid_id, member:members!inner(full_name))")
      .eq("weekly", true)
      .not("verified_at", "is", null)
      .order("member_id")
      .range(from, from + 49);
    if (error) return Response.json({ error: error.message }, { status: 500 });
    if (!parents?.length) break;
    for (const p of parents) {
      const kids = p.kids as unknown as { kid_id: string; member: { full_name: string | null } }[];
      const weeks = await Promise.all(
        kids.map(async (k) => {
          const { data, count } = await db.from("lula_activity").select("line", { count: "exact" }).eq("kid_id", k.kid_id).gte("at", since).order("at", { ascending: false }).limit(60);
          const lines = [...new Set((data ?? []).map((d) => d.line as string))];
          return { name: k.member.full_name?.trim().split(/\s+/)[0] || "Your kid", lines: lines.slice(0, SHOW), more: Math.max(0, (count ?? 0) - Math.min(SHOW, lines.length)) };
        })
      );
      const busy = weeks.filter((w) => w.lines.length);
      if (!busy.length || !p.verified_email) {
        quiet++;
        continue;
      }
      if (dry || (await deliver(p.verified_email, weekAtLula({ name: (p.member as unknown as { full_name: string | null }).full_name ?? "", kids: busy }), { tag: "lula-week" }))) sent++;
    }
  }
  return Response.json({ sent, quiet });
}
