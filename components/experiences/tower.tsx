"use client";

// Four small puzzles, one on each floor of the tower. Get one right and that
// floor lights up. It shows a teacher what "use the lesson to get out" means.

import { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const FLOORS = [
  { id: "reading", name: "Reading", ask: "The note on the door says: “Maya looked at the gray sky and tucked an umbrella under her arm.” What does Maya think will happen?", picks: ["It will rain", "It will get dark", "She will be late"], right: 0, why: "Gray sky and an umbrella. You put two clues together." },
  { id: "math", name: "Math", ask: "The keypad needs a number: 6 × 7 + 8.", picks: ["90", "50", "56"], right: 1, why: "Multiply first: 42. Then add 8." },
  { id: "science", name: "Science", ask: "The gate has no power. Which one will carry electricity across the gap?", picks: ["A rubber band", "A wooden ruler", "A copper wire"], right: 2, why: "Copper lets electricity through. Rubber and dry wood block it." },
  { id: "history", name: "History", ask: "Three keys, three moments. Turn the one that happened first.", picks: ["The first airplane flight", "The first moon landing", "The first website"], right: 0, why: "1903, then 1969, then 1991." },
] as const;

export function Tower({ askHref }: { askHref: string }) {
  const [at, setAt] = useState(0);
  const [lit, setLit] = useState<string[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const floor = FLOORS[at];
  const solved = lit.includes(floor.id);
  const out = lit.length === FLOORS.length;
  const go = (i: number) => {
    setAt(i);
    setPicked(null);
  };
  const next = FLOORS.findIndex((f) => !lit.includes(f.id));

  return (
    <div className="grid gap-8 md:grid-cols-[15rem_1fr] md:items-stretch">
      <div className="flex flex-col">
        <div aria-hidden className={cn("mx-auto h-0 w-0 border-x-[5rem] border-b-[3.5rem] border-x-transparent", out ? "border-b-[#F2A93B]" : "border-b-[#33447A]")} />
        <div className="flex flex-col-reverse overflow-hidden rounded-b-2xl border-4 border-[#33447A] bg-[#0A1533]" role="group" aria-label="Floors of the tower">
          {FLOORS.map((f, i) => {
            const on = lit.includes(f.id);
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={i === at}
                onClick={() => go(i)}
                className={cn(
                  "flex min-h-16 items-center justify-between border-t-4 border-[#33447A] px-4 text-left font-bold last:border-t-0",
                  on ? "bg-[#F2A93B] text-[#0F1E45]" : i === at ? "bg-[#1B2D5C] text-[#F5F7FC]" : "text-[#B8C2DC] hover:bg-[#142350]"
                )}
              >
                {f.name}
                <span className="text-sm font-semibold">{on ? "Open" : i === at ? "You're here" : "Locked"}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex min-h-[22rem] flex-col rounded-2xl bg-[#1B2D5C] p-6 sm:p-8">
        {out ? (
          <div role="status" className="my-auto">
            <p className="text-3xl font-extrabold tracking-tight text-[#FFC85C]">You&apos;re out!</p>
            <p className="mt-3 max-w-md text-lg leading-relaxed text-[#D6DCEC]">
              That was four quick questions. Now picture a whole room, your lesson, and four students working it out together.
            </p>
            <Link href={askHref} className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-[#F2A93B] px-6 font-semibold text-[#0F1E45] hover:bg-[#FFC85C]">
              Bring it to my students
            </Link>
          </div>
        ) : (
          <>
            <p className="text-lg font-semibold leading-relaxed text-[#F5F7FC] sm:text-xl">{floor.ask}</p>
            <ul className="mt-5 grid gap-2">
              {floor.picks.map((p, i) => {
                const right = solved && i === floor.right;
                return (
                  <li key={p}>
                    <button
                      type="button"
                      disabled={solved}
                      onClick={() => {
                        setPicked(i);
                        if (i === floor.right) setLit((l) => [...l, floor.id]);
                      }}
                      className={cn(
                        "min-h-12 w-full rounded-xl border px-4 py-2.5 text-left font-semibold",
                        right ? "border-[#F2A93B] bg-[#F2A93B] text-[#0F1E45]" : "border-[#5B6FA8] text-[#F5F7FC] enabled:hover:border-[#F2A93B] disabled:opacity-50"
                      )}
                    >
                      {p}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div role="status" className="mt-5 min-h-14 text-[#D6DCEC]">
              {solved ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p>{floor.why}</p>
                  {next >= 0 && (
                    <button type="button" onClick={() => go(next)} className="min-h-11 rounded-lg bg-[#F5F7FC] px-4 font-semibold text-[#0F1E45] hover:bg-white">
                      Next floor
                    </button>
                  )}
                </div>
              ) : picked !== null ? (
                <p>Still locked. Try another one.</p>
              ) : null}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
