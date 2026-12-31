"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { HUNTS, SENTENCES } from "@/lib/lula/content";
import { sfx } from "@/lib/lula/sound";
import type { GameProps, Missed } from "./types";

const ROUNDS = 8;
const SECONDS = 14;

function deal() {
  const picks = [...SENTENCES].sort(() => Math.random() - 0.5).slice(0, ROUNDS);
  return picks.map((words, i) => ({ words, hunt: HUNTS[(i + Math.floor(Math.random() * 2) * 2) % HUNTS.length] }));
}

export default function SignalSplit({ onDone }: GameProps) {
  const [rounds] = useState(deal);
  const [round, setRound] = useState(0);
  const [caught, setCaught] = useState<number[]>([]);
  const [bad, setBad] = useState<number | null>(null);
  const [left, setLeft] = useState(SECONDS);
  const [over, setOver] = useState<"got" | "lost" | null>(null);
  const score = useRef(0);
  const clean = useRef(0);
  const missed = useRef<Missed[]>([]);
  const { words, hunt } = rounds[round];
  const targets = words.flatMap((w, i) => (w.tag === hunt.tag ? [i] : []));

  useEffect(() => {
    if (over) return;
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 0.1)), 100);
    return () => clearInterval(t);
  }, [over, round]);
  const lost = left <= 0 && !over;
  useEffect(() => {
    if (!lost) return;
    const t = setTimeout(() => {
      sfx.wrong();
      missed.current.push({ ask: words.map((w) => w.word).join(" "), answer: words.filter((w) => w.tag === hunt.tag).map((w) => w.word).join(", "), how: `You were looking for every ${hunt.name}: ${hunt.tip}.` });
      setOver("lost");
    }, 0);
    return () => clearTimeout(t);
  }, [lost, words, hunt]);

  const next = useCallback(() => {
    if (round + 1 === ROUNDS) return onDone({ check: { right:clean.current, of:ROUNDS, mode:"Signals cleared" }, score: score.current, points: clean.current * 7, note: `You cleared ${clean.current} of ${ROUNDS} signals.`, missed: missed.current });
    setRound(round + 1);
    setCaught([]);
    setBad(null);
    setLeft(SECONDS);
    setOver(null);
  }, [round, onDone]);

  function tap(i: number) {
    if (over || caught.includes(i)) return;
    if (words[i].tag !== hunt.tag) {
      sfx.wrong();
      setBad(i);
      setLeft((s) => Math.max(0, s - 2));
      setTimeout(() => setBad(null), 380);
      return;
    }
    sfx.right();
    const now = [...caught, i];
    setCaught(now);
    if (now.length === targets.length) {
      score.current += 50 + Math.round(left * 10);
      clean.current += 1;
      setOver("got");
    }
  }

  return (
    <div className="mx-auto flex h-full max-w-4xl flex-col justify-center px-5 py-8">
      <div className="flex items-baseline justify-between text-sm font-semibold text-[var(--soft)]">
        <span>
          Signal {round + 1} of {ROUNDS}
        </span>
        <span className="tabular-nums">{caught.length} of {targets.length} caught</span>
      </div>
      <div className="mt-3 h-3 overflow-hidden rounded-full bg-[var(--panel)]" role="progressbar" aria-label="Signal left" aria-valuenow={Math.round(left)} aria-valuemin={0} aria-valuemax={SECONDS}>
        <div className="h-full rounded-full transition-[width] duration-100 ease-linear" style={{ width: `${(100 * left) / SECONDS}%`, background: left < 4 ? "#FF6B4A" : "#FFC93C" }} />
      </div>
      <p className="lula-shout mt-8 text-3xl sm:text-5xl">
        Catch every <span className="text-[var(--gold)]">{hunt.name}</span>
      </p>
      <p className="mt-2 text-[var(--soft)]">That&apos;s {hunt.tip}.</p>
      <div className="mt-8 flex flex-wrap gap-2.5 sm:gap-3">
        {words.map((w, i) => {
          const hit = caught.includes(i);
          const missed = over === "lost" && !hit && w.tag === hunt.tag;
          return (
            <button
              key={`${round}-${i}`}
              type="button"
              onClick={() => tap(i)}
              aria-pressed={hit}
              className={cn(
                "min-h-14 rounded-xl bg-white px-4 text-xl font-bold text-[var(--ink)] transition-transform hover:-translate-y-0.5 sm:px-5 sm:text-2xl",
                hit && "lula-pop bg-[var(--gold)]",
                missed && "bg-[#FFB3A1]",
                bad === i && "lula-shake bg-[#FF6B4A]"
              )}
            >
              {w.word}
            </button>
          );
        })}
      </div>
      <div className="mt-8 min-h-24" aria-live="polite">
        {over && (
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" className="lula-btn" onClick={next} autoFocus>
              {round + 1 === ROUNDS ? "See your score" : "Next signal"}
            </button>
            <p className="text-lg font-semibold">
              {over === "got" ? "Clear signal." : `Signal dropped. The ${targets.length > 1 ? hunt.plural : hunt.name}: ${targets.map((t) => words[t].word).join(", ")}.`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
