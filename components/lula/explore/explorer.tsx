"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { MACHINES, startDials, type Dials } from "@/lib/lula/machines";
import { award, doneOnce, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";

const Scene = dynamic(() => import("./scene"), { ssr: false, loading: () => <p className="flex h-full items-center justify-center font-semibold">Loading…</p> });
const fresh = () => Object.fromEntries(MACHINES.map((x) => [x.id, startDials(x)])) as Record<string, Dials>;

export function Explorer() {
  const [m, setM] = useState(0);
  const [tab, setTab] = useState<"parts" | "test">("parts");
  const [on, setOn] = useState<string | null>(null);
  const [apart, setApart] = useState(0);
  const [seen, setSeen] = useState<Record<string, string[]>>({});
  const [quiz, setQuiz] = useState<{ n: number; picked: number | null; right:number } | null>(null);
  const [allDials, setAllDials] = useState(fresh);
  const [ranAt, setRanAt] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<{ ok: boolean; text: string } | null>(null);
  const { done } = useLula();
  const machine = MACHINES[m];
  const { test } = machine;
  const dials = allDials[machine.id];
  const mine = seen[machine.id] ?? [];
  const part = machine.parts.find((p) => p.id === on);
  const finished = done.includes(`x:${machine.id}`);
  const passed = done.includes(`r:${machine.id}`);
  const running = ranAt !== null;

  const pick = useCallback(
    (id: string) => {
      setQuiz(null);
      setTab("parts");
      setRanAt(null);
      setOn(id);
      setSeen((s) => ((s[machine.id] ?? []).includes(id) ? s : { ...s, [machine.id]: [...(s[machine.id] ?? []), id] }));
    },
    [machine.id]
  );
  function choose(i: number) {
    setM(i);
    setOn(null);
    setQuiz(null);
    setApart(0);
    setRanAt(null);
    setVerdict(null);
  }
  function open(t: "parts" | "test") {
    setTab(t);
    setRanAt(null);
    setVerdict(null);
    if (t === "test") {
      setOn(null);
      setQuiz(null);
      setApart(0);
    }
  }
  function run() {
    setVerdict(null);
    setApart(0);
    setOn(null);
    sfx.tick();
    setRanAt(performance.now());
  }
  useEffect(() => {
    if (ranAt === null) return;
    const t = setTimeout(() => {
      const v = test.judge(dials);
      setVerdict(v);
      setRanAt(null);
      if (v.ok) {
        if (doneOnce(`r:${machine.id}`)) award("science", 20, { title: machine.name, skill: "Machine test" });
        sfx.win();
      } else sfx.wrong();
    }, test.seconds * 1000);
    return () => clearTimeout(t);
  }, [ranAt, test, dials, machine.id]);

  const q = quiz && machine.quiz[quiz.n];
  return (
    <div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Pick a machine">
        {MACHINES.map((x, i) => (
          <button key={x.id} type="button" aria-pressed={i === m} onClick={() => choose(i)} className={cn("lula-shout flex min-h-14 shrink-0 items-center gap-2 rounded-xl bg-[var(--panel)] px-5 text-xl", i === m && "bg-[var(--gold)] text-[var(--ink)]")}>
            {x.name}
            {done.includes(`x:${x.id}`) && done.includes(`r:${x.id}`) && <Check className="h-5 w-5" strokeWidth={3.5} aria-label="Finished" />}
          </button>
        ))}
      </div>
      <div className="mt-4 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        {/* Testing on a phone, the machine stays in view while you reach the dials below it. */}
        <div className={cn("lg:sticky lg:top-20 lg:self-start", tab === "test" && "max-lg:sticky max-lg:top-16 max-lg:z-10 max-lg:bg-[var(--ink)] max-lg:pb-2")}>
          <div className={cn("relative touch-pan-y overflow-hidden rounded-2xl lg:h-[34rem]", tab === "test" ? "h-[15rem] sm:h-[20rem]" : "h-[21rem] sm:h-[34rem]")} style={{ background: "radial-gradient(120% 90% at 50% 35%, #FFF3D6 0%, #FFD67A 48%, #FFB92E 100%)" }}>
            {machine.id === "rocket" && <div aria-hidden className={cn("absolute inset-0 bg-[#0A1533]", running ? "opacity-100 transition-opacity duration-[4500ms] ease-in" : "opacity-0")} />}
            <Scene id={machine.id} on={on} pick={pick} apart={apart} dials={dials} ranAt={ranAt} />
          </div>
          <label className={cn("mt-3 flex items-center gap-4 font-bold", tab === "test" && "invisible max-lg:hidden")}>
            <span className="shrink-0">Pull it apart</span>
            <input type="range" min={0} max={1} step={0.02} value={apart} onChange={(e) => setApart(Number(e.target.value))} aria-valuetext={`${Math.round(apart * 100)} percent apart`} className="h-11 w-full accent-[#FFC93C]" />
          </label>
        </div>
        <div>
          <p className="text-xl font-semibold leading-snug">{machine.line}</p>
          <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-[var(--deep)] p-1" role="group" aria-label="What to do">
            {([["parts", "What's inside", finished], ["test", "Test it", passed]] as const).map(([t, label, ok]) => (
              <button key={t} type="button" aria-pressed={tab === t} onClick={() => open(t)} className={cn("flex min-h-12 items-center justify-center gap-2 rounded-lg text-lg font-bold", tab === t ? "bg-white text-[var(--ink)]" : "text-[var(--soft)]")}>
                {label}
                {ok && <Check className="h-5 w-5" strokeWidth={3} aria-label="Done" />}
              </button>
            ))}
          </div>

          {tab === "test" ? (
            <div className="mt-5">
              <h2 className="text-2xl font-bold leading-tight">{test.goal}</h2>
              <div className="mt-5 space-y-4">
                {test.dials.map((d) => {
                  const set = (v: number) => {
                    setVerdict(null);
                    setAllDials((a) => ({ ...a, [machine.id]: { ...a[machine.id], [d.id]: v } }));
                  };
                  return "options" in d ? (
                    <fieldset key={d.id} disabled={running}>
                      <legend className="font-semibold">{d.label}</legend>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {d.options.map((o, i) => (
                          <button key={o} type="button" aria-pressed={dials[d.id] === i} onClick={() => set(i)} className={cn("min-h-12 flex-1 rounded-xl bg-[var(--panel)] px-3 font-bold disabled:opacity-60", dials[d.id] === i && "bg-[#19C3A6] text-[var(--ink)]")}>
                            {o}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  ) : (
                    <label key={d.id} className="block font-semibold">
                      <span className="flex justify-between">
                        {d.label}
                        <span className="tabular-nums text-[var(--gold)]">
                          {dials[d.id]}
                          {d.unit}
                        </span>
                      </span>
                      <input type="range" min={d.min} max={d.max} step={d.step} value={dials[d.id]} disabled={running} onChange={(e) => set(Number(e.target.value))} className="h-11 w-full accent-[#FFC93C]" />
                    </label>
                  );
                })}
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3">
                {test.read(dials).map((r) => (
                  <div key={r.label} className="rounded-xl bg-[var(--deep)] px-4 py-3">
                    <dt className="text-sm font-semibold text-[var(--soft)]">{r.label}</dt>
                    <dd className="text-xl font-extrabold tabular-nums">{r.value}</dd>
                  </div>
                ))}
              </dl>
              <button type="button" className="lula-btn mt-5" disabled={running} onClick={run}>
                {running ? "Watch…" : verdict && !verdict.ok ? "Try again" : test.go}
              </button>
              <p className="mt-4 min-h-24 text-lg font-semibold leading-snug" aria-live="polite">
                {verdict && (
                  <>
                    <span className={verdict.ok ? "text-[var(--gold)]" : "text-[#FFB3A1]"}>{verdict.ok ? "Got it. " : "Not yet. "}</span>
                    {verdict.text}
                  </>
                )}
              </p>
            </div>
          ) : (
            <>
              <ul className="mt-4 grid grid-cols-2 gap-2">
                {machine.parts.map((p) => (
                  <li key={p.id}>
                    <button type="button" aria-pressed={on === p.id} onClick={() => pick(p.id)} className={cn("min-h-12 w-full rounded-xl bg-[var(--panel)] px-3 text-left font-bold", mine.includes(p.id) && "text-[#7BE8D3]", on === p.id && "bg-[#19C3A6] text-[var(--ink)]")}>
                      {p.name}
                    </button>
                  </li>
                ))}
              </ul>
              <div className="mt-5 min-h-44" aria-live="polite">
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
                            const right = quiz.right + Number(quiz.picked===q.right);
                            if (quiz.n + 1 < machine.quiz.length) return setQuiz({ n: quiz.n + 1, picked: null, right });
                            const first = doneOnce(`x:${machine.id}`);
                            award("science",first ? 40 : 0, {title:machine.name,skill:"Machine quiz",right,of:machine.quiz.length});
                            if (first) {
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
                  <p className="text-lg text-[var(--soft)]">{finished ? (passed ? "You've finished this one. Look around any time." : "You know what's inside. Now test it.") : "Tap a piece, or pick one from the list. Drag to turn it."}</p>
                )}
              </div>
              {!quiz && !finished && (
                <button type="button" className="lula-btn mt-2" disabled={mine.length < machine.parts.length} onClick={() => setQuiz({ n: 0, picked: null, right:0 })}>
                  {mine.length < machine.parts.length ? `${mine.length} of ${machine.parts.length} pieces found` : "Two questions, 40 points"}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
