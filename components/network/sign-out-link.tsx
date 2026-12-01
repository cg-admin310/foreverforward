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
      className="text-sm font-medium text-[#5C594F] underline-offset-2 hover:underline"
    >
      Sign out
    </button>
  );
}
