import { createAdminClient } from "@/lib/supabase/admin";
import { headsetFor, noStore, runningTurn, settleTurn } from "@/lib/network/xr-server";

export const dynamic = "force-dynamic";

/**
 * GET /api/xr/turn (headset, Bearer token), every 3 s
 * -> { turn: null } | { turn: { id, firstName, module, stage, theme, version, control, watch } }
 *    401 bad_token (pair again)
 * Only the learner's first name is ever sent. Org headsets stay paired between
 * classes, so the site never answers 410 session_ended (the mock's old class
 * session); "Collect all headsets" just ends jobs and the headset gets turn: null.
 * Nothing running on this headset (the usual case): one read, no sweep.
 */
export async function GET(request: Request) {
  const db = createAdminClient();
  const device = await headsetFor(db, request);
  if (!device) return noStore({ error: "bad_token" }, 401);
  const running = await runningTurn(db, device.id);
  if (!running) return noStore({ turn: null });
  // Something is running here: end it first if it isn't really running any more.
  await settleTurn(db, running, device);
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
