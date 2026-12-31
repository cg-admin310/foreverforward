"use client";

// Skyline Run: vault the rooftops, then fly the city, or the other way around.
// Alone you chase a runaway delivery drone. With friends, everybody races.
// The rules are in lib/lula/skyline.ts, and the race itself is in skyline/track.tsx.

import { useMemo, useState } from "react";
import { useLula } from "@/lib/lula/progress";
import { makeCourse, seedFor, type Part } from "@/lib/lula/skyline";
import { City } from "./skyline/city";
import { Track } from "./skyline/track";
import type { GameProps } from "./types";

export default function SkylineRun({ onDone, race, first }: GameProps) {
  const save = useLula();
  const [seed, setSeed] = useState<number | null>(() => race?.seed ?? (first ? seedFor(first, Math.floor(Math.random() * 2 ** 31)) : null));
  // Before they pick, the city is already there to look at.
  const [idle] = useState(() => Math.floor(Math.random() * 2 ** 30) * 2);
  const course = useMemo(() => makeCourse(seed ?? idle), [seed, idle]);
  const pickOne = (f: Part) => setSeed(seedFor(f, Math.floor(Math.random() * 2 ** 31)));
  return (
    <div className="relative h-full min-h-[24rem] touch-none select-none overflow-hidden bg-[#8C7FB6]">
      <Track key={seed ?? "idle"} course={course} race={race} go={seed !== null} save={save} onDone={onDone} label="Skyline Run">
        {(me) => <City course={course} me={me} />}
      </Track>
      {seed === null && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-[#0A1533]/55 p-5 text-center">
          <p className="lula-shout text-4xl sm:text-6xl">Which first?</p>
          <div className="flex w-full max-w-xl flex-col gap-3 sm:flex-row">
            <button type="button" className="lula-btn flex-1 text-lg" onClick={() => pickOne("run")}>
              Run, then fly
            </button>
            <button type="button" className="lula-btn flex-1 text-lg" onClick={() => pickOne("fly")}>
              Fly, then run
            </button>
          </div>
          <p className="max-w-md rounded-xl bg-[var(--deep)] px-4 py-2 font-semibold">A delivery drone lost its route and took somebody&apos;s box. Catch it before the finish.</p>
        </div>
      )}
    </div>
  );
}
