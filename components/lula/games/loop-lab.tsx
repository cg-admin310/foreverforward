"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { BLOCKS, LOOPS, type BlockSize } from "@/lib/lula/content";
import { audio, drum, sfx } from "@/lib/lula/sound";
import type { GameProps } from "./types";

const STEP = 0.115; // seconds per sixteenth, about 130 beats a minute
const FILL: Record<BlockSize, string> = { 8: "#6F9BFF", 4: "#FFC93C", 2: "#FF8FC0", 1: "#19C3A6" };
const simplest = (n: number) => {
  let [a, b] = [n, 16];
  while (b > 1 && a % 2 === 0) [a, b] = [a / 2, b / 2];
  return b === 1 ? `${a}` : `${a}/${b}`;
};

export default function LoopLab({ onDone }: GameProps) {
  const [job, setJob] = useState(0);
  const [bar, setBar] = useState<BlockSize[]>(LOOPS[0].start);
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null);
  const [head, setHead] = useState<number | null>(null);
  const tries = useRef(0);
  const earned = useRef(0);
  const frame = useRef(0);
  const { ask, start, hint, check } = LOOPS[job];
  const sum = bar.reduce<number>((a, b) => a + b, 0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function play(blocks: BlockSize[]) {
    const c = audio();
    const t0 = c.currentTime + 0.08;
    for (let loop = 0; loop < 2; loop++) {
      let at = loop * 16;
      for (const b of blocks) {
        drum[BLOCKS.find((x) => x.size === b)!.sound](t0 + at * STEP);
        at += b;
      }
      for (let q = 0; q < 4; q++) drum.hat(t0 + (loop * 16 + q * 4) * STEP);
    }
    const tick = () => {
      const s = (c.currentTime - t0) / STEP;
      if (s >= 32) return setHead(null);
      setHead(Math.max(0, s) % 16);
      frame.current = requestAnimationFrame(tick);
    };
    cancelAnimationFrame(frame.current);
    tick();
  }

  function add(size: BlockSize) {
    if (said?.ok) return;
    setSaid(null);
    if (sum + size > 16) {
      sfx.wrong();
      return setSaid({ ok: false, text: `Too long. You have ${simplest(sum)} so far, and there's ${sum === 16 ? "no room" : `only ${simplest(16 - sum)}`} left.` });
    }
    audio();
    drum[BLOCKS.find((x) => x.size === size)!.sound](audio().currentTime);
    setBar([...bar, size]);
  }
  function drop() {
    if (sum < 16) {
      tries.current++;
      sfx.wrong();
      return setSaid({ ok: false, text: `You're at ${simplest(sum)}. A full bar is 1. ${hint}` });
    }
    if (!check(bar)) {
      tries.current++;
      sfx.wrong();
      return setSaid({ ok: false, text: `It adds up to 1, but it doesn't match the job yet. ${hint}` });
    }
    earned.current += Math.max(4, 10 - tries.current * 2);
    setSaid({ ok: true, text: `${bar.map((b) => simplest(b)).join(" + ")} = 1. That's a loop.` });
    play(bar);
  }
  function next() {
    cancelAnimationFrame(frame.current);
    setHead(null);
    if (job + 1 === LOOPS.length) return onDone({ score: earned.current * 10, points: earned.current, note: "Six loops, and every one adds up to exactly 1." });
    tries.current = 0;
    setJob(job + 1);
    setBar(LOOPS[job + 1].start);
    setSaid(null);
  }

  return (
    <div className="mx-auto flex h-full max-w-4xl flex-col justify-center px-5 py-8">
      <p className="text-sm font-semibold text-[var(--soft)]">
        Loop {job + 1} of {LOOPS.length}
      </p>
      <h2 className="lula-shout mt-2 text-3xl sm:text-5xl">{ask}</h2>

      <div className="relative mt-8 flex h-24 overflow-hidden rounded-xl bg-[var(--deep)] sm:h-32" role="img" aria-label={`Your bar: ${bar.map((b) => simplest(b)).join(", ") || "empty"}. Total ${simplest(sum)}.`}>
        {[4, 8, 12].map((q) => (
          <span key={q} className="absolute inset-y-0 w-px bg-white/25" style={{ left: `${(100 * q) / 16}%` }} />
        ))}
        {bar.map((b, i) => (
          <span key={i} className={cn("lula-pop relative m-[2px] flex items-center justify-center rounded-lg text-sm font-extrabold text-[var(--ink)] sm:text-xl", i < start.length && "opacity-75")} style={{ width: `calc(${(100 * b) / 16}% - 4px)`, background: FILL[b] }}>
            <span className={b === 1 ? "hidden sm:inline sm:text-xs" : undefined}>{simplest(b)}</span>
          </span>
        ))}
        {head !== null && <span className="absolute inset-y-0 w-1 bg-white" style={{ left: `${(100 * head) / 16}%` }} />}
      </div>
      <div className="mt-2 flex justify-between text-sm font-semibold tabular-nums text-[var(--soft)]">
        <span>
          Total: {simplest(sum)}
          {sum > 0 && sum < 16 && `, or ${sum}/16`}
        </span>
        <span>Full bar: 1, or 16/16</span>
      </div>

      <div className="mt-6 grid grid-cols-4 gap-2 sm:gap-3">
        {BLOCKS.map((b) => (
          <button key={b.size} type="button" onClick={() => add(b.size)} disabled={said?.ok} className="min-h-16 rounded-xl text-xl font-extrabold text-[var(--ink)] shadow-[0_4px_0_rgba(0,0,0,.35)] active:translate-y-1 active:shadow-none disabled:opacity-40 sm:text-2xl" style={{ background: FILL[b.size] }}>
            {b.label}
          </button>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        {said?.ok ? (
          <>
            <button type="button" className="lula-btn" onClick={next}>
              {job + 1 === LOOPS.length ? "Finish" : "Next loop"}
            </button>
            <button type="button" className="lula-btn lula-btn-quiet" onClick={() => play(bar)}>
              Play it again
            </button>
          </>
        ) : (
          <>
            <button type="button" className="lula-btn" onClick={drop}>
              Drop it
            </button>
            <button type="button" className="lula-btn lula-btn-quiet" disabled={bar.length <= start.length} onClick={() => (setBar(bar.slice(0, -1)), setSaid(null))}>
              <Undo2 className="h-5 w-5" aria-hidden /> Undo
            </button>
            <button type="button" className="lula-btn lula-btn-quiet" disabled={bar.length <= start.length} onClick={() => (setBar(start), setSaid(null))}>
              <RotateCcw className="h-5 w-5" aria-hidden /> Clear
            </button>
          </>
        )}
      </div>
      <p aria-live="polite" className={cn("mt-5 min-h-14 text-lg font-semibold", said?.ok ? "text-[var(--gold)]" : "text-white")}>
        {said?.text}
      </p>
    </div>
  );
}
