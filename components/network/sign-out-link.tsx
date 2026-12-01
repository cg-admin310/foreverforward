"use client";

import { createClient } from "@/lib/supabase/client";

export function SignOutLink({ to }: { to: string }) {
  return (
    <button
      type="button"
      onClick={async () => {
        await createClient().auth.signOut();
        window.location.assign(to);
      }}
      className="text-sm font-medium text-[var(--ff-muted)] underline-offset-2 hover:underline"
    >
      Sign out
    </button>
  );
}
