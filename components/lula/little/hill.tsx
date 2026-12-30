"use client";

// Paper Hill: six places to visit. Every game you finish plants a flower there.

import Image from "next/image";
import Link from "next/link";
import { LITTLE } from "@/lib/lula/little/games";
import type { PicId } from "@/lib/lula/little/pics";
import { useLula } from "@/lib/lula/progress";
import { Pic } from "./pics";
import { SayButton } from "./say-button";
import { Solo } from "./solo";

const SIGN: Record<string, PicId> = { "frog-hop": "frog", "cookie-words": "cookie", "pizza-party": "pizza", "bug-garden": "ladybug", "story-nook": "book", "feelings-tree": "tree" };
const photos: Record<string,string> = { "frog-hop": "paper-hill", "bug-garden": "bug-garden", "story-nook": "codex-reading" };
const BED = 6;

export function Hill() {
  const { plays } = useLula();
  const total = LITTLE.reduce((n, g) => n + (plays[g.id] ?? 0), 0);
  return (
    <section id="hill" className="relative isolate scroll-mt-28 overflow-hidden">
      <div aria-hidden className="tessel-pond absolute inset-0 -z-10" />
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
        <div className="flex flex-wrap items-end gap-x-3">
          <Solo className="h-24 w-24 shrink-0 sm:h-36 sm:w-36" hop />
          <div className="little-card mb-3 flex flex-1 items-center gap-4 p-4 sm:flex-none sm:p-6">
            <div>
              <h2 className="text-3xl font-bold leading-tight sm:text-5xl">Paper Hill</h2>
              <p className="mt-1 text-lg sm:text-xl">{total ? `You grew ${total} ${total === 1 ? "flower" : "flowers"}. Where to next?` : "Pick a place. Finish a game and a flower grows."}</p>
            </div>
            <SayButton text="This is Paper Hill. Pick a place to play. Every time you finish a game, a flower grows there." label="Hear about Paper Hill" />
          </div>
        </div>
        <ul className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3">
          {LITTLE.map((g, i) => {
            const n = plays[g.id] ?? 0;
            return (
              <li key={g.id}>
                <Link href={`/lula/little/${g.id}`} className="little-card group flex h-full flex-col items-center p-3 text-center sm:p-5" style={{ ["--tilt" as string]: `${i % 2 ? 1 : -1}deg` }}>
                  {photos[g.id] ? <Image src={`/images/lula/${photos[g.id]}-small.webp`} width={800} height={450} unoptimized className="h-28 w-full rounded-2xl object-cover sm:h-40" alt="" /> : <span className="flex w-full justify-center rounded-2xl py-4" style={{ background: g.color }}>
                    <Pic id={SIGN[g.id]} className="h-20 w-20 transition-transform group-hover:-translate-y-1 group-hover:scale-110 sm:h-32 sm:w-32" />
                  </span>}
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
    </section>
  );
}
