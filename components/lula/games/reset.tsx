"use client";

// Nothing picked here is saved or sent anywhere, and it says so.

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { GameProps } from "./types";

const FEELINGS: { name: string; words: string[]; move: string }[] = [
  { name: "Mad", words: ["annoyed", "disrespected", "furious"], move: "Anger usually means something you care about got stepped on. Put your hands on a wall and push for ten seconds. Then ask: what do I want to happen next?" },
  { name: "Sad", words: ["down", "lonely", "disappointed"], move: "Sad doesn't need fixing right away. Text one person \"you around?\" or go sit near someone you like. You don't have to explain." },
  { name: "Worried", words: ["nervous", "overwhelmed", "scared"], move: "Name five things you can see and four you can hear. Then write the worry in one sentence. It's usually smaller on paper." },
  { name: "Tired", words: ["drained", "bored", "over it"], move: "Get some water and look at something far away for a minute. If it's late, the best move might be bed." },
  { name: "Good", words: ["calm", "proud", "hyped"], move: "Hold on to it. What helped today? Say it out loud, so you can find it again." },
  { name: "Not sure", words: ["mixed up", "numb", "a lot at once"], move: "That counts too. Check your body: jaw, shoulders, stomach. Loosen one of them and see if a word shows up later." },
];
const IN = 4;
const OUT = 6;
const BREATHS = 5;

export default function Reset({ onDone }: GameProps) {
  const [t, setT] = useState(0);
  const [stage, setStage] = useState<"breathe" | "name" | "move">("breathe");
  const [pick, setPick] = useState<number | null>(null);
  const [word, setWord] = useState<string | null>(null);
  useEffect(() => {
    if (stage !== "breathe") return;
    const start = performance.now();
    const id = setInterval(() => {
      const s = (performance.now() - start) / 1000;
      setT(s);
      if (s >= BREATHS * (IN + OUT)) setStage("name");
    }, 100);
    return () => clearInterval(id);
  }, [stage]);

  const phase = t % (IN + OUT);
  const inhale = phase < IN;
  const done = { score: 100, points: 25, note: "You took a minute for yourself. That's a skill, and it counts." };

  return (
    <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center px-5 py-8 text-center">
      {stage === "breathe" && (
        <>
          <div className="flex h-72 w-72 items-center justify-center sm:h-80 sm:w-80">
            <div className="flex h-full w-full items-center justify-center rounded-full bg-[#FF8FC0] text-[var(--ink)] ease-in-out" style={{ transform: `scale(${inhale ? 1 : 0.45})`, transitionProperty: "transform", transitionDuration: `${inhale ? IN : OUT}s` }} />
          </div>
          <p className="lula-shout mt-4 text-4xl" aria-live="polite">
            {inhale ? "Breathe in" : "Let it out"}
          </p>
          <p className="mt-2 text-lg tabular-nums text-[var(--soft)]">
            {Math.ceil(inhale ? IN - phase : IN + OUT - phase)} · Breath {Math.min(BREATHS, Math.floor(t / (IN + OUT)) + 1)} of {BREATHS}
          </p>
          <button type="button" className="mt-6 min-h-11 px-4 font-semibold text-[var(--soft)] underline underline-offset-4" onClick={() => setStage("name")}>
            Skip ahead
          </button>
        </>
      )}
      {stage === "name" && (
        <>
          <h2 className="lula-shout text-4xl sm:text-5xl">How is it in there?</h2>
          <p className="mt-3 text-[var(--soft)]">Only you see this. We don&apos;t save it.</p>
          <div className="mt-8 grid w-full grid-cols-2 gap-3 sm:grid-cols-3">
            {FEELINGS.map((f, i) => (
              <button key={f.name} type="button" onClick={() => (setPick(i), setWord(null))} aria-pressed={pick === i} className={cn("min-h-16 rounded-xl bg-[var(--panel)] text-xl font-bold", pick === i && "bg-[#FF8FC0] text-[var(--ink)]")}>
                {f.name}
              </button>
            ))}
          </div>
          {pick !== null && (
            <div className="mt-7">
              <p className="font-semibold">Closer to…</p>
              <div className="mt-3 flex flex-wrap justify-center gap-2.5">
                {FEELINGS[pick].words.map((w) => (
                  <button key={w} type="button" onClick={() => (setWord(w), setStage("move"))} className="min-h-12 rounded-xl border-2 border-[#FF8FC0] px-5 text-lg font-semibold hover:bg-[var(--panel)]">
                    {w}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
      {stage === "move" && pick !== null && (
        <>
          <p className="text-lg text-[var(--soft)]">You named it:</p>
          <h2 className="lula-shout text-5xl text-[#FF8FC0]">{word}</h2>
          <p className="mt-6 text-xl leading-relaxed">{FEELINGS[pick].move}</p>
          <p className="mt-6 rounded-xl bg-[var(--panel)] p-4 leading-relaxed">If it&apos;s been heavy for a while, or you feel unsafe, tell a grown-up you trust today. You can also call or text 988 any time. It&apos;s free, and a real person answers.</p>
          <button type="button" className="lula-btn mt-7" onClick={() => onDone(done)}>
            I&apos;m good
          </button>
        </>
      )}
    </div>
  );
}
