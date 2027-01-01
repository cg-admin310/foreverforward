"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DECK, DECK_GAMES, deckGame, levelsDone } from "@/lib/lula/little/deck/deck";
import { useLula } from "@/lib/lula/progress";
import { cn } from "@/lib/utils";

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
