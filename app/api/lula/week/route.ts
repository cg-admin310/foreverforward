// The weekly email to parents and guardians: what their kids did on LULA.
// Called once a week by the schedule in vercel.json, with
// `Authorization: Bearer <CRON_SECRET>`.
//
// GET /api/lula/week         send
// GET /api/lula/week?dry=1   count who would get one, send nothing

import { weekAtLula } from "@/lib/email/lula";
import { deliver, unsubscribeHeaders, unsubscribeUrl } from "@/lib/email/notify";
import { sharedKids } from "@/lib/lula/adults";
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
      .select("member_id, verified_email, checked_at, member:members!inner(full_name), kids:lula_kids(kid_id, member:members!inner(full_name))")
      .eq("weekly", true)
      .not("verified_at", "is", null)
      .order("member_id")
      .range(from, from + 49);
    if (error) return Response.json({ error: error.message }, { status: 500 });
    if (!parents?.length) break;
    for (const p of parents) {
      const own = p.kids as unknown as { kid_id: string; member: { full_name: string | null } }[];
      const also = (await sharedKids(db, p.member_id)).filter((s) => !own.some((k) => k.kid_id === s.kid));
      const { data: names } = also.length ? await db.from("members").select("id, full_name").in("id", also.map((s) => s.kid)) : { data: null };
      const kids = [...own.map((k) => ({ ...k, all: true })), ...also.map((s) => ({ kid_id: s.kid, member: { full_name: names?.find((n) => n.id === s.kid)?.full_name ?? null }, all: s.can === "manage" && !!p.checked_at }))];
      const weeks = await Promise.all(
        kids.map(async (k) => {
          const week = db.from("lula_activity").select("line", { count: "exact" }).eq("kid_id", k.kid_id).gte("at", since);
          // Who they meet stays with their parents.
          const { data, count } = await (k.all ? week : week.neq("kind", "friends")).order("at", { ascending: false }).limit(60);
          const lines = [...new Set((data ?? []).map((d) => d.line as string))];
          return { name: k.member.full_name?.trim().split(/\s+/)[0] || "Your kid", lines: lines.slice(0, SHOW), more: Math.max(0, (count ?? 0) - Math.min(SHOW, lines.length)) };
        })
      );
      const busy = weeks.filter((w) => w.lines.length);
      if (!busy.length || !p.verified_email) {
        quiet++;
        continue;
      }
      if (dry || (await deliver(p.verified_email, weekAtLula({ name: (p.member as unknown as { full_name: string | null }).full_name ?? "", kids: busy, unsubscribeUrl: unsubscribeUrl(p.verified_email, "lula") }), { tag: "lula-week", headers: unsubscribeHeaders(p.verified_email, "lula") }))) sent++;
    }
  }
  return Response.json({ sent, quiet });
}
