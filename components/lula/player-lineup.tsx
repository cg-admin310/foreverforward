"use client";

// Pick your player: everybody lined up in the studio, eight everyday looks and
// four suits. The one you pick follows you all over the teen side.

import Link from "next/link";
import { Check, Lock } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { playerName } from "@/lib/lula/catalog";
import { BASES, playerPicture, PLAYERS, suitAt, wears } from "@/lib/lula/players";
import { buySuit, pickHero, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { balance } from "@/lib/lula/wallet";
import { cn } from "@/lib/utils";

const two = (i: number) => String(i + 1).padStart(2, "0");

/** The kid's own player, standing there. */
export function HeroPicture({ className }: { className?: string }) {
  const { hero } = useLula();
  const p = PLAYERS[hero];
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={playerPicture(hero)} alt={`Your player. ${p.about}`} width={p.w} height={p.h} className={cn("object-contain", className)} />;
}

export function PlayerLineup({ home }: { /** On the front page, with a way in. */ home?: boolean }) {
  const save = useLula();
  const [suits, setSuits] = useState(false);
  /** A suit you're looking at but don't have yet. */
  const [eyeing, setEyeing] = useState<number | null>(null);
  const row = useRef<HTMLDivElement>(null);
  const at = eyeing ?? save.hero;
  const list = PLAYERS.map((p, i) => ({ ...p, i })).filter(({ i }) => i >= BASES.length === suits);
  const tall = Math.max(...list.map((p) => p.h));
  const suit = suitAt(at);
  const mine = wears(save.owned, at);
  const short = suit ? suit.price - balance(save) : 0;
  const show = suits === at >= BASES.length;
  useEffect(() => {
    const box = row.current!;
    const el = box.querySelector<HTMLElement>('[aria-pressed="true"]');
    // On a phone, start with your player in the middle. Only the row moves, never the page.
    if (el) box.scrollLeft = el.offsetLeft - box.offsetLeft - (box.clientWidth - el.clientWidth) / 2;
  }, [suits, save.hero]);
  const tab = (on: boolean) => cn("tag-line min-h-12 px-5 text-xl", on ? "bg-[#0b1230] text-white" : "bg-[#0b12300f] hover:bg-[#0b123021]");
  return (
    <div>
      <div className="mx-auto flex max-w-7xl flex-wrap gap-2 px-4 sm:px-6" role="group" aria-label="Show">
        <button type="button" aria-pressed={!suits} className={tab(!suits)} onClick={() => (setSuits(false), setEyeing(null))}>
          Everyday
        </button>
        <button type="button" aria-pressed={suits} className={tab(suits)} onClick={() => setSuits(true)}>
          Suits
        </button>
      </div>
      <div ref={row} role="group" aria-label={suits ? "Suits" : "Players"} className={cn("lineup mx-auto mt-6 max-w-7xl pt-8 lg:px-6", suits && "lg:max-w-5xl")}>
        {list.map((p) => {
          const locked = !wears(save.owned, p.i);
          const s = suitAt(p.i);
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={at === p.i}
              aria-label={`${s ? `${s.name} suit` : `Player ${p.i + 1}`}. ${p.about}${locked ? `. ${s!.price} points` : ""}`}
              onClick={() => {
                sfx.tick();
                if (locked) return setEyeing(p.i);
                setEyeing(null);
                pickHero(p.i);
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={playerPicture(p.i)} alt="" width={p.w} height={p.h} loading="lazy" style={{ height: `calc(var(--tall) * ${(p.h / tall).toFixed(3)})` }} />
              <span className="num tag-line mt-4 text-lg">
                <span className="flex items-center justify-center gap-1.5">
                  {locked && <Lock className="h-4 w-4" aria-hidden />}
                  {s ? s.name : two(p.i)}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="mx-auto mt-8 flex min-h-24 max-w-7xl flex-wrap items-center gap-x-8 gap-y-4 px-4 sm:px-6" aria-live="polite">
        <div className="mr-auto">
          <p className="text-2xl font-bold sm:text-3xl">{eyeing !== null && suit ? `The ${suit.name} suit` : playerName(save.name)}</p>
          <p className="mt-1 text-lg text-[var(--soft)]">{eyeing !== null && suit ? `${suit.line}. ${suit.about}.` : PLAYERS[save.hero].about + "."}</p>
        </div>
        {show && suit && !mine ? (
          short > 0 ? (
            <p className="text-lg font-bold">
              {suit.price} points. You need {short} more.{" "}
              <Link href="/lula/arcade" className="underline underline-offset-4">
                Go earn them
              </Link>
            </p>
          ) : (
            <button type="button" className="lula-btn !min-h-14 text-lg" onClick={() => buySuit(at - BASES.length) && (sfx.win(), setEyeing(null))}>
              Suit up for {suit.price}
            </button>
          )
        ) : home ? (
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
