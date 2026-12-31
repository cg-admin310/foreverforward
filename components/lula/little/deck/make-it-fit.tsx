"use client";

import { useState } from "react";
import { CalendarCheck, Check, RotateCcw, X } from "lucide-react";
import { broken, clock, DAYS, fits, type Plan, type Rule } from "@/lib/lula/little/deck/fit";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";
import { GameFrame, Listen, Oops, useLevel, Won, type Level } from "./frame";

export function MakeItFit() {
  const l = useLevel("make-it-fit");
  return (
    <GameFrame l={l} names={DAYS.map((d) => d.name)}>
      <Afternoon l={l} />
    </GameFrame>
  );
}
const long = (n: number) => (n === 1 ? "30 minutes" : n % 2 ? `${(n - 1) / 2} and a half hours`.replace("1 and a half hours", "an hour and a half") : n === 2 ? "1 hour" : `${n / 2} hours`);
const ROW = 58;
function Afternoon({ l }: { l: Level }) {
  const d = DAYS[l.at];
  const [plan, setPlan] = useState<Plan>({});
  const [hold, setHold] = useState<string | null>(null);
  const [bad, setBad] = useState<Rule[] | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const all = d.tasks.every((t) => t.id in plan);
  const held = d.tasks.find((t) => t.id === hold);
  const lift = (id: string) => {
    if (l.won) return;
    sfx.off();
    setPlan(Object.fromEntries(Object.entries(plan).filter(([k]) => k !== id)));
    setHold(id);
    setBad(null);
    setNote(null);
  };
  function drop(at: number) {
    if (!held) return setNote("Pick something from your list first. Then tap the time it starts.");
    if (!fits(d, plan, held.id, at)) {
      sfx.wrong();
      return setNote(`${held.name} takes ${long(held.len)}. There isn't enough room at ${clock(d, at)}.`);
    }
    sfx.snap();
    setPlan({ ...plan, [held.id]: at });
    setHold(null);
    setNote(null);
    setBad(null);
  }
  function check() {
    const b = broken(d, plan);
    setBad(b);
    if (b.length) sfx.wrong();
    else l.win();
  }
  const block = "absolute inset-x-1 flex items-center justify-between gap-3 rounded-xl px-4 text-left text-[#101d38]";
  const place = (at: number, len: number) => ({ top: at * ROW + 3, height: len * ROW - 6 });
  return (
    <div className="grid items-start gap-x-7 gap-y-5 lg:grid-cols-2 lg:grid-rows-[auto_1fr]">
      <div className="flex rounded-3xl bg-[#0a1230] p-4 ring-2 ring-[#2b3b70] max-lg:order-2 lg:row-span-2">
        <div aria-hidden className="w-16 shrink-0">
          {Array.from({ length: d.slots }, (_, i) => <p key={i} style={{ height: ROW }} className="pt-0.5 text-lg font-bold tabular-nums text-[#cfd8f5]">{clock(d, i)}</p>)}
        </div>
        <div className="relative flex-1" style={{ height: d.slots * ROW }}>
          {Array.from({ length: d.slots }, (_, i) => <button key={i} type="button" disabled={l.won} aria-label={`Start at ${clock(d, i)}`} onClick={() => drop(i)} style={{ top: i * ROW, height: ROW }} className={cn("absolute inset-x-0 border-t-2 border-[#2b3b70]", held && fits(d, plan, held.id, i) && "bg-[var(--c)]/20 hover:bg-[var(--c)]/50")} />)}
          {d.set.map((s) => <p key={s.name} className={cn(block, "bg-[#cfd8f5] font-bold")} style={place(s.at, s.len)}>{s.name}<span className="text-base font-semibold">set</span></p>)}
          {d.tasks.filter((t) => t.id in plan).map((t) => (
            <button key={t.id} type="button" onClick={() => lift(t.id)} aria-label={`${t.name}, ${clock(d, plan[t.id])}. Tap to move it.`} className={cn(block, "lula-pop text-lg font-bold")} style={{ ...place(plan[t.id], t.len), background: t.color }}>
              {t.name}<span className="text-base font-semibold">{clock(d, plan[t.id])} to {clock(d, plan[t.id] + t.len)}</span>
            </button>
          ))}
        </div>
      </div>
      {/* On a phone the list stays in reach while the day scrolls under it. */}
      <div className="min-w-0 max-lg:sticky max-lg:top-16 max-lg:z-10 max-lg:-mx-4 max-lg:bg-[#0e1838] max-lg:px-4 max-lg:py-2">
        <h3 className="text-2xl">Your list</h3>
        <ul className="mt-2 flex gap-3 max-lg:-mx-4 max-lg:overflow-x-auto max-lg:px-4 max-lg:py-2 lg:flex-wrap">
          {d.tasks.filter((t) => !(t.id in plan)).map((t) => (
            <li key={t.id} className="shrink-0">
              <button type="button" aria-pressed={hold === t.id} onClick={() => (sfx.tick(), setHold(hold === t.id ? null : t.id), setNote(null))} className={cn("min-h-16 rounded-2xl px-5 py-2.5 text-left text-lg font-bold text-[#101d38]", hold === t.id && "-translate-y-1 outline-4 outline-offset-2 outline-white")} style={{ background: t.color }}>
                {t.name}<span className="block text-base font-semibold">{long(t.len)}</span>
              </button>
            </li>
          ))}
          {all && <li className="text-lg font-semibold text-[#cfd8f5]">Everything has a time. Tap a block to move it.</li>}
        </ul>
        <div aria-live="polite">{note && <div className="mt-2"><Oops>{note}</Oops></div>}</div>
      </div>
      <div className="max-lg:order-3">
        <div className="flex items-center gap-3"><h3 className="text-2xl">The rules</h3><Listen text={d.rules.map((r) => r.says).join(" ")} label="Read the rules to me" /></div>
        <ul className="mt-3 grid gap-2">
          {d.rules.map((r) => {
            const no = bad?.includes(r);
            return <li key={r.says} className={cn("flex items-start gap-2.5 rounded-xl bg-[#1a2752] px-4 py-3 text-lg", no && "bg-[#5a2b38]")}>{bad && (no ? <X className="mt-1 h-5 w-5 shrink-0" strokeWidth={3.5} aria-label="Not yet" /> : <Check className="mt-1 h-5 w-5 shrink-0 text-[var(--c)]" strokeWidth={3.5} aria-label="Done" />)}{r.says}</li>;
          })}
        </ul>
        {!l.won && (
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" className="deck-btn" disabled={!all} onClick={check}><CalendarCheck className="h-5 w-5" aria-hidden /> Check my plan</button>
            <button type="button" className="deck-btn deck-btn-line" disabled={!Object.keys(plan).length} onClick={() => (sfx.off(), setPlan({}), setBad(null), setNote(null))}><RotateCcw className="h-5 w-5" aria-hidden /> Start over</button>
          </div>
        )}
        <div className="mt-5" aria-live="polite">
          {!!bad?.length && !note && <Oops>So close. Look at the {bad.length === 1 ? "rule" : "rules"} with an X, then move a block.</Oops>}
          {l.won && <Won l={l} title="It all fits!">You planned the whole afternoon, and nothing got left out. Try it with your own day.</Won>}
        </div>
      </div>
    </div>
  );
}
