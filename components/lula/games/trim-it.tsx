"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { DRAFTS, said, words } from "@/lib/lula/games/trim-it";
import { sfx } from "@/lib/lula/sound";
import type { GameProps } from "./types";

export default function TrimIt({ onDone }: GameProps) {
  const [n, setN] = useState(0);
  const d = DRAFTS[n];
  const [cut, setCut] = useState<boolean[]>(() => d.bits.map(() => false));
  const [sent, setSent] = useState<"yes" | "long" | "lost" | null>(null);
  const [misses, setMisses] = useState(0);
  const got = useRef(0);
  const text = said(d, cut);
  const now = words(text);
  const lost = d.bits.filter((b, i) => cut[i] && b.need);

  function tap(i: number) {
    if (sent === "yes") return;
    if (cut[i]) sfx.off();
    else sfx.snap();
    setCut(cut.map((c, k) => (k === i ? !c : c)));
    setSent(null);
  }
  function send() {
    if (lost.length || now > d.limit) {
      sfx.wrong();
      setMisses(misses + 1);
      return setSent(lost.length ? "lost" : "long");
    }
    sfx.win();
    got.current += Math.max(4, 10 - misses * 2);
    setSent("yes");
  }
  function next() {
    if (n + 1 === DRAFTS.length) return onDone({ score: got.current, points: got.current, note: "Six messages, a lot fewer words, and nothing lost." });
    setN(n + 1);
    setCut(DRAFTS[n + 1].bits.map(() => false));
    setSent(null);
    setMisses(0);
  }
  return (
    <div className="mx-auto flex min-h-full max-w-4xl flex-col justify-center px-4 py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h2 className="lula-shout text-3xl sm:text-4xl">{d.from}</h2>
        <p className="font-semibold text-[var(--soft)]">{n + 1} of {DRAFTS.length}</p>
      </div>
      <div className="mt-5 rounded-3xl bg-[#FFF6DC] p-5 text-[var(--ink)] sm:p-7">
        <div className="flex flex-wrap gap-x-2 gap-y-3">
          {d.bits.map((b, i) => (
            <button key={i} type="button" aria-pressed={cut[i]} onClick={() => tap(i)} className={cn("min-h-12 rounded-lg px-3 py-1.5 text-left text-xl font-semibold transition-colors sm:text-2xl", cut[i] ? (b.to ? "bg-[#19C3A6]" : "bg-[#0F1E45]/10 text-[#0F1E45]/60 line-through decoration-2") : "bg-white shadow-[0_2px_0_#d9c08f] hover:bg-[#FFE9A8]")}>
              {cut[i] && b.to ? b.to : b.t}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-5">
        <div className="flex items-baseline justify-between font-bold"><span>{now} words</span><span className="text-[var(--gold)]">Get to {d.limit}</span></div>
        <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-[var(--panel)]"><div className="h-full rounded-full transition-[width]" style={{ width: `${Math.min(100, (100 * now) / words(said(d, d.bits.map(() => false))))}%`, background: now > d.limit ? "#FF6B4A" : "#19C3A6" }} /></div>
      </div>
      <p className="mt-5 text-lg"><span className="font-bold text-[var(--soft)]">How it reads now: </span>{text || "Nothing left."}</p>
      <div className="mt-5 flex min-h-20 flex-wrap items-center gap-x-5 gap-y-3">
        <button type="button" className="lula-btn min-w-32" onClick={sent === "yes" ? next : send}>{sent === "yes" ? (n + 1 === DRAFTS.length ? "Finish" : "Next one") : "Send it"}</button>
        <p aria-live="polite" className={cn("min-w-0 flex-1 basis-64 text-lg font-semibold", sent === "yes" && "text-[var(--gold)]")}>
          {sent === "yes" ? "Sent. Short, clear, and it still says everything that matters." : sent === "lost" ? lost[0].need : sent === "long" ? "Still too long. What could you lose without anybody missing it?" : "Tap a piece to cut it. Some pieces get shorter instead. Tap again to put it back."}
        </p>
      </div>
    </div>
  );
}
