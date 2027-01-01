"use client";

// Every game runs in this: start, play (full screen if you like), finish.

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { UpNext } from "./paths";
import { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, Volume2, VolumeX, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { bucket } from "@/lib/lula/buckets";
import { game as findGame, type GameInfo } from "@/lib/lula/catalog";
import type { ArcadeGame } from "@/lib/lula/maker";
import { gamePicture } from "@/lib/lula/pictures";
import { GROWS } from "@/lib/lula/planet";
import { arcadeFinish, award, countPlay, pay, saveBest, useLula } from "@/lib/lula/progress";
import { sfx, useMuted } from "@/lib/lula/sound";
import { balance, MADE_PRICE } from "@/lib/lula/wallet";
import { DECK } from "@/lib/lula/little/deck/deck";
import { useDeck } from "./center/side";
import { GameArt } from "./game-art";
import { clock, timeOf, type Part } from "@/lib/lula/skyline";
import type { GameProps, Race } from "./games/types";

const wait = () => <p className="flex h-full min-h-60 items-center justify-center text-lg font-semibold text-[var(--soft)]">Loading…</p>;
const load = (f: () => Promise<{ default: React.ComponentType<GameProps> }>) => dynamic(f, { ssr: false, loading: wait });
const PLAY: Record<string, React.ComponentType<GameProps>> = {
  "grid-race": load(() => import("./games/grid-race")),
  "loop-lab": load(() => import("./games/loop-lab")),
  "signal-split": load(() => import("./games/signal-split")),
  "on-beat": load(() => import("./games/on-beat")),
  "launch-window": load(() => import("./games/launch-window")),
  "say-it-straight": load(() => import("./games/say-it-straight")),
  reset: load(() => import("./games/reset")),
  "hover-dash": load(() => import("./games/hover-dash")),
  "stack-up": load(() => import("./games/stack-up")),
  "skyline-run": load(() => import("./games/skyline-run")),
  "street-dash": load(() => import("./games/street-dash")),
  "sky-dash": load(() => import("./games/sky-dash")),
  "bank-shot": load(() => import("./games/bank-shot")),
  "food-web": load(() => import("./games/food-web")),
  "trim-it": load(() => import("./games/trim-it")),
  "meet-in-the-middle": load(() => import("./games/middle")),
  "eyes-on": load(() => import("./games/eyes-on")),
  "marble-deck": load(() => import("./games/marble-deck")),
  "comet-tail": load(() => import("./games/comet-tail")),
  "floor-drop": load(() => import("./games/floor-drop")),
};

/** These need the whole screen on a phone, so they take it when they start. */
const ROOMY = ["marble-deck", "comet-tail", "floor-drop"];

const MadeGame = dynamic(() => import("./games/made"), { ssr: false, loading: wait });

/** `made` is a game a player built, in place of one of ours. */
export function GameStage({ id, onExit, race, standings, made, first }: { /** Goes right into it. */ first?: Part; id: string; onExit?: () => void; race?: Race; standings?: React.ReactNode; made?: ArcadeGame }) {
  const info: GameInfo = made ? { id, name: made.title, bucket: "mind", line: made.how || "Reach the flag.", how: ["Run and jump to the flag.", "Watch out for anything that moves.", "Fall, and you go right back to the start."], skill: `Made by ${made.credit}`, minutes: "Play as long as you like", fun: true, price: MADE_PRICE } : findGame(id)!;
  const b = bucket(info.bucket);
  const Game = PLAY[id];
  const [run, setRun] = useState(race || first || (onExit && info.outside) ? 1 : 0);
  const [done, setDone] = useState<(Parameters<GameProps["onDone"]>[0] & { best: boolean }) | null>(null);
  const [big, setBig] = useState(false);
  const [muted, toggleMute] = useMuted();
  const save = useLula();
  const deck = useDeck();
  const { best } = save;
  const price = info.price ?? 0;
  const top = best[made ? `m:${made.id.slice(0, 36)}` : id] ?? 0;
  const short = balance(save) < price;
  const box = useRef<HTMLDivElement>(null);
  const full = big || !!onExit;

  useEffect(() => {
    const out = () => !document.fullscreenElement && setBig(false);
    document.addEventListener("fullscreenchange", out);
    return () => document.removeEventListener("fullscreenchange", out);
  }, []);
  useEffect(() => {
    if (!full) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => void (document.body.style.overflow = before);
  }, [full]);

  function grow() {
    if (big) {
      setBig(false);
      if (document.fullscreenElement) void document.exitFullscreen();
      return;
    }
    // iPhones don't allow real full screen, so filling the window is the floor.
    setBig(true);
    box.current?.requestFullscreen?.().catch(() => {});
  }
  function start() {
    // A kid-made game is paid for once it has loaded, in case it's gone.
    if (made ? short : !pay(price)) return;
    if (ROOMY.includes(id) && matchMedia("(pointer: coarse)").matches) setBig(true);
    setDone(null);
    setRun((r) => r + 1);
  }

  const icon = "flex h-11 w-11 items-center justify-center rounded-lg hover:bg-[var(--panel)]";
  return (
    <div ref={box} className={cn("lula flex flex-col bg-[var(--ink)]", full ? "fixed inset-0 z-50 h-dvh" : "h-[calc(100dvh-8rem)] md:h-[calc(100dvh-4rem)]")} style={{ minHeight: full ? 0 : "28rem" }}>
      <div className="flex h-14 shrink-0 items-center gap-1 px-3 sm:px-5" style={{ borderBottom: `4px solid ${b.color}` }}>
        <p className="lula-shout mr-auto truncate text-lg">{info.name}</p>
        {price > 0 && <p className="mr-2 text-sm font-bold tabular-nums text-[var(--gold)]">{balance(save).toLocaleString("en-US")} points</p>}
        <button type="button" className={icon} onClick={toggleMute} aria-label={muted ? "Turn sound on" : "Turn sound off"}>
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
        {!onExit && (
          <button type="button" className={icon} onClick={grow} aria-label={big ? "Leave full screen" : "Full screen"}>
            {big ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
          </button>
        )}
        {onExit ? (
          <button type="button" className={icon} onClick={onExit} aria-label="Back to the arcade">
            <X className="h-6 w-6" />
          </button>
        ) : (
          <Link href={deck ? `${DECK}/games` : "/lula/arcade"} className={icon} aria-label="All games">
            <X className="h-6 w-6" />
          </Link>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {done ? (
          <div className="mx-auto flex min-h-full max-w-2xl flex-col items-center justify-center px-5 py-10 text-center" aria-live="polite">
            <p className="lula-pop lula-shout text-6xl sm:text-8xl" style={{ color: b.color }}>
              {done.big ?? (info.fun ? done.score : `+${done.points}`)}
            </p>
            {!info.fun && (
              <p className="mt-2 text-xl font-bold">
                {b.name} points to spend. They grow {GROWS[info.bucket].many} on your planet, too.
              </p>
            )}
            <p className="mt-6 text-lg text-[var(--soft)]">
              {done.note}
              {done.best && <strong className="text-[var(--gold)]"> New personal best.</strong>}
            </p>
            {!!done.missed?.length && (
              <section className="mt-8 w-full text-left">
                <h2 className="text-xl font-bold">Go over the ones you missed</h2>
                <ul className="mt-3 grid gap-2">
                  {done.missed.slice(0, 5).map((m, i) => (
                    <li key={i} className="rounded-xl bg-[var(--panel)] px-4 py-3">
                      <p className="flex flex-wrap items-baseline justify-between gap-x-4 text-lg font-bold">
                        <span>{m.ask}</span>
                        <span className="text-[var(--gold)]">{m.answer}</span>
                      </p>
                      <p className="mt-1 text-[var(--soft)]">{m.how}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {standings}
            {!race && !made && !info.fun && <UpNext kind="game" id={id} />}
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              {!race && short && (
                <Link href={deck ? `${DECK}/games` : "/lula/center?go=valley"} className="lula-btn">
                  {deck ? "Earn more in a Sky Deck game" : "Earn more with a fix-it job"}
                </Link>
              )}
              {!race && !short && (
                <button type="button" className="lula-btn" onClick={start}>
                  Run it back{price > 0 && ` for ${price}`}
                </button>
              )}
              {onExit ? (
                <button type="button" className={cn("lula-btn", !race && "lula-btn-quiet")} onClick={onExit}>
                  {info.outside ? "Back to the plaza" : "Back to the arcade"}
                </button>
              ) : (
                <Link href={deck ? `${DECK}/city` : "/lula/arcade"} className="lula-btn lula-btn-quiet">
                  {deck ? "Go to LULA Center" : "Pick another game"}
                </Link>
              )}
            </div>
          </div>
        ) : run === 0 ? (
          <div className={cn("mx-auto grid min-h-full max-w-6xl items-center gap-x-12 gap-y-6 px-5 py-6 sm:py-10", !made && "lg:grid-cols-[1.1fr_1fr]")}>
            {!made && (
              <div className="lula-pop aspect-[20/11] w-full overflow-hidden rounded-3xl border-[10px] max-lg:max-w-[17rem] lg:order-2" style={{ background: b.color, borderColor: b.color }}>
                {/* The races have pictures, and no drawings. */}
                {info.outside ? <Image src={gamePicture(id)!} alt="" width={800} height={450} unoptimized className="h-full w-full object-cover" /> : <GameArt id={id} />}
              </div>
            )}
            <div className="flex flex-col">
            <h1 className="lula-shout text-5xl sm:text-7xl" style={{ color: b.color }}>
              {info.name}
            </h1>
            <p className="mt-5 text-2xl font-semibold leading-snug">{info.line}</p>
            <p className="mt-3 text-lg text-[var(--soft)]">
              {info.skill}. {info.minutes}.
              {top > 0 && <strong className="text-[var(--gold)]"> Your best: {info.timed ? clock(timeOf(top)) : top}.</strong>}
            </p>
            <ol className="mt-6 grid gap-2.5 text-lg">
              {info.how.map((h, i) => (
                <li key={h} className="flex gap-3">
                  <span aria-hidden className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-base font-extrabold text-[var(--ink)]" style={{ background: b.color }}>
                    {i + 1}
                  </span>
                  {h}
                </li>
              ))}
            </ol>
            {short ? (
              <div className="mt-8">
                <p className="text-lg font-semibold">This one takes {price} points, and you have {balance(save)}. Jobs, courses, projects and learning games add more.</p>
                <Link href="/lula/center?go=valley" className="lula-btn mt-4">
                  Take a job
                </Link>
              </div>
            ) : (
              <button type="button" className="lula-btn mt-9 self-start text-lg" onClick={start}>
                {price > 0 ? `Play for ${price} points` : "Start"}
              </button>
            )}
            </div>
          </div>
        ) : made ? (
          <MadeGame key={run} id={made.id} onReady={() => pay(price)} onDone={(r) => { arcadeFinish("Community game"); setDone({ ...r, points: 0, best: saveBest(`m:${made.id.slice(0, 36)}`, r.score) }); }} />
        ) : (
          <Game
            key={run}
            race={race}
            first={first}
            onDone={(r) => {
              const best = saveBest(id, r.score);
              countPlay(id);
              const points = info.fun ? 0 : Math.min(60, r.points);
              if (info.fun) arcadeFinish(info.name);
              else award(info.bucket, points, { title: info.name, skill: info.skill, ...r.check });
              sfx.win();
              setDone({ ...r, points, best });
            }}
          />
        )}
      </div>
    </div>
  );
}
