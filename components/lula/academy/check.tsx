"use client";

import { useMemo, useState } from "react";
import { CHECK_LEN, checkScore, nextItem, type Item } from "@/lib/lula/academy";
import { rng, shuffle } from "@/lib/lula/math";

/** Six questions that follow you up or down. Nothing is marked right or wrong until the end. */
export function Check({ pool, title, line, onDone }: { pool: Item[]; title: string; line: string; onDone: (score: number) => void }) {
  const [used, setUsed] = useState<number[]>([]);
  const [level, setLevel] = useState(2);
  const [got, setGot] = useState(0);
  const [started, setStarted] = useState(false);
  const i = nextItem(pool, used, level);
  const q = pool[i];
  const options = useMemo(() => (q ? shuffle(q.options.map((o, k) => ({ o, k })), rng(i * 31 + q.q.length)) : []), [q, i]);
  function answer(k: number) {
    const right = k === q.right;
    const sum = got + (right ? q.lv : 0);
    const next = [...used, i];
    if (next.length >= CHECK_LEN) return onDone(checkScore(sum));
    setGot(sum);
    setUsed(next);
    setLevel(right ? Math.min(3, level + 1) : Math.max(1, level - 1));
  }
  if (!started)
    return (
      <div>
        <h2 className="lula-shout text-4xl sm:text-5xl">{title}</h2>
        <p className="mt-4 max-w-xl text-xl leading-relaxed text-[var(--soft)]">{line}</p>
        <button type="button" className="lula-btn mt-7 text-lg" onClick={() => setStarted(true)}>
          Start
        </button>
      </div>
    );
  return (
    <div>
      <p className="font-semibold text-[var(--soft)]">
        {used.length + 1} of {CHECK_LEN}
      </p>
      {q.read && <p className="mt-4 rounded-2xl bg-white p-5 text-lg leading-relaxed text-[var(--ink)] sm:p-6">{q.read}</p>}
      <h2 className="mt-5 text-2xl font-extrabold leading-snug sm:text-3xl" aria-live="polite">
        {q.q}
      </h2>
      <div className="mt-5 grid gap-3">
        {options.map(({ o, k }) => (
          <button key={k} type="button" onClick={() => answer(k)} className="min-h-14 rounded-xl bg-[var(--panel)] px-5 py-3 text-left text-lg font-semibold hover:bg-white hover:text-[var(--ink)]">
            {o}
          </button>
        ))}
        <button type="button" onClick={() => answer(-1)} className="min-h-12 justify-self-start px-1 font-semibold text-[var(--soft)] underline underline-offset-4">
          I don&apos;t know this one yet
        </button>
      </div>
    </div>
  );
}
