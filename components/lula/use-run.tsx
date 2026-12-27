"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type Run = (go: () => Promise<{ success: true } | { success: false; error: string }>, done?: string) => Promise<boolean>;

/** Runs one change at a time, and says how it went right where it happened. */
export function useRun() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ good: boolean; text: string } | null>(null);
  const run: Run = async (go, done) => {
    setBusy(true);
    setSaid(null);
    const r = await go().catch(() => ({ success: false as const, error: "That didn't go through. Check your connection." }));
    setBusy(false);
    if (!r.success) setSaid({ good: false, text: r.error });
    else {
      if (done) setSaid({ good: true, text: done });
      router.refresh();
    }
    return r.success;
  };
  const note = said && (
    <p role={said.good ? "status" : "alert"} className={said.good ? "mt-4 font-semibold text-[#45F0A0]" : "mt-4 font-semibold text-[#FFB3A1]"}>
      {said.text}
    </p>
  );
  return { busy, run, note };
}
