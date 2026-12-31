"use client";

import { useState } from "react";
import { Undo2, Wrench } from "lucide-react";
import { BASE, PARTS, WORD_JOBS } from "@/lib/lula/little/deck/words";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";
import { GameFrame, Listen, Oops, useLevel, Won, type Level } from "./frame";

export function WordWorks() {
  const l = useLevel("word-works");
  return (
    <GameFrame l={l} names={WORD_JOBS.map((j) => `Build a word that means “${j.means}”`)}>
      <Bench l={l} />
    </GameFrame>
  );
}
// The same tray every time for a level, but never with the answer sitting first.
const tray = (i: number) => {
  const j = WORD_JOBS[i];
  return [...j.word, ...j.extra].sort((a, b) => ((a.charCodeAt(0) * 7 + a.length * 5 + i) % 11) - ((b.charCodeAt(0) * 7 + b.length * 5 + i) % 11) || a.localeCompare(b));
};
function Bench({ l }: { l: Level }) {
  const j = WORD_JOBS[l.at];
  const [put, setPut] = useState<string[]>([]);
  const [no, setNo] = useState<string | null>(null);
  const word = put.join("");
  const add = (p: string) => (sfx.snap(), setPut([...put, p]), setNo(null));
  const off = (p: string) => (sfx.off(), setPut(put.filter((x) => x !== p)), setNo(null));
  function test() {
    if (word === j.word.join("")) return l.win();
    sfx.wrong();
    const extra = put.find((p) => !j.word.includes(p));
    setNo(extra ? `“${extra}” means ${PARTS[extra]}. Does this word need that?` : put.length < j.word.length ? "Good parts so far. Something's missing." : "Those are the right parts. Try them in a different order.");
  }
  return (
    <div>
      <div className="flex min-h-36 flex-wrap items-center gap-2 rounded-3xl bg-[#0a1230] p-5 ring-2 ring-[#2b3b70]" aria-live="polite">
        {put.length === 0 && <p className="text-lg text-[#cfd8f5]">Tap parts to snap them together here.</p>}
        {put.map((p, i) => (
          <button key={p} type="button" disabled={l.won} aria-label={`Take off ${p}`} onClick={() => off(p)} className={cn("lula-pop bg-[var(--c)] px-5 py-3 text-center text-[#101d38]", i === 0 ? "rounded-l-2xl" : "-ml-2 border-l-4 border-dashed border-[#101d38]/40", i === put.length - 1 && "rounded-r-2xl")}>
            <span className="block font-[family-name:var(--font-pop)] text-4xl font-bold sm:text-6xl">{p}</span>
            <span className="block text-base font-semibold">{PARTS[p]}</span>
          </button>
        ))}
        {word && <span className="ml-auto"><Listen text={word} label={`Hear ${word}`} /></span>}
      </div>
      {!l.won && (
        <>
          <ul className="mt-5 flex flex-wrap gap-3">
            {tray(l.at).map((p) => (
              <li key={p}>
                <button type="button" disabled={put.includes(p)} onClick={() => add(p)} className="min-h-20 min-w-32 rounded-2xl bg-[#d9e2ff] px-5 py-3 text-[#101d38] shadow-[0_5px_0_#8fa3e6] transition-transform hover:-translate-y-0.5 active:translate-y-1 disabled:opacity-25">
                  <span className="block text-3xl font-bold">{p}</span>
                  <span className="block text-base font-semibold">{PARTS[p]}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" className="deck-btn" disabled={put.length < 2} onClick={test}><Wrench className="h-5 w-5" aria-hidden /> Test my word</button>
            <button type="button" className="deck-btn deck-btn-line" disabled={!put.length} onClick={() => off(put.at(-1)!)}><Undo2 className="h-5 w-5" aria-hidden /> Take one off</button>
          </div>
        </>
      )}
      <div className="mt-5" aria-live="polite">
        {no && <Oops>{no}</Oops>}
        {l.won && <Won l={l} title={`${word[0].toUpperCase()}${word.slice(1)}. It works!`}>{j.word.map((p) => (PARTS[p] === BASE ? `“${p}” is the ${BASE}` : `“${p}” means ${PARTS[p]}`)).join(", and ")}. {j.use}</Won>}
      </div>
    </div>
  );
}
