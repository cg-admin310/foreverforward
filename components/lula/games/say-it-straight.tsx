"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { CHATS } from "@/lib/lula/content";
import { sfx } from "@/lib/lula/sound";
import type { GameProps } from "./types";

const Bubble = ({ from, children, mine }: { from?: string; children: React.ReactNode; mine?: boolean }) => (
  <div className={cn("lula-pop w-fit max-w-[85%] rounded-2xl px-4 py-2.5 text-lg leading-snug", mine ? "ml-auto rounded-br-sm bg-[#6F9BFF] text-[var(--ink)]" : "rounded-bl-sm bg-white text-[var(--ink)]")}>
    {from && <span className="block text-xs font-bold text-[#4A5677]">{from}</span>}
    {children}
  </div>
);

export default function SayItStraight({ onDone }: GameProps) {
  const [i, setI] = useState(0);
  const [sent, setSent] = useState<number | null>(null);
  const [first, setFirst] = useState<string[]>([]);
  const c = CHATS[i];
  const option = sent === null ? null : c.options[sent];
  // Same order for everyone each time, but the best reply isn't always first.
  const order = [0, 1, 2].map((n) => (n + i * 2 + 1) % 3);

  function send(n: number) {
    setSent(n);
    if (first.length === i) setFirst([...first, c.options[n].kind]);
    if (c.options[n].kind === "straight") sfx.right();
    else sfx.tick();
  }
  function next() {
    if (i + 1 < CHATS.length) {
      setI(i + 1);
      setSent(null);
      return;
    }
    const straight = first.filter((k) => k === "straight").length;
    onDone({ check: { right:straight, of:CHATS.length, mode:"First tries" }, score: straight * 100 + (first.length - straight) * 40, points: straight * 10 + (first.length - straight) * 5, note: `You said it straight the first time in ${straight} of ${CHATS.length} chats.` });
  }

  return (
    <div className="mx-auto flex min-h-full max-w-2xl flex-col justify-center px-5 py-8">
      <p className="text-sm font-semibold text-[var(--soft)]">
        Chat {i + 1} of {CHATS.length}
      </p>
      <h2 className="lula-shout mt-1 text-3xl sm:text-4xl">{c.title}</h2>
      <p className="mt-2 text-lg text-[var(--soft)]">{c.setup}</p>
      <div className="mt-6 space-y-2.5">
        {c.thread.map((m, n) => (
          <Bubble key={`${i}-${n}`} from={m.from}>
            {m.text}
          </Bubble>
        ))}
        {option && (
          <>
            <Bubble mine>{option.text}</Bubble>
            <p className="pt-1 text-center text-sm text-[var(--soft)]">{option.after}</p>
          </>
        )}
      </div>
      {option ? (
        <div className="mt-6" aria-live="polite">
          <p className="border-t-4 pt-4 text-lg leading-snug" style={{ borderColor: option.kind === "straight" ? "#FFC93C" : "#34487F" }}>
            {option.why}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            {option.kind !== "straight" && (
              <button type="button" className="lula-btn" onClick={() => setSent(null)}>
                Try another reply
              </button>
            )}
            <button type="button" className={cn("lula-btn", option.kind !== "straight" && "lula-btn-quiet")} onClick={next}>
              {i + 1 < CHATS.length ? "Next chat" : "Finish"}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-2.5">
          <p className="font-semibold">What do you send?</p>
          {order.map((n) => (
            <button key={n} type="button" onClick={() => send(n)} className="min-h-14 w-full rounded-xl border-2 border-[#6F9BFF] px-4 py-3 text-left text-lg leading-snug hover:bg-[var(--panel)]">
              {c.options[n].text}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
