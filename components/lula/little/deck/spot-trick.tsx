"use client";

import { useState } from "react";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { TRICKS } from "@/lib/lula/little/deck/tricks";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";
import { GameFrame, Listen, Oops, useLevel, Won, type Level } from "./frame";

export function SpotTrick() {
  const l = useLevel("spot-the-trick");
  return (
    <GameFrame l={l} names={TRICKS.map((t) => t.name)}>
      <Case l={l} />
    </GameFrame>
  );
}

function Case({ l }: { l: Level }) {
  const c = TRICKS[l.at];
  const clues = c.lines.filter((x) => x.why).length;
  const [called, setCalled] = useState(false);
  const [found, setFound] = useState<number[]>([]);
  const [said, setSaid] = useState<{ bad: boolean; text: string } | null>(null);
  function call(trick: boolean) {
    if (trick !== c.trick) {
      sfx.wrong();
      return setSaid({ bad: true, text: c.trick ? "Look again. Is anybody rushing you, or asking for something private?" : "Look again. Does it ask for anything private? Does it rush you? Could you check it another way?" });
    }
    setCalled(true);
    setSaid(null);
    if (c.trick) sfx.right();
    else l.win();
  }
  function tap(i: number) {
    if (!called || l.won || found.includes(i)) return;
    const { why } = c.lines[i];
    if (!why) return setSaid({ bad: true, text: "That part is okay by itself. Keep looking." });
    sfx.right();
    const next = [...found, i];
    setFound(next);
    setSaid({ bad: false, text: why });
    if (next.length === clues) l.win();
  }
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_1.1fr]">
      <div className="mx-auto w-full max-w-md rounded-[2.4rem] bg-[#05091c] p-3 ring-2 ring-[#3a4c8c]">
        <div className="rounded-[1.8rem] bg-[#eef2ff] p-4 text-[#101d38]">
          <div className="flex items-center gap-3 border-b-2 border-[#cbd5f5] pb-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#101d38] text-xl font-bold !text-white" aria-hidden>{c.who[0].toUpperCase()}</span>
            <p className="flex-1 leading-tight"><strong className="block text-lg">{c.who}</strong><span className="text-base">{c.where}</span></p>
            <Listen text={`${c.where}, from ${c.who}. ${c.lines.map((x) => x.t).join(" ")}`} />
          </div>
          <ul className="grid gap-2 py-4">
            {c.lines.map((x, i) => (
              <li key={x.t}>
                {called && c.trick ? (
                  <button type="button" onClick={() => tap(i)} aria-pressed={found.includes(i)} className={cn("trick-line", found.includes(i) && "is-found")}>{x.t}</button>
                ) : (
                  <p className="trick-line">{x.t}</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div aria-live="polite">
        {!called && (
          <>
            <p className="text-2xl font-semibold">What do you think?</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" className="deck-btn" onClick={() => call(true)}><ShieldAlert className="h-6 w-6" aria-hidden /> It&apos;s a trick</button>
              <button type="button" className="deck-btn deck-btn-line" onClick={() => call(false)}><ShieldCheck className="h-6 w-6" aria-hidden /> It&apos;s fine</button>
            </div>
          </>
        )}
        {called && c.trick && !l.won && <p className="text-2xl font-semibold">Yes, a trick. Tap the {clues === 1 ? "part" : `${clues} parts`} that gave it away. <span className="text-[var(--c)]">{found.length} of {clues}</span></p>}
        {said && <div className="mt-5">{said.bad ? <Oops>{said.text}</Oops> : <p className="lula-pop rounded-2xl bg-[#22316a] px-5 py-4 text-lg font-semibold">{said.text}</p>}</div>}
        {l.won && <div className="mt-5"><Won l={l} title={c.trick ? "They didn't get you!" : "Right, this one is fine"}><strong>What to do:</strong> {c.move}</Won></div>}
      </div>
    </div>
  );
}
