"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { VERSES, type Verse } from "@/lib/lula/content";
import { audio, drum, quiet, sfx } from "@/lib/lula/sound";
import type { GameProps } from "./types";

const COUNT_IN = 4;

/** Splits a line into plain and on-the-beat pieces, numbering the beats. */
function pieces(v: Verse) {
  let beat = 0;
  return v.lines.map((l) => l.split("*").map((text, i) => ({ text, beat: i % 2 ? beat++ : null })));
}

export default function OnBeat({ onDone }: GameProps) {
  const [verse, setVerse] = useState<Verse | null>(null);
  const [step, setStep] = useState<"read" | "tap" | "quiz">("read");
  const [now, setNow] = useState(-COUNT_IN);
  const [hits, setHits] = useState<Record<number, "tight" | "close">>({});
  const [q, setQ] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const right = useRef(0);
  const run = useRef<{ t0: number; raf: number } | null>(null);
  const lines = useMemo(() => (verse ? pieces(verse) : []), [verse]);
  const beats = verse ? verse.lines.length * 4 : 0;

  const stop = () => {
    if (run.current) {
      cancelAnimationFrame(run.current.raf);
      quiet();
    }
    run.current = null;
  };
  useEffect(() => stop, []);

  function start(v: Verse) {
    stop();
    const c = audio();
    const len = 60 / v.bpm;
    const t0 = c.currentTime + 0.15 + COUNT_IN * len;
    const total = v.lines.length * 4;
    for (let b = -COUNT_IN; b < total; b++) {
      const at = t0 + b * len;
      if (b < 0) drum.hat(at);
      else {
        drum[b % 2 ? "snare" : "kick"](at);
        drum.hat(at + len / 2);
      }
    }
    setHits({});
    setNow(-COUNT_IN);
    setStep("tap");
    const tick = () => {
      const b = (c.currentTime - t0) / len;
      setNow(b);
      if (b > total + 0.5) {
        run.current = null;
        return setStep("quiz");
      }
      run.current!.raf = requestAnimationFrame(tick);
    };
    run.current = { t0, raf: requestAnimationFrame(tick) };
  }

  const tap = useCallback(() => {
    if (!run.current || !verse) return;
    const len = 60 / verse.bpm;
    const at = (audio().currentTime - (audio().outputLatency || 0) - run.current.t0) / len;
    const b = Math.round(at);
    const off = Math.abs(at - b) * len;
    if (b < 0 || b >= verse.lines.length * 4 || off > 0.2) return;
    setHits((h) => (h[b] ? h : { ...h, [b]: off < 0.1 ? "tight" : "close" }));
  }, [verse]);
  useEffect(() => {
    if (step !== "tap") return;
    const key = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat) return;
      e.preventDefault();
      tap();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [step, tap]);

  if (!verse)
    return (
      <div className="mx-auto flex h-full max-w-3xl flex-col justify-center px-5 py-8">
        <h2 className="lula-shout text-4xl sm:text-5xl">Pick a verse</h2>
        <div className="mt-7 grid gap-3">
          {VERSES.map((v, i) => (
            <button key={v.id} type="button" onClick={() => setVerse(v)} className="flex min-h-20 items-center justify-between rounded-xl bg-[var(--gold)] px-6 text-left text-[var(--ink)] hover:brightness-105">
              <span className="lula-shout text-2xl">{v.title}</span>
              <span className="font-semibold">{["Slow", "Medium", "Fast"][i]}</span>
            </button>
          ))}
        </div>
      </div>
    );

  if (step === "quiz") {
    const { q: ask, options, right: ok, why } = verse.questions[q];
    const tight = Object.values(hits).filter((h) => h === "tight").length;
    const close = Object.keys(hits).length - tight;
    return (
      <div className="mx-auto flex h-full max-w-3xl flex-col justify-center px-5 py-8">
        <p className="font-semibold text-[var(--soft)]">
          You hit {tight + close} of {beats} beats. Now, what does it mean?
        </p>
        <blockquote className="mt-4 rounded-xl bg-[var(--panel)] p-5 leading-relaxed">
          {verse.lines.map((l) => (
            <p key={l}>{l.replaceAll("*", "")}</p>
          ))}
        </blockquote>
        <h2 className="mt-6 text-2xl font-bold">{ask}</h2>
        <div className="mt-4 grid gap-2.5">
          {options.map((o, i) => (
            <button
              key={o}
              type="button"
              disabled={picked !== null}
              onClick={() => {
                setPicked(i);
                if (i === ok) {
                  right.current++;
                  sfx.right();
                } else sfx.wrong();
              }}
              className={cn("min-h-14 rounded-xl bg-white px-5 text-left text-lg font-semibold text-[var(--ink)]", picked !== null && (i === ok ? "bg-[var(--gold)]" : i === picked ? "bg-[#FFB3A1]" : "opacity-60"))}
            >
              {o}
            </button>
          ))}
        </div>
        <div className="mt-5 min-h-24" aria-live="polite">
          {picked !== null && (
            <>
              <p className="text-lg">
                <strong>{picked === ok ? "Yes. " : "Not quite. "}</strong>
                {why}
              </p>
              <button
                type="button"
                className="lula-btn mt-4"
                onClick={() => {
                  if (q + 1 < verse.questions.length) {
                    setQ(q + 1);
                    setPicked(null);
                  } else onDone({ check: { right:right.current, of:verse.questions.length, mode:"Comprehension", level:"Verse "+(VERSES.indexOf(verse)+1) }, score: tight * 30 + close * 15 + right.current * 100, points: tight * 2 + close + right.current * 14, note: `${tight} beats right on time, and ${right.current} of ${verse.questions.length} on what it means.` });
                }}
              >
                {q + 1 < verse.questions.length ? "Next" : "See your score"}
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  const live = step === "tap";
  return (
    <div className="mx-auto flex h-full max-w-4xl flex-col justify-center px-5 py-8">
      <p className="font-semibold text-[var(--soft)]">{live ? (now < 0 ? "Get ready…" : "Tap on every gold word") : "Read it out loud first. The gold words land on the beat."}</p>
      <div className="mt-5 space-y-3 text-2xl font-bold leading-snug sm:text-4xl sm:leading-tight">
        {lines.map((l, li) => (
          <p key={li} className={cn(live && Math.floor(Math.max(0, now) / 4) !== li && "opacity-40")}>
            {l.map((p, i) =>
              p.beat === null ? (
                <span key={i}>{p.text}</span>
              ) : (
                <span key={i} className={cn("rounded-md px-0.5 text-[var(--gold)]", live && Math.floor(now + 0.12) === p.beat && "bg-white text-[var(--ink)]", hits[p.beat] === "tight" && "underline decoration-[#19C3A6] decoration-4 underline-offset-8", hits[p.beat] === "close" && "underline decoration-white/60 decoration-4 underline-offset-8")}>
                  {p.text}
                </span>
              )
            )}
          </p>
        ))}
      </div>
      {live ? (
        <button type="button" onPointerDown={tap} className="mt-10 min-h-32 touch-none select-none rounded-2xl bg-[var(--gold)] text-[var(--ink)] active:brightness-110">
          <span className="lula-shout text-4xl">{now < 0 ? Math.ceil(-now) : "Tap"}</span>
          <span className="mt-1 block text-sm font-semibold">or press the space bar</span>
        </button>
      ) : (
        <button type="button" className="lula-btn mt-10 self-start" onClick={() => start(verse)}>
          Start the beat
        </button>
      )}
    </div>
  );
}
