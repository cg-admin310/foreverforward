"use client";

// The arcade's menu: games that teach, games just for fun, games kids made.

import { useEffect, useState } from "react";
import { Users } from "lucide-react";
import { arcadeGames } from "@/lib/actions/lula-games";
import { bucket } from "@/lib/lula/buckets";
import { GAMES, type GameInfo } from "@/lib/lula/catalog";
import { chargeText } from "@/lib/lula/charge";
import type { ArcadeGame } from "@/lib/lula/maker";
import { freshDay, useLula } from "@/lib/lula/progress";

export function ArcadeList({ friends, busy, onPlay, onTogether, wide }: { friends: number; busy: boolean; onPlay: (id: string, made?: ArcadeGame) => void; onTogether: (id: string) => void; wide?: boolean }) {
  const save = useLula();
  const [made, setMade] = useState<ArcadeGame[] | null>(null);
  useEffect(() => {
    freshDay();
    arcadeGames().then(setMade, () => setMade([]));
  }, []);
  const list = wide ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : "space-y-2.5";
  const head = wide ? "lula-shout text-3xl sm:text-4xl" : "text-lg font-extrabold";
  const row = (g: GameInfo) => {
    const shut = !!g.fun && save.charge <= 0;
    return (
      <li key={g.id} className="overflow-hidden rounded-xl text-[var(--ink)]" style={{ background: bucket(g.bucket).color }}>
        <button type="button" disabled={shut} onClick={() => onPlay(g.id)} className="w-full px-4 py-3 text-left hover:brightness-105 disabled:opacity-60">
          <span className="lula-shout block text-xl">{g.name}</span>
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
        <p className="mb-3 mt-1 leading-relaxed text-[var(--soft)]">
          {save.charge > 0 ? (
            <>
              You have <strong className="text-[var(--gold)]">{chargeText(save.charge)}</strong> of play time. Jobs, courses and learning games add more.
            </>
          ) : (
            "You're out of play time for now. Any learning game, course or Outpost job adds more, and you get some free every day."
          )}
        </p>
        <ul className={list}>{GAMES.filter((g) => g.fun).map(row)}</ul>
      </section>
      <section>
        <h2 className={`mb-3 ${head}`}>Made by players</h2>
        {made === null ? (
          <p className="text-[var(--soft)]">Loading…</p>
        ) : made.length ? (
          <ul className={list}>
            {made.map((g) => (
              <li key={g.id}>
                <button type="button" disabled={save.charge <= 0} onClick={() => onPlay("made", g)} className="w-full rounded-xl bg-white px-4 py-3 text-left text-[var(--ink)] hover:bg-[#E4EAFB] disabled:opacity-60">
                  <span className="lula-shout block text-xl">{g.title}</span>
                  <span className="mt-1 block font-semibold">by {g.credit}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[var(--soft)]">
            None yet. <a href="/lula/make" className="font-bold text-white underline underline-offset-4">Make the first one</a>.
          </p>
        )}
      </section>
      <section>
        <h2 className={`mb-3 ${head}`}>Play and learn</h2>
        <p className="mb-3 text-[var(--soft)]">Always open. These add play time.</p>
        <ul className={list}>{GAMES.filter((g) => !g.fun).map(row)}</ul>
      </section>
    </div>
  );
}
