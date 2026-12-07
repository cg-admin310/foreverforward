import { createAdminClient } from "@/lib/supabase/admin";
import { headsetFor, noStore, runningTurn, sweep } from "@/lib/network/xr-server";

export const dynamic = "force-dynamic";

/**
 * GET /api/xr/turn (headset, Bearer token), every 3 s
 * -> { turn: null } | { turn: { id, firstName, module, stage, theme, version, control, watch } }
 *    401 bad_token (pair again), 410 session_ended
 * Only the learner's first name is ever sent.
 */
export async function GET(request: Request) {
  const db = createAdminClient();
  const device = await headsetFor(db, request);
  if (!device) return noStore({ error: "bad_token" }, 401);
  if (device.session_ended_at) return noStore({ error: "session_ended" }, 410);

  await sweep(db, { deviceId: device.id });
  const t = await runningTurn(db, device.id);
  if (!t) return noStore({ turn: null });
  return noStore({
    turn: {
      id: t.id,
      firstName: t.first_name,
      module: t.module,
      stage: t.stage,
      theme: t.theme,
      version: 1,
      control: t.control,
      watch: t.watch,
    },
  });
}
