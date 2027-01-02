"use client";

import { flushProgress } from "@/lib/lula/progress";
import { signOutAndForget } from "@/lib/network/sign-out";
import { createClient } from "@/lib/supabase/client";

/**
 * Signs out for real: saves what they were doing, ends the session, clears what
 * this browser kept, and loads the next page fresh. `everywhere` also ends it
 * on every other phone and computer.
 */
export async function leaveLula(to: string, everywhere = false): Promise<void> {
  await flushProgress().catch(() => {});
  if (everywhere) await createClient().auth.signOut({ scope: "global" }).catch(() => {});
  await signOutAndForget().catch(() => {});
  window.location.assign(to);
}
