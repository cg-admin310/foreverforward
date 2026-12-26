"use client";

// Paper Hill: six places to visit. Every game you finish plants a flower there.

import Link from "next/link";
import { LITTLE } from "@/lib/lula/little/games";
import type { PicId } from "@/lib/lula/little/pics";
import { useLula } from "@/lib/lula/progress";
import { Pic, Pip } from "./pics";
import { SayButton } from "./say-button";

const SIGN: Record<string, PicId> = { "frog-hop": "frog", "cookie-words": "cookie", "pizza-party": "pizza", "bug-garden": "ladybug", "story-nook": "book", "feelings-tree": "tree" };
const HELLO = "Hi! I'm Pip. Welcome to Paper Hill. Pick a place to play. Every time you finish a game, a flower grows there.";
const BED = 6;

export function Hill() {
  const { plays } = useLula();
  const total = LITTLE.reduce((n, g) => n + (plays[g.id] ?? 0), 0);
  return (
    <div className="relative isolate overflow-hidden">
      <svg viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden className="absolute inset-0 -z-10 h-full w-full">
        <rect width="1440" height="900" fill="#BFE6EE" />
        <path className="paper" d="M0 250C240 150 420 210 640 180s520-90 800 40v680H0z" fill="#A5CF78" />
        <path className="paper" d="M0 470c260-90 480 20 760-20s460-60 680 20v430H0z" fill="#83B85C" />
        <path className="paper" d="M0 700c300-70 520 30 820-10s420-30 620 20v190H0z" fill="#639C4B" />
      </svg>
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
        <div className="flex items-end gap-4">
          <Pip className="h-24 w-24 shrink-0 sm:h-36 sm:w-36" hop />
          <div className="little-card mb-3 flex items-center gap-4 p-4 sm:p-6">
            <div>
              <h1 className="text-3xl font-bold leading-tight sm:text-5xl">Welcome to Paper Hill!</h1>
              <p className="mt-1 text-lg sm:text-xl">{total ? `You grew ${total} ${total === 1 ? "flower" : "flowers"}. Where to next?` : "Pick a place. Finish a game and a flower grows."}</p>
            </div>
            <SayButton text={HELLO} label="Hear Pip say hello" />
          </div>
        </div>
        <ul className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3">
          {LITTLE.map((g, i) => {
            const n = plays[g.id] ?? 0;
            return (
              <li key={g.id}>
                <Link href={`/lula/little/${g.id}`} className="little-card group flex h-full flex-col items-center p-3 text-center sm:p-5" style={{ ["--tilt" as string]: `${i % 2 ? 1 : -1}deg` }}>
                  <span className="flex w-full justify-center rounded-2xl py-4" style={{ background: g.color }}>
                    <Pic id={SIGN[g.id]} className="h-20 w-20 transition-transform group-hover:-translate-y-1 group-hover:scale-110 sm:h-32 sm:w-32" />
                  </span>
                  <span className="mt-3 text-xl font-bold leading-tight sm:text-3xl">{g.name}</span>
                  <span className="mt-2 flex h-9 items-end justify-center" role="img" aria-label={`${n} ${n === 1 ? "flower" : "flowers"} here`}>
                    {Array.from({ length: BED }, (_, k) => (k < n ? <Pic key={k} id="flower" className="h-9 w-6" /> : <span key={k} className="mx-1 mb-1 h-2 w-3 rounded-full bg-[#D9B382]" />))}
                    {n > BED && <strong className="ml-1 text-lg">+{n - BED}</strong>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
