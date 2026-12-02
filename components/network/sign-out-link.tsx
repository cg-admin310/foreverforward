"use client";

import { signOutAndForget } from "@/lib/network/sign-out";

export function SignOutLink({ to }: { to: string }) {
  return (
    <button
      type="button"
      onClick={async () => {
        await signOutAndForget();
        window.location.assign(to);
      }}
      className="text-sm font-medium text-[var(--ff-muted)] underline-offset-2 hover:underline"
    >
      Sign out
    </button>
  );
}
