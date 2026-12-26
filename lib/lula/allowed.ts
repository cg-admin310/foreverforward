import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Asks the database every 30 seconds whether this player may still be here,
 * so a parent's switch (or staff closing a family) ends a room or a call that's
 * already going. A failed check changes nothing: only a clear no does.
 * Returns a function that stops asking.
 */
export function whileAllowed(db: SupabaseClient, fn: "lula_in_room" | "lula_in_voice", topic: string, onNo: () => void): () => void {
  const t = setInterval(async () => {
    const { data, error } = await db.rpc(fn, { p_topic: topic });
    if (!error && data === false) {
      clearInterval(t);
      onNo();
    }
  }, 30_000);
  return () => clearInterval(t);
}
