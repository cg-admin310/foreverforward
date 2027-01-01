"use client";

// The seven games on one big screen. Tap a window under it to change what's on.

import Link from "next/link";
import { useState } from "react";
import { Play } from "lucide-react";
import { DECK, DECK_GAMES, levelsDone } from "@/lib/lula/little/deck/deck";
import { useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";
import { GameCover } from "./covers";

export function GameReel() {
  const { done, plays } = useLula();
  const [picked, setPicked] = useState<number | null>(null);
  // Opens on the one they're in the middle of.
  const going = DECK_GAMES.findIndex((g) => plays[g.id] && levelsDone(done, g) < g.levels);
  const at = picked ?? Math.max(0, going);
  const g = DECK_GAMES[at];
  const n = levelsDone(done, g);
  return (
    <div className="reel" style={{ ["--c" as string]: g.color }}>
      <div className="reel-screen">
        <Link href={`${DECK}/games/${g.id}`} tabIndex={-1} aria-hidden className="reel-art" key={g.id}>
          <GameCover id={g.id} className="h-full w-full" />
        </Link>
        <div className="reel-words" aria-live="polite">
          <h3 className="text-4xl sm:text-5xl">{g.name}</h3>
          <p className="mt-2 text-xl leading-snug">{g.line}</p>
          <p className="mt-4 flex flex-wrap gap-1.5" role="img" aria-label={`${n} of ${g.levels} levels done`}>
            {Array.from({ length: g.levels }, (_, i) => <i key={i} className={cn("reel-dot", i < n && "is-done")} />)}
          </p>
          <Link href={`${DECK}/games/${g.id}`} className="deck-btn mt-5 !min-h-16 !px-8 !text-2xl">
            <Play className="h-6 w-6 fill-current" aria-hidden /> {n ? "Keep going" : "Play"}<span className="sr-only"> {g.name}</span>
          </Link>
        </div>
      </div>
      <ul className="reel-row">
        {DECK_GAMES.map((x, i) => (
          <li key={x.id}>
            <button type="button" aria-pressed={i === at} onClick={() => (sfx.tick(), setPicked(i))} className="reel-pick" style={{ ["--c" as string]: x.color, ["--t" as string]: `${-i * 1.3}s` }}>
              <span className="reel-hole"><GameCover id={x.id} className="h-full w-full" /></span>
              <span>{x.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
