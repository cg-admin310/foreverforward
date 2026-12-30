"use client";

// The arcade's menu: games that teach, games just for fun, games kids made.

import { useEffect, useState } from "react";
import { Users } from "lucide-react";
import { arcadeGames } from "@/lib/actions/lula-games";
import { bucket } from "@/lib/lula/buckets";
import { GameFace } from "./game-card";
import { GAMES, type GameInfo } from "@/lib/lula/catalog";
import type { ArcadeGame } from "@/lib/lula/maker";
import { useLula } from "@/lib/lula/progress";
import { balance, MADE_PRICE } from "@/lib/lula/wallet";

export function ArcadeList({ friends, busy, onPlay, onTogether, wide }: { friends: number; busy: boolean; onPlay: (id: string, made?: ArcadeGame) => void; onTogether: (id: string) => void; wide?: boolean }) {
  const have = balance(useLula());
  const [made, setMade] = useState<ArcadeGame[] | null>(null);
  useEffect(() => {
    arcadeGames().then(setMade, () => setMade([]));
  }, []);
  const list = wide ? "grid gap-5 sm:grid-cols-2 lg:grid-cols-3" : "space-y-2.5";
  const head = wide ? "lula-shout text-4xl sm:text-5xl" : "text-lg font-extrabold";
  const row = (g: GameInfo) => {
    const shut = have < (g.price ?? 0);
    if (wide)
      return (
        <li key={g.id}>
          <button type="button" disabled={shut} onClick={() => onPlay(g.id)} className="lula-cut group flex h-full w-full flex-col bg-[var(--panel)] text-left disabled:opacity-60">
            <GameFace game={g} />
          </button>
        </li>
      );
    return (
      <li key={g.id} className="overflow-hidden rounded-xl text-[var(--ink)]" style={{ background: bucket(g.bucket).color }}>
        <button type="button" disabled={shut} onClick={() => onPlay(g.id)} className="w-full px-4 py-3 text-left hover:brightness-105 disabled:opacity-60">
          <span className="flex items-baseline justify-between gap-3">
            <span className="lula-shout text-xl">{g.name}</span>
            {g.price && <span className="shrink-0 font-extrabold tabular-nums">{g.price} points</span>}
          </span>
          <span className="mt-1 block font-medium leading-snug">{g.line}</span>
        </button>
        {g.together && friends > 0 && (
          <button type="button" disabled={busy || shut} onClick={() => onTogether(g.id)} className="flex min-h-12 w-full items-center gap-2 bg-[var(--ink)] px-4 font-bold text-white hover:bg-[var(--panel)]">
            <Users className="h-5 w-5" aria-hidden /> Play with friends
          </button>
        )}
      </li>
    );
  };
  return (
    <div className={wide ? "space-y-14" : "space-y-7"}>
      <section>
        <h2 className={head}>Just for fun</h2>
        <p className="mb-5 mt-1 leading-relaxed text-[var(--soft)]">
          You have <strong className="text-[var(--gold)]">{have.toLocaleString("en-US")} points</strong>. Jobs, courses, projects and learning games add more.
        </p>
        <ul className={list}>{GAMES.filter((g) => g.fun).map(row)}</ul>
      </section>
      <section>
        <h2 className={`mb-3 ${head}`}>Play and learn</h2>
        <p className="mb-5 text-[var(--soft)]">Always free, and these pay you points.</p>
        <ul className={list}>{GAMES.filter((g) => !g.fun).map(row)}</ul>
      </section>
      <section>
        <h2 className={`mb-3 ${head}`}>Made by players</h2>
        {made === null ? (
          <p className="text-[var(--soft)]">Loading…</p>
        ) : made.length ? (
          <ul className={list}>
            {made.map((g) => (
              <li key={g.id}>
                <button type="button" disabled={have < MADE_PRICE} onClick={() => onPlay("made", g)} className="w-full rounded-xl bg-white px-4 py-3 text-left text-[var(--ink)] hover:bg-[#E4EAFB] disabled:opacity-60">
                  <span className="lula-shout block text-xl">{g.title}</span>
                  <span className="mt-1 block font-semibold">by {g.credit}, {MADE_PRICE} points</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[var(--soft)]">
            None yet. <a href="/lula/arcade?tab=lab" className="font-bold text-white underline underline-offset-4">Make the first one</a>.
          </p>
        )}
      </section>
    </div>
  );
}
