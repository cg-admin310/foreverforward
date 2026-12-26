"use client";

// Every game runs in this: start, play (full screen if you like), finish.

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, Volume2, VolumeX, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { bucket } from "@/lib/lula/buckets";
import { game as findGame, type GameInfo } from "@/lib/lula/catalog";
import { chargeText, PER_POINT } from "@/lib/lula/charge";
import type { ArcadeGame } from "@/lib/lula/maker";
import { award, freshDay, countPlay, saveBest, spendCharge, useLula } from "@/lib/lula/progress";
import { sfx, useMuted } from "@/lib/lula/sound";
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
};

const MadeGame = dynamic(() => import("./games/made"), { ssr: false, loading: wait });

/** `made` is a game a player built, in place of one of ours. */
export function GameStage({ id, onExit, race, standings, made }: { id: string; onExit?: () => void; race?: Race; standings?: React.ReactNode; made?: ArcadeGame }) {
  const info: GameInfo = made ? { id, name: made.title, bucket: "mind", line: made.how || "Reach the flag.", skill: `Made by ${made.credit}`, minutes: "Play as long as you like", fun: true } : findGame(id)!;
  const b = bucket(info.bucket);
  const Game = PLAY[id];
  const [run, setRun] = useState(race ? 1 : 0);
  const [done, setDone] = useState<(Parameters<GameProps["onDone"]>[0] & { best: boolean }) | null>(null);
  const [big, setBig] = useState(false);
  const [muted, toggleMute] = useMuted();
  const { charge } = useLula();
  const playing = run > 0 && !done;
  // Fun games run on charge. Running out never cuts a game off; it stops the next one.
  useEffect(() => {
    if (!info.fun) return;
    freshDay();
    if (!playing) return;
    const id = setInterval(() => !document.hidden && spendCharge(1), 1000);
    return () => clearInterval(id);
  }, [info.fun, playing]);
  const out = !!info.fun && charge <= 0;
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
    setDone(null);
    setRun((r) => r + 1);
  }

  const icon = "flex h-11 w-11 items-center justify-center rounded-lg hover:bg-[var(--panel)]";
  return (
    <div ref={box} className={cn("lula flex flex-col bg-[var(--ink)]", full ? "fixed inset-0 z-50 h-dvh" : "h-[calc(100dvh-7.25rem)] min-h-[34rem] lg:h-[calc(100dvh-4rem)]")} style={{ minHeight: full ? 0 : undefined }}>
      <div className="flex h-14 shrink-0 items-center gap-1 px-3 sm:px-5" style={{ borderBottom: `4px solid ${b.color}` }}>
        <p className="lula-shout mr-auto truncate text-lg">{info.name}</p>
        {info.fun && <p className="mr-2 text-sm font-bold text-[var(--gold)]">{chargeText(charge)} left</p>}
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
          <Link href="/lula/arcade" className={icon} aria-label="All games">
            <X className="h-6 w-6" />
          </Link>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {done ? (
          <div className="mx-auto flex min-h-full max-w-2xl flex-col items-center justify-center px-5 py-10 text-center" aria-live="polite">
            <p className="lula-pop lula-shout text-6xl sm:text-8xl" style={{ color: b.color }}>
              {info.fun ? done.score : `+${done.points}`}
            </p>
            {!info.fun && (
              <p className="mt-2 text-xl font-bold">
                in your {b.name} bucket, and {chargeText(done.points * PER_POINT)} of play time
              </p>
            )}
            <p className="mt-6 text-lg text-[var(--soft)]">
              {done.note}
              {done.best && <strong className="text-[var(--gold)]"> New personal best.</strong>}
            </p>
            {standings}
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              {!race && out && (
                <Link href="/lula/outpost" className="lula-btn">
                  Earn more time at the Outpost
                </Link>
              )}
              {!race && !out && (
                <button type="button" className="lula-btn" onClick={start}>
                  Run it back
                </button>
              )}
              {onExit ? (
                <button type="button" className={cn("lula-btn", !race && "lula-btn-quiet")} onClick={onExit}>
                  Back to the arcade
                </button>
              ) : (
                <Link href="/lula/arcade" className="lula-btn lula-btn-quiet">
                  Pick another game
                </Link>
              )}
            </div>
          </div>
        ) : run === 0 ? (
          <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center px-5 py-10">
            <h1 className="lula-shout text-5xl sm:text-7xl" style={{ color: b.color }}>
              {info.name}
            </h1>
            <p className="mt-5 text-2xl font-semibold leading-snug">{info.line}</p>
            <p className="mt-3 text-lg text-[var(--soft)]">
              {info.skill}. {info.minutes}.
            </p>
            {out ? (
              <div className="mt-8">
                <p className="text-lg font-semibold">You&apos;re out of play time. Jobs, courses and learning games add more, and you get some free every day.</p>
                <Link href="/lula/outpost" className="lula-btn mt-4">
                  Take a job
                </Link>
              </div>
            ) : (
              <button type="button" className="lula-btn mt-9 self-start text-lg" onClick={start}>
                Start
              </button>
            )}
          </div>
        ) : made ? (
          <MadeGame key={run} id={made.id} onDone={(r) => setDone({ ...r, points: 0, best: saveBest(`m:${made.id.slice(0, 36)}`, r.score) })} />
        ) : (
          <Game
            key={run}
            race={race}
            onDone={(r) => {
              const best = saveBest(id, r.score);
              countPlay(id);
              const points = info.fun ? 0 : Math.min(60, r.points);
              award(info.bucket, points);
              sfx.win();
              setDone({ ...r, points, best });
            }}
          />
        )}
      </div>
    </div>
  );
}
