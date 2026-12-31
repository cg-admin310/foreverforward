"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { DEALS, reply } from "@/lib/lula/games/middle";
import { sfx } from "@/lib/lula/sound";
import type { GameProps } from "./types";

const COLORS = ["#6F9BFF", "#FF8FC0"];
function Face({ who, yes }: { who: number; yes: boolean | null }) {
  return (
    <svg viewBox="0 0 60 60" className="h-16 w-16 shrink-0" aria-hidden>
      <circle cx="30" cy="30" r="28" fill={COLORS[who]} />
      <path d={who ? "M10 30a20 20 0 0 1 40 0v14h-6V30H16v14h-6z" : "M12 24a18 14 0 0 1 36 0z"} fill="#1B1B2F" />
      <circle cx="30" cy="33" r="15" fill={who ? "#A9714B" : "#7A4A2C"} />
      <circle cx="24.5" cy="31" r="1.9" fill="#1B1B2F" /><circle cx="35.5" cy="31" r="1.9" fill="#1B1B2F" />
      <path d={yes ? "M23 38q7 7 14 0" : yes === false ? "M24 41q6-5 12 0" : "M24 39h12"} stroke="#1B1B2F" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export default function Middle({ onDone }: GameProps) {
  const [n, setN] = useState(0);
  const d = DEALS[n];
  const [asked, setAsked] = useState<number[]>([]);
  const [pick, setPick] = useState<(number | null)[]>([null, null, null]);
  const [back, setBack] = useState<{ yes: boolean; says: string }[] | null>(null);
  const [tries, setTries] = useState(0);
  const got = useRef(0);
  const done = !!back && back.every((b) => b.yes);
  const ready = pick.every((p) => p !== null);

  function offer() {
    const two = ([0, 1] as const).map((w) => reply(d, pick as number[], w));
    setBack(two);
    setTries(tries + 1);
    if (two.every((x) => x.yes)) {
      sfx.win();
      got.current += Math.max(8, 20 - tries * 3);
    } else sfx.wrong();
  }
  function next() {
    if (n + 1 === DEALS.length) return onDone({ score: got.current, points: got.current, note: "Three arguments, three plans both people said yes to." });
    setN(n + 1);
    setAsked([]);
    setPick([null, null, null]);
    setBack(null);
    setTries(0);
  }
  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h2 className="lula-shout text-3xl sm:text-4xl">{d.title}</h2>
        <p className="font-semibold text-[var(--soft)]">{n + 1} of {DEALS.length}</p>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2" aria-live="polite">
        {d.people.map((name, w) => (
          <div key={name} className="flex gap-3 rounded-2xl bg-[var(--panel)] p-4">
            <Face who={w} yes={back ? back[w].yes : null} />
            <div>
              <p className="font-extrabold">{name}{back && <span className={back[w].yes ? "text-[#5CF2D6]" : "text-[#FFB09C]"}> {back[w].yes ? "says yes" : "says no"}</span>}</p>
              <p className="mt-0.5 text-lg leading-snug">{back ? back[w].says : d.wants[w]}</p>
            </div>
          </div>
        ))}
      </div>
      <h3 className="mt-6 text-xl font-bold">Ask first</h3>
      <ul className="mt-2 grid gap-2 lg:grid-cols-3">
        {d.why.map((q, i) => (
          <li key={q.ask}>
            {asked.includes(i) ? (
              <p className="lula-pop h-full rounded-xl px-4 py-3 font-semibold text-[var(--ink)]" style={{ background: COLORS[q.who] }}><strong>{d.people[q.who]}:</strong> {q.tells}</p>
            ) : (
              <button type="button" onClick={() => (sfx.tick(), setAsked([...asked, i]))} className="h-full min-h-12 w-full rounded-xl border-2 border-dashed border-[#6F7FB8] px-4 py-3 text-left font-bold hover:bg-[var(--panel)]">{q.ask}</button>
            )}
          </li>
        ))}
      </ul>
      <h3 className="mt-6 text-xl font-bold">Build a plan they can both say yes to</h3>
      <div className="mt-2 grid gap-3 md:grid-cols-3">
        {d.dials.map((x, i) => (
          <fieldset key={x.name} className="rounded-2xl bg-[var(--panel)] p-4" disabled={done}>
            <legend className="float-left mb-2 w-full font-bold text-[var(--gold)]">{x.name}</legend>
            <div className="clear-both grid gap-2">
              {x.choices.map((c, k) => (
                <button key={c.name} type="button" aria-pressed={pick[i] === k} onClick={() => (sfx.tick(), setPick(pick.map((p, j) => (j === i ? k : p))), setBack(null))} className={cn("min-h-12 rounded-lg px-3 py-2 text-left font-semibold", pick[i] === k ? "bg-[#FFC93C] text-[var(--ink)]" : "bg-[var(--ink)] hover:bg-[#2B3C75]")}>{c.name}</button>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <div className="mt-5 flex min-h-16 flex-wrap items-center gap-x-5 gap-y-3">
        <button type="button" className="lula-btn min-w-36" disabled={!ready || (!!back && !done)} onClick={done ? next : offer}>{done ? (n + 1 === DEALS.length ? "Finish" : "Next one") : "Offer the plan"}</button>
        <p className={cn("min-w-0 flex-1 basis-64 text-lg font-semibold", done && "text-[var(--gold)]")}>{done ? "Deal. Nobody got everything, and both got what they needed." : back ? "Not yet. Listen to what they said, and change one part." : ready ? "Think about how each of them will hear it." : "What people ask for isn't always what they need. Find out why."}</p>
      </div>
    </div>
  );
}
