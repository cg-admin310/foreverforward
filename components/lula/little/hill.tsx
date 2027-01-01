"use client";

// Paper Hill: places to visit. Every game you finish plants a flower there.

import Image from "next/image";
import Link from "next/link";
import { BESSIE } from "@/lib/lula/little/bessie";
import { CLUB } from "@/lib/lula/little/club";
import { FACTORY } from "@/lib/lula/little/factory";
import { COOL } from "@/lib/lula/little/full-sync";
import { LITTLE } from "@/lib/lula/little/games";
import { STORY_GAME } from "@/lib/lula/little/library";
import type { PicId } from "@/lib/lula/little/pics";
import { RESCUE } from "@/lib/lula/little/rescue";
import { STORE } from "@/lib/lula/little/store";
import { HOP } from "@/lib/lula/little/hop";
import { ZOOM } from "@/lib/lula/little/zoom";
import { WEATHER } from "@/lib/lula/little/weather";
import { useLula } from "@/lib/lula/progress";
import { LITTLE_WONDERS, wonderHref } from "@/lib/lula/wonder";
import { Pic } from "./pics";
import { SayButton } from "./say-button";
import { SCENES } from "./hill-scenes";
import { Solo } from "./solo";

const SIGN: Record<string, PicId> = { "frog-hop": "frog", "cookie-words": "cookie", "pizza-party": "pizza", "bug-garden": "ladybug", "feelings-tree": "tree", "shape-shop": "quilt", "put-it-there": "house", "bird-band": "bird", "monster-mail": "book", "story-train": "book", "clue-cave": "book" };
const photos: Record<string,string> = { "frog-hop": "paper-hill", "bug-garden": "bug-garden" };
const BIG = [
  { ...HOP, art: "/images/lula/hop/door.webp", line: "Run. Jump. Beat the Grump King.", go: "Start the run", again: "Keep running" },
  { ...ZOOM, art: "/images/lula/zoom/door.webp", line: "Pick a lane. Hit the boost. Win the cup.", go: "Start racing", again: "Race again" },
  { ...BESSIE, art: "/images/lula/bessie/door.webp", line: "Learn the words. Take the lesson. Fly the show.", go: "Learn to fly", again: "Fly again" },
  { ...FACTORY, art: "/images/lula/factory/door.webp", line: "Build it. Test it. Fix it. Keep it.", go: "Build a robot", again: "Build another robot" },
  { ...RESCUE, art: "/images/lula/rescue/door.webp", line: "Plan the way. Fly it. Bring everybody home.", go: "Start a rescue", again: "Find another robot" },
  { ...STORE, art: "/images/lula/store/door.webp", line: "Name it. Open it. Run it.", go: "Open my store", again: "Back to my store" },
  { ...CLUB, art: "/images/lula/club/door.webp", line: "Find the clues. Say how you know.", go: "Solve a case", again: "Solve another case" },
  { ...WEATHER, art: "/images/lula/weather/door.webp", line: "Set the day. Watch it. Change it.", go: "Make weather", again: "More weather" },
];
const BED = 6;
/** Stories live in the Library now. */
export const HILL = LITTLE.filter((g) => g.id !== STORY_GAME);

export function Hill() {
  const { plays } = useLula();
  const total = HILL.reduce((n, g) => n + (plays[g.id] ?? 0), 0);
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
        <div className="mt-8">
          <PlayCards />
        </div>
      </div>
    </section>
  );
}

/** Every game an elementary kid can play. */
export function PlayCards() {
  const { plays } = useLula();
  return (
    <>
      <ul className="mb-4 grid gap-4 sm:mb-6 sm:gap-6 md:grid-cols-2 xl:grid-cols-12">
        {BIG.map((g) => (
        <li key={g.id} className="xl:col-span-3">
          <Link href={g.href} className="fac-door little-card">
            <Image src={g.art} width={1200} height={750} unoptimized alt="" />
            <span>
              <strong>{g.name}</strong>
              <span>{g.line}</span>
              <span className="little-btn little-btn-gold">{plays[g.id] ? g.again : g.go}</span>
            </span>
          </Link>
        </li>
      ))}
      </ul>
        <ul className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3">
          {LITTLE_WONDERS.map((w) => (
            <li key={w.id} className="col-span-2 md:col-span-3">
              <Link href={wonderHref(w)} className="little-card flex items-center gap-4 p-4 sm:gap-7 sm:p-6">
                <Pic id={w.id === "turn" ? "bus" : "sprout"} className="h-20 w-20 shrink-0 sm:h-32 sm:w-32" />
                <span>
                  <span className="block text-2xl font-bold leading-tight sm:text-4xl">{w.q}</span>
                  <span className="mt-1 block text-lg sm:text-xl">Guess. Try it. Find out.</span>
                </span>
              </Link>
            </li>
          ))}
          {HILL.map((g, i) => {
            const n = plays[g.id] ?? 0;
            return (
              <li key={g.id}>
                <Link href={`/lula/little/${g.id}`} className="little-card group flex h-full flex-col items-center p-3 text-center sm:p-5" style={{ ["--tilt" as string]: `${i % 2 ? 1 : -1}deg` }}>
                  {photos[g.id] ? <Image src={`/images/lula/${photos[g.id]}-small.webp`} width={800} height={450} unoptimized className="h-28 w-full rounded-2xl object-cover sm:h-40" alt="" /> : SCENES[g.id] ? <span className="block w-full overflow-hidden rounded-2xl">{SCENES[g.id]}</span> : <span className="flex w-full justify-center rounded-2xl py-4" style={{ background: g.color }}>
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
          <li>
            <Link href={COOL.href} className="little-card flex h-full flex-col items-center p-3 text-center sm:p-5" style={{ ["--tilt" as string]: "1deg" }}>
              <Image src="/images/lula/keep-it-cool.webp" width={800} height={450} unoptimized className="h-28 w-full rounded-2xl object-cover sm:h-40" alt="" />
              <span className="mt-3 text-xl font-bold leading-tight sm:text-3xl">{COOL.name}</span>
              <span className="mt-2 flex min-h-9 items-center text-lg font-bold">A Full Sync game</span>
            </Link>
          </li>
        </ul>
    </>
  );
}
