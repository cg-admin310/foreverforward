"use client";

// The start line on the plaza: pick which half comes first, then go alone or with friends.

import { useState } from "react";
import { cn } from "@/lib/utils";
import { useLula } from "@/lib/lula/progress";
import { clock, timeOf, type Part } from "@/lib/lula/skyline";

const WAYS: { id: Part; name: string; line: string }[] = [
  { id: "run", name: "Run, then fly", line: "Vault the rooftops, then leap." },
  { id: "fly", name: "Fly, then run", line: "Start in the air and land running." },
];

export function RacePanel({ friends, busy, onAlone, onTogether, onFriends }: { friends: number; busy: boolean; onAlone: (first: Part) => void; onTogether: (first: Part) => void; onFriends: () => void }) {
  const [way, setWay] = useState<Part>("run");
  const best = useLula().best["skyline-run"];
  return (
    <div className="space-y-5">
      <p className="text-xl font-bold leading-snug">A race over the city, about a minute long.</p>
      <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Which part comes first">
        {WAYS.map((w) => (
          <button key={w.id} type="button" aria-pressed={way === w.id} onClick={() => setWay(w.id)} className={cn("rounded-xl bg-[var(--panel)] p-4 text-left", way === w.id && "bg-white text-[var(--ink)]")}>
            <span className="block text-lg font-extrabold">{w.name}</span>
            <span className={cn("mt-1 block text-[15px] leading-snug", way !== w.id && "text-[var(--soft)]")}>{w.line}</span>
          </button>
        ))}
      </div>
      <div className="grid gap-2.5">
        {friends > 0 && (
          <button type="button" className="lula-btn w-full text-lg" disabled={busy} onClick={() => onTogether(way)}>
            Race {friends === 1 ? "your friend" : `your ${friends} friends`}
          </button>
        )}
        <button type="button" className={cn("lula-btn w-full text-lg", friends > 0 && "lula-btn-quiet")} onClick={() => onAlone(way)}>
          Chase the runaway drone
        </button>
      </div>
      {friends === 0 && (
        <p className="leading-relaxed text-[var(--soft)]">
          Want to race a friend? <button type="button" className="min-h-11 font-bold text-white underline underline-offset-4" onClick={onFriends}>Open a room</button> and come back to this spot.
        </p>
      )}
      {best > 0 && <p className="font-bold text-[var(--gold)]">Your best: {clock(timeOf(best))}</p>}
    </div>
  );
}
