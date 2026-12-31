"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { sfx } from "@/lib/lula/sound";
import type { GameProps } from "./types";

// Each round: how many to watch, how many in all, how fast, for how long.
const ROUNDS = [[1, 6, 16, 5], [2, 7, 18, 6], [2, 8, 23, 7], [3, 9, 23, 7], [3, 10, 28, 8], [4, 10, 28, 8]] as const;
const [W, H, R] = [100, 60, 4];
interface Ball { x: number; y: number; dx: number; dy: number }
function deal(n: number, speed: number): Ball[] {
  const out: Ball[] = [];
  for (let k = 0; out.length < n; k++) {
    const b = { x: R + 1 + Math.random() * (W - 2 * R - 2), y: R + 1 + Math.random() * (H - 2 * R - 2) };
    // Give up on perfect spacing after a while; it's only the starting spots.
    if (k < 500 && out.some((o) => Math.hypot(o.x - b.x, o.y - b.y) < R * 2.6)) continue;
    const a = Math.random() * Math.PI * 2;
    out.push({ ...b, dx: Math.cos(a) * speed, dy: Math.sin(a) * speed });
  }
  return out;
}
type Phase = "look" | "move" | "pick" | "show";

export default function EyesOn({ onDone }: GameProps) {
  const [n, setN] = useState(0);
  const [watch, count, speed, secs] = ROUNDS[n];
  const [balls, setBalls] = useState<Ball[]>(() => deal(count, speed));
  const [phase, setPhase] = useState<Phase>("look");
  const [picked, setPicked] = useState<number[]>([]);
  const got = useRef(0);
  const score = useRef(0);

  useEffect(() => {
    if (phase !== "move") return;
    let raf = 0;
    let was = performance.now();
    const end = was + secs * 1000;
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - was) / 1000);
      was = now;
      setBalls((all) => all.map((b) => {
        let { x, y, dx, dy } = b;
        x += dx * dt;
        y += dy * dt;
        if (x < R || x > W - R) { dx = Math.abs(dx) * (x < R ? 1 : -1); x = Math.max(R, Math.min(W - R, x)); }
        if (y < R || y > H - R) { dy = Math.abs(dy) * (y < R ? 1 : -1); y = Math.max(R, Math.min(H - R, y)); }
        return { x, y, dx, dy };
      }));
      if (now >= end) return setPhase("pick");
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [phase, secs]);

  // The first ones dealt are the ones to watch.
  const right = picked.filter((i) => i < watch).length;
  function tap(i: number) {
    if (phase !== "pick") return;
    sfx.tick();
    if (picked.includes(i)) return setPicked(picked.filter((p) => p !== i));
    if (picked.length < watch) setPicked([...picked, i]);
  }
  function check() {
    setPhase("show");
    score.current += right;
    got.current += Math.round((right / watch) * 10);
    if (right === watch) sfx.win();
    else sfx.wrong();
  }
  function next() {
    if (n + 1 === ROUNDS.length) return onDone({ check: { right:score.current, of:ROUNDS.reduce((a,r)=>a+r[0],0), mode:"Targets tracked" }, score: score.current, points: got.current, note: `You kept track of ${score.current} of ${ROUNDS.reduce((a, r) => a + r[0], 0)}. Tired eyes? Look at something far away for a bit.` });
    setN(n + 1);
    setBalls(deal(ROUNDS[n + 1][1], ROUNDS[n + 1][2]));
    setPicked([]);
    setPhase("look");
  }
  return (
    <div className="mx-auto flex min-h-full max-w-5xl flex-col justify-center px-4 py-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h2 className="lula-shout text-3xl sm:text-4xl">Round {n + 1}</h2>
        <p className="font-semibold text-[var(--soft)]">Keep track of {watch} out of {count}</p>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 max-h-[44dvh] w-full rounded-2xl bg-[#1B1140]" role="group" aria-label="Drones flying around">
        {balls.map((b, i) => {
          const mine = i < watch;
          const lit = (phase === "look" || phase === "show") && mine;
          const on = picked.includes(i);
          return (
            <g key={i} transform={`translate(${b.x.toFixed(2)} ${b.y.toFixed(2)})`} role={phase === "pick" ? "button" : undefined} tabIndex={phase === "pick" ? 0 : undefined} aria-label={phase === "pick" ? `Drone ${i + 1}` : undefined} aria-pressed={phase === "pick" ? on : undefined} className={cn(phase === "pick" && "cursor-pointer")} onClick={() => tap(i)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), tap(i))}>
              <circle r={R + 1.4} fill="transparent" stroke={on ? "#fff" : "none"} strokeWidth="1" />
              <circle r={R} fill={lit ? "#FFC93C" : phase === "show" && on ? "#FF6B4A" : "#FF8FC0"} />
              <path d="M-5.2-3.4h4M1.2-3.4h4" stroke="#fff" strokeWidth=".9" strokeLinecap="round" />
              <circle r="1.7" cy=".4" fill="#1B1140" />
            </g>
          );
        })}
      </svg>
      <div className="mt-4 flex min-h-20 flex-wrap items-center gap-x-5 gap-y-3">
        <button type="button" className="lula-btn min-w-36" disabled={phase === "move" || (phase === "pick" && picked.length < watch)} onClick={phase === "look" ? () => (sfx.tick(), setPhase("move")) : phase === "pick" ? check : next}>
          {phase === "look" ? "Go" : phase === "show" ? (n + 1 === ROUNDS.length ? "Finish" : "Next round") : "Check"}
        </button>
        <p aria-live="polite" className={cn("min-w-0 flex-1 basis-64 text-lg font-semibold", phase === "show" && right === watch && "text-[var(--gold)]")}>
          {phase === "look" ? `Lock onto the gold ${watch === 1 ? "one" : "ones"}. When you press Go, they'll all look the same.` : phase === "move" ? "Eyes on them." : phase === "pick" ? `They stopped. Tap the ${watch === 1 ? "one" : watch} you were watching.` : right === watch ? "Got them all." : `You kept ${right} of ${watch}. Try looking at the middle of the group, not at each one.`}
        </p>
      </div>
    </div>
  );
}
