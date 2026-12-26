"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { MACHINES } from "@/lib/lula/machines";
import { award, doneOnce, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";

const Scene = dynamic(() => import("./scene"), { ssr: false, loading: () => <p className="flex h-full items-center justify-center font-semibold">Loading…</p> });

export function Explorer() {
  const [m, setM] = useState(0);
  const [on, setOn] = useState<string | null>(null);
  const [seen, setSeen] = useState<Record<string, string[]>>({});
  const [quiz, setQuiz] = useState<{ n: number; picked: number | null } | null>(null);
  const { done } = useLula();
  const machine = MACHINES[m];
  const mine = seen[machine.id] ?? [];
  const part = machine.parts.find((p) => p.id === on);
  const finished = done.includes(`x:${machine.id}`);

  const pick = (id: string) => {
    setQuiz(null);
    setOn(id);
    if (!mine.includes(id)) setSeen({ ...seen, [machine.id]: [...mine, id] });
  };
  const q = quiz && machine.quiz[quiz.n];

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Pick a machine">
        {MACHINES.map((x, i) => (
          <button key={x.id} type="button" aria-pressed={i === m} onClick={() => (setM(i), setOn(null), setQuiz(null))} className={cn("lula-shout min-h-14 rounded-xl bg-[var(--panel)] px-5 text-xl", i === m && "bg-[var(--gold)] text-[var(--ink)]")}>
            {x.name}
          </button>
        ))}
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="h-[22rem] touch-pan-y overflow-hidden rounded-2xl bg-[#8FA6E8] sm:h-[34rem]">
          <Scene id={machine.id} on={on} pick={pick} />
        </div>
        <div>
          <p className="text-xl font-semibold leading-snug">{machine.line}</p>
          <ul className="mt-5 grid grid-cols-2 gap-2">
            {machine.parts.map((p) => (
              <li key={p.id}>
                <button type="button" aria-pressed={on === p.id} onClick={() => pick(p.id)} className={cn("min-h-12 w-full rounded-xl bg-[var(--panel)] px-3 text-left font-bold", mine.includes(p.id) && "text-[#7BE8D3]", on === p.id && "bg-[#19C3A6] text-[var(--ink)]")}>
                  {p.name}
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-6 min-h-52" aria-live="polite">
            {q ? (
              <>
                <h2 className="text-xl font-bold">{q.q}</h2>
                <div className="mt-3 grid gap-2">
                  {q.options.map((o, i) => (
                    <button
                      key={o}
                      type="button"
                      disabled={quiz.picked !== null}
                      onClick={() => {
                        setQuiz({ ...quiz, picked: i });
                        if (i === q.right) sfx.right();
                        else sfx.wrong();
                      }}
                      className={cn("min-h-12 rounded-xl bg-white px-4 text-left font-semibold text-[var(--ink)]", quiz.picked !== null && (i === q.right ? "bg-[var(--gold)]" : i === quiz.picked ? "bg-[#FFB3A1]" : "opacity-60"))}
                    >
                      {o}
                    </button>
                  ))}
                </div>
                {quiz.picked !== null && (
                  <>
                    <p className="mt-4 text-lg">{q.why}</p>
                    <button
                      type="button"
                      className="lula-btn mt-4"
                      onClick={() => {
                        if (quiz.n + 1 < machine.quiz.length) return setQuiz({ n: quiz.n + 1, picked: null });
                        if (doneOnce(`x:${machine.id}`)) {
                          award("science", 40);
                          sfx.win();
                        }
                        setQuiz(null);
                        setOn(null);
                      }}
                    >
                      {quiz.n + 1 < machine.quiz.length ? "Next" : finished ? "Done" : "Finish, +40"}
                    </button>
                  </>
                )}
              </>
            ) : part ? (
              <>
                <h2 className="lula-shout text-3xl">{part.name}</h2>
                <p className="mt-3 text-lg leading-relaxed">{part.text}</p>
              </>
            ) : (
              <p className="text-lg text-[var(--soft)]">{finished ? "You've finished this one. Look around any time." : "Tap a piece, or pick one from the list. Drag to turn it."}</p>
            )}
          </div>
          {!quiz && !finished && (
            <button type="button" className="lula-btn mt-2" disabled={mine.length < machine.parts.length} onClick={() => setQuiz({ n: 0, picked: null })}>
              {mine.length < machine.parts.length ? `${mine.length} of ${machine.parts.length} pieces found` : "Two questions, 40 points"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
