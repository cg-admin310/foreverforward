"use client";

// Four small puzzles, bottom floor to top. Get one right and that floor lights
// up. It shows a teacher what "use the lesson to get out" means. The pictures
// are from the real game; the puzzles are samples written for this page.

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

const PIC = "/images/experiences/tower";
const FLOORS = [
  { id: "math", name: "Math", img: `${PIC}/door-lock.webp`, ask: "The first lock was easy. The next one asks: 6 × 7 + 8.", picks: ["90", "50", "56"], right: 1, why: "Multiply first: 42. Then add 8." },
  { id: "science", name: "Science", img: `${PIC}/power-box.webp`, ask: "The power box has a gap in it. Which one will carry electricity across?", picks: ["A rubber band", "A wooden ruler", "A copper wire"], right: 2, why: "Copper lets electricity through. Rubber and dry wood block it." },
  { id: "reading", name: "Reading", img: `${PIC}/flood.webp`, ask: "A note says: “The lamps went red. Sam stopped splashing and held very still.” What does Sam think?", picks: ["Something might hear", "The water is too cold", "It's time to swim"], right: 0, why: "Red lamps, and Sam goes quiet. You put two clues together." },
  { id: "history", name: "History", img: `${PIC}/records.webp`, ask: "Three records, three moments. Play the one that happened first.", picks: ["The first airplane flight", "The first moon landing", "The first website"], right: 0, why: "1903, then 1969, then 1991." },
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
    <div className="grid gap-8 md:grid-cols-[17rem_1fr] md:items-stretch">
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
                  "relative isolate flex min-h-20 items-end justify-between overflow-hidden border-t-4 border-[#33447A] px-4 py-3 text-left font-bold text-white last:border-t-0 md:min-h-24",
                  i === at && "outline outline-4 -outline-offset-4 outline-[#FFC85C]"
                )}
              >
                <Image src={f.img} alt="" fill sizes="17rem" className={cn("-z-10 object-cover", !on && i !== at && "opacity-40")} />
                <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0A1533] via-[#0A1533]/50 to-transparent" />
                {f.name}
                <span className={cn("rounded-md px-2 py-0.5 text-sm font-semibold", on ? "bg-[#F2A93B] text-[#0F1E45]" : "bg-[#0A1533]/80 text-[#F5F7FC]")}>{on ? "Open" : i === at ? "You're here" : "Locked"}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex min-h-[22rem] flex-col overflow-hidden rounded-2xl bg-[#1B2D5C]">
        <div className="relative aspect-[21/9] w-full">
          <Image key={out ? "out" : floor.img} src={out ? `${PIC}/penthouse.webp` : floor.img} alt="" fill sizes="(min-width: 1024px) 48rem, 100vw" className="object-cover" />
        </div>
        <div className="flex flex-1 flex-col p-6 sm:p-8">
        {out ? (
          <div role="status" className="my-auto">
            <p className="text-3xl font-extrabold tracking-tight text-[#FFC85C]">You&apos;re out!</p>
            <p className="mt-3 max-w-md text-lg leading-relaxed text-[#D6DCEC]">
              That was four quick questions. Now picture a whole room, your lesson, and students working it out together.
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
    </div>
  );
}
