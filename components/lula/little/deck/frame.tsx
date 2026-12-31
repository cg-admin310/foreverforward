"use client";

// What every Sky Deck game shares: the title, the level buttons and the note
// about who does this for a living.

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Star, Volume2 } from "lucide-react";
import { DECK, deckGame, LEVEL_POINTS, levelKey, type GameId } from "@/lib/lula/little/deck/deck";
import { say } from "@/lib/lula/little/say";
import { award, countPlay, doneOnce, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";

export function Listen({ text, label = "Read this to me", className }: { text: string; label?: string; className?: string }) {
  return (
    <button type="button" aria-label={label} onClick={() => say(text, true)} className={cn("deck-round", className)}>
      <Volume2 className="h-5 w-5" aria-hidden />
    </button>
  );
}

/** Starts on the first level they haven't finished. */
export function useLevel(game: GameId) {
  const { done } = useLula();
  const g = deckGame(game)!;
  const first = Array.from({ length: g.levels }, (_, i) => i).find((i) => !done.includes(levelKey(game, i))) ?? 0;
  const [picked, setPicked] = useState<number | null>(null);
  const [won, setWon] = useState(false);
  const [round, setRound] = useState(0);
  // Finishing a level mustn't slide the page to the next one before they're ready.
  const [held, setHeld] = useState<number | null>(null);
  const at = held ?? picked ?? first;
  return {
    g,
    at,
    won,
    /** Changes whenever the board should start fresh. */
    id: `${at}:${round}`,
    go: (i: number) => {
      setPicked(i);
      setHeld(null);
      setWon(false);
      setRound((r) => r + 1);
    },
    win: (hints = 0) => {
      if (won) return;
      setHeld(at);
      setWon(true);
      sfx.win();
      countPlay(game);
      award(g.bucket, doneOnce(levelKey(game, at)) ? LEVEL_POINTS : 0, { title: g.name, skill: g.skill, hints, level:"Level "+(at+1) });
    },
  };
}
export type Level = ReturnType<typeof useLevel>;

export function GameFrame({ l, names, children, extra }: { l: Level; names: string[]; children: React.ReactNode; extra?: React.ReactNode }) {
  const { done } = useLula();
  const { g, at } = l;
  return (
    <div className="deck" style={{ ["--c" as string]: g.color }}>
      <div className="mx-auto max-w-6xl px-4 pb-14 pt-5 sm:px-6 sm:pt-7">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href={`${DECK}/games`} className="deck-round" aria-label="All games">
            <ArrowLeft className="h-5 w-5" aria-hidden />
          </Link>
          <h1 className="text-3xl sm:text-5xl">{g.name}</h1>
          {extra}
        </div>
        <div className="mt-3 flex max-w-3xl items-center gap-3 text-lg text-[#cfd8f5]">
          <p>{g.how}</p>
          <Listen text={`${g.name}. ${g.how}`} />
        </div>
        <ol className="mt-5 flex flex-wrap gap-2" aria-label="Levels">
          {names.map((n, i) => {
            const did = done.includes(levelKey(g.id, i));
            return (
              <li key={n}>
                <button type="button" aria-current={i === at ? "step" : undefined} aria-label={`Level ${i + 1}: ${n}${did ? ", done" : ""}`} onClick={() => (sfx.tick(), l.go(i))} className={cn("deck-level", did && "is-done")}>
                  {did && i !== at ? <Check className="h-5 w-5" strokeWidth={3.5} aria-hidden /> : i + 1}
                </button>
              </li>
            );
          })}
        </ol>
        <h2 className="mt-6 text-2xl sm:text-3xl" aria-live="polite">
          <span className="text-[var(--c)]">Level {at + 1}</span> {names[at]}
        </h2>
        <div className="mt-4" key={l.id}>
          {children}
        </div>
        <p className="mt-12 max-w-3xl border-t-2 border-[#2b3b70] pt-5 text-lg">
          <strong className="text-[var(--c)]">Somebody&apos;s real job.</strong> {g.job}
        </p>
      </div>
    </div>
  );
}

/** Shown when a level is finished. */
export function Won({ l, title, children, again }: { l: Level; title: string; children?: React.ReactNode; again?: { label: string; go: () => void } }) {
  const last = l.at === l.g.levels - 1;
  return (
    <div className="lula-pop deck-won" role="status">
      <p className="flex items-center gap-2 font-[family-name:var(--font-pop)] text-2xl font-bold sm:text-3xl">
        <Star className="h-7 w-7 shrink-0 fill-[#ffb92e] stroke-[#101d38]" aria-hidden /> {title}
      </p>
      {children && <div className="mt-2 text-lg">{children}</div>}
      <div className="mt-4 flex flex-wrap gap-3">
        {last ? (
          <Link href={`${DECK}/games`} className="deck-btn deck-btn-navy">
            Pick another game
          </Link>
        ) : (
          <button type="button" className="deck-btn deck-btn-navy" onClick={() => l.go(l.at + 1)}>
            Next level <ArrowRight className="h-5 w-5" aria-hidden />
          </button>
        )}
        {again && (
          <button type="button" className="deck-btn deck-btn-line" onClick={again.go}>
            {again.label}
          </button>
        )}
      </div>
    </div>
  );
}
export function Oops({ children }: { children: React.ReactNode }) {
  return <p role="alert" className="lula-pop rounded-2xl bg-[#ffd9cb] px-5 py-4 text-lg font-semibold text-[#101d38]">{children}</p>;
}
