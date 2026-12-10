import { createAdminClient } from "@/lib/supabase/admin";
import { validateResult, type XrResultBody } from "@/lib/network/xr";
import { headsetFor, noStore, nowIso, pauseSoFar, type XrTurnRow } from "@/lib/network/xr-server";

export const dynamic = "force-dynamic";

const MAX_BODY = 64 * 1024;

/**
 * POST /api/xr/turn/:id/result (headset, Bearer token)
 * { done, errors, hintsUsed, seconds }
 * -> 202 { status: "awaiting_confirmation" }; a repeat of a result already here -> 200 { status }
 *    400 bad_json | done_must_be_boolean | unknown_error_code | bad_hints | bad_seconds | no_member_data_allowed
 *    401 bad_token, 404 unknown_turn
 * The result waits for the instructor to confirm it.
 * A headset reports on its own jobs. That includes jobs of the headset it
 * replaced when it was paired again (they move with it, migration 029), and,
 * for a result still in its outbox, a job whose headset was removed, as long
 * as the job belongs to this headset's org. Such late results are marked so
 * the instructor can check them.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = createAdminClient();
  const device = await headsetFor(db, request);
  if (!device) return noStore({ error: "bad_token" }, 401);

  const { data } = await db.from("net_xr_turns").select("*").eq("id", id).maybeSingle();
  const t = data as XrTurnRow | null;
  // A headset can only report on its own jobs (or an orphaned one of its org, see above).
  const own = !!t && t.device_id === device.id;
  const orphan = !!t && !t.device_id && !!device.org_id && t.org_id === device.org_id;
  if (!t || (!own && !orphan)) return noStore({ error: "unknown_turn" }, 404);

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return noStore({ error: "bad_json" }, 400);
    body = text ? JSON.parse(text) : {};
  } catch {
    return noStore({ error: "bad_json" }, 400);
  }
  const bad = validateResult(body);
  if (bad) return noStore({ error: bad }, 400);
  const r = body as XrResultBody;

  // A retry of a result already here, or one for a job already settled.
  if (t.result_at || t.status === "confirmed" || t.status === "discarded") return noStore({ status: t.status });

  const late = orphan || t.previous_device_id ? "reconnected" : t.status !== "in_progress" ? "after_end" : null;
  const result = {
    done: r.done,
    errors: r.errors,
    hints_used: r.hintsUsed,
    seconds: r.seconds,
    result_at: nowIso(),
    ...(late ? { result_late: late } : {}),
  };
  // Still running: it ends now. Already interrupted or stopped (a late result): it's kept all the same.
  const update =
    t.status === "in_progress"
      ? {
          ...result,
          status: "awaiting_confirmation",
          end_reason: null,
          ended_at: nowIso(),
          paused_at: null,
          paused_seconds: (t.paused_seconds ?? 0) + pauseSoFar(t),
          watch: false,
        }
      : { ...result, status: "awaiting_confirmation", end_reason: null };
  const { data: saved } = await db
    .from("net_xr_turns")
    .update(update)
    .eq("id", t.id)
    .is("result_at", null)
    .select("status")
    .maybeSingle();
  if (!saved) {
    // Another copy of this result got here first.
    const { data: now } = await db.from("net_xr_turns").select("status").eq("id", t.id).maybeSingle();
    return noStore({ status: now?.status ?? "awaiting_confirmation" });
  }
  if (t.watch) {
    await db.storage.from("xr-view").remove([`${device.id}.jpg`]).catch(() => undefined);
  }
  return noStore({ status: "awaiting_confirmation" }, 202);
}
