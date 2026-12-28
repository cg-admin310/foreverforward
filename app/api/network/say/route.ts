import { createAdminClient } from "@/lib/supabase/admin";
import { authorizeOrg, authorizeStaff } from "@/lib/network/access";
import { engineEnabled } from "@/lib/network/engine";
import { ADULT_AGE, ageOn } from "@/lib/network/safety";
import { judgeLine, practicedToday, practiceLimit, practiceTurn, SAY_MAX } from "@/lib/network/say-practice";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const json = (body: unknown, status = 200) => Response.json(body, { status });

/**
 * POST { orgId?, setting, turn, line }: judges one typed line of a Say It lab.
 * For signed-in adults only. Anyone else (and anyone once the day's tries are
 * used, or with AI off) gets an error, and the lab shows its own reply next to
 * theirs instead. The line is judged and forgotten.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const text = (k: string) => (typeof body?.[k] === "string" ? (body[k] as string) : "");
  const line = text("line").replace(/\s+/g, " ").trim();
  const found = practiceTurn(text("setting"), text("turn"));
  if (!found || line.length < 2 || line.length > SAY_MAX) return json({ error: "bad_request" }, 400);

  const orgId = text("orgId");
  const access = orgId ? await authorizeOrg(orgId, "member") : null;
  const viewer = access?.viewer ?? (await authorizeStaff());
  if (!viewer) return json({ error: "not_allowed" }, 403);
  if (!engineEnabled()) return json({ error: "off" }, 503);

  const db = createAdminClient();
  if (!viewer.isStaff) {
    const { data: who } = await db.from("members").select("date_of_birth").eq("id", viewer.member.id).maybeSingle();
    const dob = (who as { date_of_birth: string | null } | null)?.date_of_birth;
    const age = dob ? ageOn(dob) : null;
    // No birth date on file means we can't tell, so it's treated as under 18.
    if (age === null || age < ADULT_AGE) return json({ error: "not_allowed" }, 403);
    if ((await practicedToday(db, viewer.member.id)) >= practiceLimit()) return json({ error: "daily_limit" }, 429);
  }
  // Counted before the model is asked, so tries sent at the same time still count.
  const { error } = await db.from("net_engine_usage").insert({ member_id: viewer.member.id, org_id: access?.org.id ?? null, lesson_id: null, mode: "sample", cached: false });
  if (error) {
    console.error("say practice could not log usage", error.message);
    return json({ error: "off" }, 503);
  }
  try {
    const verdict = await judgeLine(found.setting, found.turn, line);
    return verdict ? json(verdict) : json({ error: "off" }, 503);
  } catch (e) {
    console.error("say practice", e instanceof Error ? e.message : e);
    return json({ error: "off" }, 503);
  }
}
