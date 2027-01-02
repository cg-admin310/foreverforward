"use client";

import { useState } from "react";
import { leaveLula } from "@/lib/lula/leave";

/** A sign out a kid can find: on their own page, in plain sight, in words they know. */
export function SignOutCard({ little = false }: { little?: boolean }) {
  const [busy, setBusy] = useState(false);
  return (
    <section className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-2xl bg-[var(--panel)] p-5 sm:p-7">
      <div>
        <h2 className="text-2xl font-extrabold">{little ? "All done?" : "Done for now?"}</h2>
        <p className="mt-1 text-lg text-[var(--soft)]">{little ? "Sign out so nobody else plays as you. Your planet and points stay safe." : "Sign out so nobody else can use your account on this device. Everything you earned is saved."}</p>
      </div>
      <button
        type="button"
        disabled={busy}
        className="lula-btn"
        onClick={() => {
          setBusy(true);
          void leaveLula("/lula");
        }}
      >
        {busy ? "Signing out" : "Sign out"}
      </button>
    </section>
  );
}
