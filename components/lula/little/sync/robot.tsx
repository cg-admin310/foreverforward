"use client";
import { finishSyncTask } from "@/lib/lula/little/sync-learning";

// Build a robot: pick a head, a body and a way to get around, line up the steps,
// then run them. The robot does them in order, every time. That's a program.

import dynamic from "next/dynamic";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { say } from "@/lib/lula/little/say";
import { sfx } from "@/lib/lula/sound";
import { OrFlat } from "./or-flat";
import type { Move } from "./robot-scene";
import { Line, Steps, useToy } from "./toy-kit";

const Scene = dynamic(() => import("./robot-scene"), { ssr: false });
const BEAT = 1150;
const MOST = 4;
const PARTS = [
  { name: "Head", art: <path d="M5 10a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM12 6V3M9.500 12h.01M14.500 12h.01" /> },
  { name: "Body", art: <path d="M7 5h10v14H7zM7 9 3.500 13M17 9l3.500 4M10.500 12h3" /> },
  { name: "Feet", art: <path d="M9 4v11M15 4v11M5 19c0-3 2-4 4-4v4zM15 15c2 0 4 1 4 4h-4z" /> },
];
const MOVES: { id: Move; name: string; color: string; art: React.ReactNode }[] = [
  { id: "spin", name: "Spin", color: "#8fd8f2", art: <path d="M19 12a7 7 0 1 1-2.200-5.100M19 3v4.500h-4.500" /> },
  { id: "jump", name: "Jump", color: "#a7dc8a", art: <path d="M12 16V4M7.500 8.500 12 4l4.500 4.500M6 20h12" /> },
  { id: "wave", name: "Wave", color: "#ffb92e", art: <path d="M8 20c-3-3-4-6-4-8M8 11V6M11 11V4M14 11V5M17 12V8M8 11c-2 0-2 3 0 6s7 3 9-1v-4" /> },
  { id: "dance", name: "Dance", color: "#ffb0a0", art: <path d="M9 18V6l10-2v12M9 18a2.500 2 0 1 1-5 0 2.500 2 0 0 1 5 0zM19 16a2.500 2 0 1 1-5 0 2.500 2 0 0 1 5 0z" /> },
];
const icon = (art: React.ReactNode) => (
  <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round">
    {art}
  </svg>
);

export function Robot({ flat }: { flat: React.ReactNode }) {
  const { can, calm, awake, boxRef, onReady, later, forget } = useToy();
  const [on, setOn] = useState([0, 1, 2]);
  const [code, setCode] = useState<Move[]>([]);
  const [run, setRun] = useState(0);
  const [now, setNow] = useState<number | null>(null);
  const [ran, setRan] = useState(false);
  const [touched, setTouched] = useState(false);
  if (can === false) return flat;
  const busy = now !== null;
  const swap = (i: number) => {
    setOn(on.map((v, k) => (k === i ? (v + 1) % 3 : v)));
    setTouched(true);
    sfx.tick();
  };
  const go = () => {
    if (!code.length || busy) return;
    forget();
    setRun(run + 1);
    setRan(false);
    code.forEach((_, i) =>
      later(calm ? 0 : i * BEAT, () => {
        setNow(i);
        sfx.tick();
      })
    );
    later(calm ? 600 : code.length * BEAT, () => {
      setNow(null);
      setRan(true);
      finishSyncTask("robot","3D");
      sfx.win();
      say("It did every step, in order. You just wrote a program!");
    });
  };
  return (
    <div ref={boxRef} className="toy toy-robot">
      <Steps names={["Build it", "Code it", "Run it"]} at={busy || ran ? 2 : touched || code.length ? 1 : 0} done={ran} />
      <div className="relative h-[19rem] sm:h-[25rem]">
        <OrFlat flat={flat}>{can && <Scene on={on} code={code} run={run} still={calm} awake={awake} onReady={onReady} />}</OrFlat>
        <div className="bot-swaps">
          {PARTS.map((p, i) => (
            <button key={p.name} type="button" onClick={() => swap(i)} disabled={busy} aria-label={`Swap the ${p.name.toLowerCase()}. Now showing number ${on[i] + 1} of 3`}>
              {icon(p.art)}
              {p.name}
            </button>
          ))}
        </div>
      </div>
      <div className="bot-code">
        <div className="flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Add a step">
          {MOVES.map((m) => (
            <button
              key={m.id}
              type="button"
              className="bot-move"
              style={{ background: m.color }}
              disabled={busy || code.length === MOST}
              onClick={() => {
                setCode([...code, m.id]);
                setRan(false);
                sfx.right();
              }}
            >
              {icon(m.art)}
              {m.name}
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <ol className="flex gap-2" aria-label="Your code">
            {Array.from({ length: MOST }, (_, i) => {
              const m = MOVES.find((x) => x.id === code[i]);
              return (
                <li key={i} className={cn("bot-slot", m && "is-full", now === i && "is-now")} style={m && { background: m.color }}>
                  {m ? (
                    <button type="button" disabled={busy} aria-label={`Step ${i + 1}: ${m.name}. Tap to take it out`} onClick={() => (setCode(code.filter((_, k) => k !== i)), setRan(false), sfx.tick())}>
                      {icon(m.art)}
                    </button>
                  ) : (
                    <span aria-hidden>{i + 1}</span>
                  )}
                </li>
              );
            })}
          </ol>
          <button type="button" className="little-btn little-btn-gold !min-h-[52px] !px-6 text-lg" disabled={!code.length || busy} onClick={go}>
            Run the code
          </button>
        </div>
      </div>
      <Line>
        {busy
          ? `Step ${now + 1}: ${MOVES.find((m) => m.id === code[now])?.name.toLowerCase()}!`
          : ran
            ? "It did every step, in order. That's a program! Change it and run it again."
            : code.length
              ? code.length === MOST
                ? "Your code is full. Run it!"
                : "Add another step, or run it now."
              : touched
                ? "Looking good. Now tell it what to do. Tap a step!"
                : "Swap the head, body and feet until it's yours."}
      </Line>
    </div>
  );
}
