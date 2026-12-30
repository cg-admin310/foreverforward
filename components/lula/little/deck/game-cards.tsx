"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DECK, DECK_GAMES, deckGame, levelsDone } from "@/lib/lula/little/deck/deck";
import { useLula } from "@/lib/lula/progress";
import { cn } from "@/lib/utils";
import { GameCover } from "./covers";

export function GameCards() {
  const { done } = useLula();
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
      {DECK_GAMES.map((g, i) => {
        const n = levelsDone(done, g);
        return (
          <li key={g.id} className={cn(i < 2 ? "lg:col-span-3" : "lg:col-span-2", i === 0 && "sm:max-lg:col-span-2")}>
            <Link href={`${DECK}/games/${g.id}`} className="deck-tile flex h-full flex-col" style={{ ["--c" as string]: g.color }}>
              <GameCover id={g.id} color={g.color} className={cn("w-full", i < 2 ? "aspect-[2/1]" : "aspect-[16/9]")} />
              <span className="flex flex-1 flex-col p-5">
                <span className="font-[family-name:var(--font-pop)] text-3xl font-bold leading-tight">{g.name}</span>
                <span className="mb-4 mt-1.5 text-lg leading-snug text-[#cfd8f5]">{g.line}</span>
                <span className="mt-auto flex items-center gap-3" role="img" aria-label={`${n} of ${g.levels} levels done`}>
                  <span className="h-3 flex-1 overflow-hidden rounded-full bg-[#0a1230]"><span className="block h-full rounded-full bg-[var(--c)]" style={{ width: `${(100 * n) / g.levels}%` }} /></span>
                  <span className="text-base font-bold tabular-nums">{n} of {g.levels}</span>
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** The next thing to do, right where they left off. */
export function KeepGoing({ line }: { line?: boolean }) {
  const { done, plays } = useLula();
  const game = DECK_GAMES.find((g) => plays[g.id] && levelsDone(done, g) < g.levels);
  const g = game ?? deckGame("bot-route")!;
  const n = levelsDone(done, g);
  return (
    <Link href={`${DECK}/games/${g.id}`} className={cn("deck-btn", line && "deck-btn-line bg-[#0e1838]/70")}>
      {n ? `${g.name}, level ${Math.min(g.levels, n + 1)}` : `Play ${g.name}`} <ArrowRight className="h-5 w-5" aria-hidden />
    </Link>
  );
}
