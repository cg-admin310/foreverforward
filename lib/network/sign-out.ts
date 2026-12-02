"use client";

import { createClient } from "@/lib/supabase/client";

/**
 * Signs out and clears what the course player keeps in this browser (unsent
 * journal drafts, "ff-draft:*"), so the next person on a shared or library
 * computer can't read them.
 */
export async function signOutAndForget(): Promise<void> {
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith("ff-draft:")) window.localStorage.removeItem(key);
    }
  } catch {
    // Storage can be blocked; signing out still matters more.
  }
  await createClient().auth.signOut();
}
