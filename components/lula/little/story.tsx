"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { shuffle, type Story } from "@/lib/lula/little/games";
import { say } from "@/lib/lula/little/say";
import { Pic } from "./pics";
import { SayButton } from "./say-button";
import { After, Ask, useTries } from "./turns";

export function Question({ a, last, onNext }: { a: Story["asks"][number]; last: boolean; onNext: (first: boolean) => void }) {
  const [shown] = useState(() => shuffle(Math.random, a.options.map((o, i) => ({ text: o, right: i === 0 }))));
  const [out, setOut] = useState<string[]>([]);
  const t = useTries();
  return (
    <div>
      <Ask text={a.say} />
      <ul className="mx-auto mt-7 grid max-w-2xl gap-3 sm:gap-4">
        {shown.map((o) => (
          <li key={o.text} className="relative">
            <button
              type="button"
              disabled={!!t.good || out.includes(o.text)}
              onClick={() => {
                if (o.right) return t.answer(true, a.why);
                setOut([...out, o.text]);
                t.answer(false, "Not quite. Think back to the story.");
              }}
              className={cn("little-card min-h-16 w-full p-4 pr-20 text-left text-xl font-bold leading-tight sm:p-5 sm:pr-24 sm:text-2xl", out.includes(o.text) && "opacity-40", t.good && o.right && "bg-[#F9E0A0]")}
            >
              {o.text}
            </button>
            <span className="absolute right-2 top-1/2 -translate-y-1/2">
              <SayButton text={o.text} label={`Hear: ${o.text}`} />
            </span>
          </li>
        ))}
      </ul>
      <After good={t.good} text={t.text} last={last} onNext={() => onNext(t.first)} />
    </div>
  );
}

const BREATHS = 3;
/** Smell the flower, blow the candle. Three slow breaths, and you can skip it. */
export function Breathe({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(0);
  const inward = n % 2 === 0;
  const over = n >= BREATHS * 2;
  useEffect(() => {
    if (over) return;
    say(inward ? "Smell the flower. Breathe in." : "Now blow, nice and slow.");
    const t = setTimeout(() => setN(n + 1), 4500);
    return () => clearTimeout(t);
  }, [n, inward, over]);
  return (
    <div className="text-center">
      <div className="transition-transform duration-[4000ms] ease-in-out" style={{ transform: `scale(${!over && inward ? 1.15 : 0.85})` }}>
        <Pic id="flower" className="mx-auto h-52 w-52" />
      </div>
      <h1 className="mt-6 text-4xl font-bold" aria-live="polite">
        {over ? "How does your body feel now?" : inward ? "Smell the flower. Breathe in." : "Now blow, nice and slow."}
      </h1>
      <button type="button" className="little-btn mt-8" onClick={onDone}>
        {over ? "Good" : "All done"}
      </button>
    </div>
  );
}
