"use client";

import { Volume2 } from "lucide-react";
import { say } from "@/lib/lula/little/say";

/** The week's words. Tap one to hear it. */
export function HearWords({ words }: { words: { word: string; note?: string }[] }) {
  const notes = words.some((w) => w.note);
  return (
    <ul className={notes ? "grid gap-x-8 sm:grid-cols-2" : "flex flex-wrap gap-2"}>
      {words.map((w) => (
        <li key={w.word} className={notes ? "flex items-center gap-3 border-b border-[var(--line)] py-2" : undefined}>
          <button type="button" aria-label={`Hear ${w.word}`} onClick={() => say(w.word, true)} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--deep)] px-3.5 text-xl font-bold hover:bg-[var(--line)]">
            <Volume2 className="h-4 w-4 text-[var(--gold)]" aria-hidden />{w.word}
          </button>
          {w.note && <span className="text-[var(--soft)]">{w.note}</span>}
        </li>
      ))}
    </ul>
  );
}
