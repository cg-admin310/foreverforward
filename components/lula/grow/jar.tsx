"use client";

// Lettuce in a jar, day by day. Slide it to see what a real one does on a windowsill.

import dynamic from "next/dynamic";
import { useId, useState } from "react";
import { StageBox, useCanDraw } from "@/components/lula/stage-box";

const JarStage = dynamic(() => import("./jar-stage"), { ssr: false });

const DAYS = [
  { from: 0, t: "Day 1", d: "The seed goes in a damp plug. Water touches the bottom of the cup." },
  { from: 5, t: "First week", d: "Two tiny leaves. Roots go looking for water." },
  { from: 12, t: "Week two", d: "Real leaves. The water drops, and that’s good: roots need air too." },
  { from: 21, t: "Week three", d: "It drinks more every day. Leave the air gap alone." },
  { from: 33, t: "Dinner", d: "Snip the outside leaves, rinse them and eat. The middle keeps growing." },
];

export function GrowJar({ className }: { className?: string }) {
  const [day, setDay] = useState(24);
  const can = useCanDraw();
  const id = useId();
  const now = DAYS.findLast((d) => day >= d.from)!;
  return (
    <div className={className}>
      <div className="sill relative h-[22rem] overflow-hidden rounded-t-2xl sm:h-[28rem]">
        {can === false ? (
          <p className="flex h-full items-center justify-center p-8 text-center text-xl font-bold text-[#0b1230]">This computer can&apos;t draw the jar in 3D. The steps work just the same.</p>
        ) : (
          <StageBox label={`Lettuce growing in a jar of water. ${now.t}: ${now.d}`} scene={JarStage} with={{ day }} />
        )}
      </div>
      <div className="rounded-b-2xl bg-[var(--gold)] p-5 text-[#0b1230] sm:p-6">
        <div className="flex items-baseline justify-between gap-4">
          <label htmlFor={id} className="text-2xl font-bold">
            {now.t}
          </label>
          <span className="font-bold tabular-nums">day {day + 1}</span>
        </div>
        <input id={id} type="range" min={0} max={39} value={day} onChange={(e) => setDay(Number(e.target.value))} aria-valuetext={`Day ${day + 1}. ${now.d}`} className="range" />
        <p className="min-h-14 text-lg font-medium leading-snug">{now.d}</p>
      </div>
    </div>
  );
}
