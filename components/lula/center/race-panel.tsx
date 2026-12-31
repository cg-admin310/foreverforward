"use client";

// The start line on the plaza: go alone or with friends. Skyline Run asks which half comes first.

import { useState } from "react";
import { cn } from "@/lib/utils";
import { game } from "@/lib/lula/catalog";
import { useLula } from "@/lib/lula/progress";
import { clock, timeOf, type Part } from "@/lib/lula/skyline";

const WAYS: { id: Part; name: string; line: string }[] = [
  { id: "run", name: "Run, then fly", line: "Vault the rooftops, then leap." },
  { id: "fly", name: "Fly, then run", line: "Start in the air and land running." },
];

export function RacePanel({ id, friends, busy, onAlone, onTogether, onFriends }: { id: string; friends: number; busy: boolean; onAlone: (first: Part) => void; onTogether: (first: Part) => void; /** Left out while rooms are closed. */ onFriends?: () => void }) {
  const [way, setWay] = useState<Part>("run");
  const best = useLula().best[id];
  const skyline = id === "skyline-run";
  return (
    <div className="space-y-5">
      <p className="text-xl font-bold leading-snug">{skyline ? "A race over the city, about a minute long." : game(id)!.line}</p>
      {skyline && <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Which part comes first">
        {WAYS.map((w) => (
          <button key={w.id} type="button" aria-pressed={way === w.id} onClick={() => setWay(w.id)} className={cn("rounded-xl bg-[var(--panel)] p-4 text-left", way === w.id && "bg-white text-[var(--ink)]")}>
            <span className="block text-lg font-extrabold">{w.name}</span>
            <span className={cn("mt-1 block text-[15px] leading-snug", way !== w.id && "text-[var(--soft)]")}>{w.line}</span>
          </button>
        ))}
      </div>}
      <div className="grid gap-2.5">
        {friends > 0 && (
          <button type="button" className="lula-btn w-full text-lg" disabled={busy} onClick={() => onTogether(way)}>
            Race {friends === 1 ? "your friend" : `your ${friends} friends`}
          </button>
        )}
        <button type="button" className={cn("lula-btn w-full text-lg", friends > 0 && "lula-btn-quiet")} onClick={() => onAlone(way)}>
          {skyline ? "Chase the runaway drone" : best > 0 ? "Race your best run" : "Run it alone"}
        </button>
      </div>
      {friends === 0 && onFriends && (
        <p className="leading-relaxed text-[var(--soft)]">
          Want to race a friend? <button type="button" className="min-h-11 font-bold text-white underline underline-offset-4" onClick={onFriends}>Open a room</button> and come back to this spot.
        </p>
      )}
      {best > 0 && <p className="font-bold text-[var(--gold)]">Your best: {clock(timeOf(best))}</p>}
    </div>
  );
}
