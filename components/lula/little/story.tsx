"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { shuffle, type Story } from "@/lib/lula/little/games";
import { say } from "@/lib/lula/little/say";
import { Pic } from "./pics";
import { Dots } from "./play";
import { SayButton } from "./say-button";
import { After, Ask, useTries } from "./turns";

export function StoryTime({ story: s, onDone }: { story: Story; onDone: (right: number, of: number) => void }) {
  const [page, setPage] = useState(0);
  const [ask, setAsk] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  const text = s.pages[page];
  useEffect(() => {
    if (ask === null) say(page === 0 ? `${s.title}. ${text}` : text);
  }, [ask, page, s.title, text]);
  if (ask !== null)
    return (
      <>
        <Dots at={ask} of={s.asks.length} />
        <Question
          key={ask}
          a={s.asks[ask]}
          last={ask === s.asks.length - 1}
          onNext={(first) => {
            const n = right + (first ? 1 : 0);
            if (ask === s.asks.length - 1) return onDone(n, s.asks.length);
            setRight(n);
            setAsk(ask + 1);
          }}
        />
        <div className="text-center">
          <button type="button" className="little-btn little-btn-plain" onClick={() => (setAsk(null), setPage(0))}>
            Read it again
          </button>
        </div>
      </>
    );
  return (
    <article className="little-book mx-auto w-full max-w-3xl">
      <div className="flex justify-center rounded-t-3xl py-7" style={{ background: ["#BFE6EE", "#F9E0A0", "#F4C9BD"][page % 3] }}>
        <Pic id={s.pic} className="h-32 w-32 sm:h-48 sm:w-48" />
      </div>
      <div className="p-6 sm:p-10">
        <h1 className={page === 0 ? "mb-3 text-3xl font-bold sm:text-4xl" : "sr-only"}>{s.title}</h1>
        <p className="min-h-32 text-2xl leading-relaxed sm:text-3xl sm:leading-relaxed">{text}</p>
        <div className="mt-6 flex items-center justify-between gap-3">
          <button type="button" className="little-btn little-btn-plain" disabled={page === 0} onClick={() => setPage(page - 1)}>
            Back
          </button>
          <span className="flex items-center gap-3 text-lg font-bold">
            <SayButton text={text} label="Read this page to me" />
            <span className="hidden sm:inline">
              {page + 1} of {s.pages.length}
            </span>
          </span>
          <button type="button" className="little-btn" onClick={() => (page < s.pages.length - 1 ? setPage(page + 1) : setAsk(0))}>
            {page < s.pages.length - 1 ? "Next page" : "Talk about it"}
          </button>
        </div>
      </div>
    </article>
  );
}

function Question({ a, last, onNext }: { a: Story["asks"][number]; last: boolean; onNext: (first: boolean) => void }) {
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
