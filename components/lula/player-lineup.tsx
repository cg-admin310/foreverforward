"use client";

// Pick your player: everybody lined up in the studio, twelve teens in
// regular clothes. The one you pick follows you all over the teen side.

import Link from "next/link";
import { Check } from "lucide-react";
import { useEffect, useRef } from "react";
import { playerName } from "@/lib/lula/catalog";
import { PICKS, playerPicture, PLAYERS } from "@/lib/lula/players";
import { pickHero, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";

const two = (i: number) => String(i + 1).padStart(2, "0");

/** The kid's own player, standing there. */
export function HeroPicture({ className }: { className?: string }) {
  const { hero } = useLula();
  const p = PLAYERS[hero];
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={playerPicture(hero)} alt={`Your player. ${p.about}`} width={p.w} height={p.h} className={cn("object-contain", className)} />;
}

const TALLEST = Math.max(...PICKS.map((p) => p.h));

export function PlayerLineup({ home }: { /** On the front page, with a way in. */ home?: boolean }) {
  const save = useLula();
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = row.current!;
    const el = box.querySelector<HTMLElement>('[aria-pressed="true"]');
    // On a phone, start with your player in the middle. Only the row moves, never the page.
    if (el) box.scrollLeft = el.offsetLeft - box.offsetLeft - (box.clientWidth - el.clientWidth) / 2;
  }, [save.hero]);
  return (
    <div>
      <div ref={row} role="group" aria-label="Players" className="lineup mx-auto mt-6 max-w-7xl pt-8 lg:px-6">
        {PICKS.map((p, n) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={save.hero === p.i}
            aria-label={`Player ${n + 1}. ${p.about}`}
            onClick={() => {
              sfx.tick();
              pickHero(p.i);
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={playerPicture(p.i)} alt="" width={p.w} height={p.h} loading="lazy" style={{ height: `calc(var(--tall) * ${(p.h / TALLEST).toFixed(3)})` }} />
            <span className="num tag-line mt-4 text-lg">
              <span>{two(n)}</span>
            </span>
          </button>
        ))}
      </div>
      <div className="mx-auto mt-8 flex min-h-24 max-w-7xl flex-wrap items-center gap-x-8 gap-y-4 px-4 sm:px-6" aria-live="polite">
        <div className="mr-auto">
          <p className="text-2xl font-bold sm:text-3xl">{playerName(save.name)}</p>
          <p className="mt-1 text-lg text-[var(--soft)]">{PLAYERS[save.hero].about}.</p>
        </div>
        {home ? (
          <Link href="/lula/base" className="lula-btn !min-h-14 text-lg">
            Go to my base
          </Link>
        ) : (
          <p className="flex items-center gap-2 text-lg font-bold">
            <Check className="h-6 w-6" aria-hidden /> This is you
          </p>
        )}
      </div>
    </div>
  );
}
