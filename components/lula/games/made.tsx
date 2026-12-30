"use client";

// Plays a game somebody built in the Game Lab.

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";
import { arcadeGame } from "@/lib/actions/lula-games";
import type { GameData } from "@/lib/lula/maker";
import { playMade, type Hud, type Keys } from "@/lib/lula/play-made";

export function MadePlayer({ data, onEnd }: { data: GameData; onEnd: (won: boolean, score: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const keys = useRef<Keys>({ left: false, right: false, up: false, down: false });
  const [hud, setHud] = useState<Hud>({ level: 0, gems: 0, hearts: data.hearts });
  const end = useRef(onEnd);
  useEffect(() => void (end.current = onEnd));
  useEffect(() => {
    const k = keys.current;
    const map: Record<string, keyof Keys> = { arrowleft: "left", a: "left", arrowright: "right", d: "right", arrowup: "up", w: "up", " ": "up", arrowdown: "down", s: "down" };
    const key = (down: boolean) => (e: KeyboardEvent) => {
      if (e.target instanceof Element && e.target.closest("input,textarea,select")) return;
      const id = map[e.key.toLowerCase()];
      if (!id) return;
      e.preventDefault();
      k[id] = down;
    };
    const [kd, ku] = [key(true), key(false)];
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    const stop = playMade(canvas.current!, data, k, setHud, (won, score) => end.current(won, score));
    return () => {
      stop();
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  }, [data]);
  const pad = (k: keyof Keys, label: string, Icon: typeof ArrowUp) => (
    <button
      type="button"
      aria-label={label}
      className="flex min-h-14 flex-1 items-center justify-center rounded-xl bg-[var(--panel)] active:bg-[var(--gold)] active:text-[var(--ink)]"
      onPointerDown={() => void (keys.current[k] = true)}
      onPointerUp={() => void (keys.current[k] = false)}
      onPointerLeave={() => void (keys.current[k] = false)}
      onPointerCancel={() => void (keys.current[k] = false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <Icon className="h-7 w-7" aria-hidden />
    </button>
  );
  return (
    <div className="flex h-full min-h-[22rem] flex-col">
      <div className="flex shrink-0 justify-center gap-6 py-2 text-lg font-bold">
        {data.levels.length > 1 && <span>Level {hud.level + 1}</span>}
        <span>
          <span className="text-[#5CF2D6]">◆</span> {hud.gems}
        </span>
        <span>
          <span className="text-[#FF4B7A]">♥</span> {hud.hearts}
        </span>
      </div>
      <canvas ref={canvas} className="min-h-0 w-full flex-1" role="img" aria-label="The game" />
      <div className="hidden shrink-0 touch-none select-none gap-2 p-2 [@media(pointer:coarse)]:flex">
        {pad("left", "Left", ArrowLeft)}
        {pad("right", "Right", ArrowRight)}
        {data.view === "top" && pad("down", "Down", ArrowDown)}
        {pad("up", data.view === "top" ? "Up" : "Jump", ArrowUp)}
      </div>
    </div>
  );
}

export default function MadeGame({ id, onReady, onDone }: { id: string; /** The game is here. Take the points now, and not before. */ onReady?: () => void; onDone: (r: { score: number; note: string }) => void }) {
  const [data, setData] = useState<GameData | null | "gone">(null);
  useEffect(() => {
    let live = true;
    arcadeGame(id).then(
      (g) => live && setData(g ?? "gone"),
      () => live && setData("gone")
    );
    return () => void (live = false);
  }, [id]);
  const ready = useEffectEvent(() => onReady?.());
  useEffect(() => {
    if (data && data !== "gone") ready();
  }, [data]);
  if (data === null) return <p className="flex h-full min-h-60 items-center justify-center text-lg font-semibold text-[var(--soft)]">Loading…</p>;
  if (data === "gone") return <p className="flex h-full min-h-60 items-center justify-center px-6 text-center text-lg font-semibold">That game isn&apos;t in the arcade right now.</p>;
  return <MadePlayer data={data} onEnd={(won, score) => onDone({ score, note: won ? "You beat it." : "So close. Run it back?" })} />;
}
