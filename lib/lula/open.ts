import "server-only";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { CLOSED, type Open, type Openable } from "./open-names";

/** What's open on LULA right now. If we can't tell, it's closed. */
export const getOpen = cache(async (): Promise<Open> => {
  try {
    const { data, error } = await createAdminClient().from("lula_open").select("what, is_open");
    if (error) return CLOSED;
    return { ...CLOSED, ...Object.fromEntries((data as { what: Openable; is_open: boolean }[]).map((r) => [r.what, r.is_open === true])) };
  } catch {
    return CLOSED;
  }
});
