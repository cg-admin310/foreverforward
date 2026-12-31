"use client";

// The top of a parent's page: their kids' planets. With more than one, tapping
// a planet opens that kid.

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import type { FamilyKid } from "@/lib/actions/lula-family";
import { StageBox } from "@/components/lula/stage-box";
import { cn } from "@/lib/utils";

const SkyStage = dynamic(() => import("./sky-stage"), { ssr: false });

const WIDE = "(min-width: 640px)";
const watch = (f: () => void) => {
  const m = matchMedia(WIDE);
  m.addEventListener("change", f);
  return () => m.removeEventListener("change", f);
};
const DOING = { new: "Brand new", well: "Growing well", thirsty: "Getting thirsty", wilting: "Wilting" };

export function FamilySky({ kids, picked, onPick }: { kids: FamilyKid[]; picked: number; onPick: (i: number) => void }) {
  const wide = useSyncExternalStore(watch, () => matchMedia(WIDE).matches, () => true);
  const cols = Math.min(kids.length, wide ? (kids.length > 4 ? 3 : 4) : 2);
  const rows = Math.ceil(kids.length / cols);
  const tall = kids.length === 1 ? (wide ? 400 : 310) : wide ? (rows > 1 ? 260 : 340) : 240;
  return (
    <div className="lula-space relative overflow-hidden rounded-2xl" style={{ height: rows * tall }}>
      <StageBox label={kids.map((k) => `${k.name}'s planet. ${DOING[k.record.planet]}.`).join(" ")} scene={SkyStage} with={{ planets: kids.map((k) => k.planet), picked, cols }} />
      {kids.length > 1 ? (
        <div role="group" aria-label="Pick a kid" className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}>
          {kids.map((k, i) => (
            <button key={k.id} type="button" aria-pressed={i === picked} onClick={() => onPick(i)} className="group flex min-w-0 flex-col items-center justify-end p-2 sm:p-4">
              <span className={cn("max-w-full rounded-xl px-4 py-1.5 text-center leading-tight sm:px-6", i === picked ? "bg-[var(--gold)] text-[var(--ink)]" : "bg-[var(--panel)] group-hover:bg-[var(--line)]")}>
                <span className="block truncate text-lg font-extrabold sm:text-xl">{k.name}</span>
                <span className="block text-sm font-semibold">{DOING[k.record.planet]}</span>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <p className="pointer-events-none absolute inset-x-0 bottom-4 text-center">
          <span className="inline-block rounded-xl bg-[var(--panel)] px-6 py-1.5 text-lg font-extrabold">{kids[0].name}&apos;s planet</span>
        </p>
      )}
    </div>
  );
}
