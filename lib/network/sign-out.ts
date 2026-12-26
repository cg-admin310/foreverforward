"use client";

import { createClient } from "@/lib/supabase/client";

/**
 * Signs out and clears what the course player keeps in this browser (unsent
 * journal drafts, "ff-draft:*") and the Lula room code, so the next person on a shared or library
 * computer can't read them.
 */
export async function signOutAndForget(): Promise<void> {
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith("ff-draft:")) window.localStorage.removeItem(key);
    }
    // The Lula room this person was in.
    for (const key of Object.keys(window.sessionStorage)) {
      if (key.startsWith("lula:")) window.sessionStorage.removeItem(key);
    }
  } catch {
    // Storage can be blocked; signing out still matters more.
  }
  await createClient().auth.signOut();
}
