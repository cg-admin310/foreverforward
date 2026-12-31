"use client";

// Three tests with beans in a jar: turn them, take the light away, tip the jar.
// Each one rules something out.

import { useEffect, useState } from "react";
import { say } from "@/lib/lula/little/say";
import { sfx } from "@/lib/lula/sound";
import { SayButton } from "@/components/lula/little/say-button";

const TESTS = [
  { title: "Test 1. Does it matter how you plant it?", line: "Tap the beans to turn them any way you like. Then add water.", go: "Add water", saw: "You turned them every which way, and the roots still went down. So nobody has to plant it right." },
  { title: "Test 2. Can it see the light?", line: "Put the jar in a dark box. No light at all.", go: "Shut the box", saw: "It was pitch dark, and the roots still went down. So it isn't the light." },
  { title: "Test 3. What if down moves?", line: "These have started to grow. Now tip the whole jar on its side!", go: "Tip the jar", saw: "The jar tipped, so down moved. The roots felt it, and turned to follow!" },
];
const LOOK = ["Down", "Up", "All over"];
const WAY = ["right", "down", "left", "up"];
const XS = [75, 150, 225];
const D = Math.PI / 2;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** A root or a stem: starts where the bean points, and bends toward `want`. Later parts can want somewhere else. */
function bend(x: number, y: number, start: number, len: number, want: (s: number) => number) {
  let a = start;
  const pts: [number, number][] = [[x, y]];
  for (let s = 0; s < len; s += 3) {
    a += wrap(want(s) - a + 0.02) * 0.17;
    x += Math.cos(a) * 3;
    y += Math.sin(a) * 3;
    pts.push([x, y]);
  }
  return { pts, a };
}
const line = (p: [number, number][]) => p.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

function Bean({ x, turn, g, tip }: { x: number; turn: number; g: number; tip: boolean }) {
  const a = turn * D;
  // In a tipped jar, down is off to its own right.
  const split = 40;
  const long = tip ? split + 45 * g : 78 * g;
  const root = bend(x + Math.cos(a) * 11, 100 + Math.sin(a) * 11, a, long, (s) => (tip && s > split ? 0 : D));
  const stem = bend(x - Math.cos(a) * 9, 100 - Math.sin(a) * 9, a + Math.PI, long, (s) => (tip && s > split ? Math.PI : -D));
  const [lx, ly] = stem.pts.at(-1)!;
  const leaf = Math.max(0, Math.min(1, (long - 30) / 30));
  return (
    <g>
      <path d={line(root.pts)} stroke="#FFFDF5" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={line(stem.pts)} stroke="#5E9E4A" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {leaf > 0 && (
        <g transform={`translate(${lx} ${ly}) rotate(${(stem.a * 180) / Math.PI + 90}) scale(${leaf})`}>
          <ellipse cx="-9" cy="-3" rx="11" ry="6" transform="rotate(24 -9 -3)" fill="#83B85C" />
          <ellipse cx="9" cy="-3" rx="11" ry="6" transform="rotate(-24 9 -3)" fill="#6BA648" />
        </g>
      )}
      <g transform={`translate(${x} 100) rotate(${turn * 90})`}>
        <ellipse rx="17" ry="11" fill="#8A4B32" />
        <path d="M-9 -4q8 -5 16 -1" stroke="#B87355" strokeWidth="3" fill="none" strokeLinecap="round" />
        <circle cx="12" r="3.6" fill="#FFFDF5" />
      </g>
    </g>
  );
}

export function Seeds({ onDone }: { onDone: () => void }) {
  const [t, setT] = useState(0);
  const [turns, setTurns] = useState([0, 3, 2]);
  const [phase, setPhase] = useState<"set" | "growing" | "grown">("set");
  const [g, setG] = useState(0);
  const [saw, setSaw] = useState<number | null>(null);
  const test = TESTS[t];
  const tip = t === 2;
  const dark = t === 1 && phase !== "set";

  useEffect(() => {
    if (phase !== "growing") return;
    const slow = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 3200;
    let from = 0;
    let frame = requestAnimationFrame(function step(now) {
      from ||= now;
      const k = Math.min(1, (now - from) / slow);
      setG(k);
      if (k < 1) frame = requestAnimationFrame(step);
      else {
        setPhase("grown");
        say("Look at the white roots. Which way did they go?");
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  function next() {
    if (t === 2) return onDone();
    sfx.tick();
    setT(t + 1);
    setTurns(t === 0 ? [3, 1, 0] : [1, 1, 1]);
    setPhase("set");
    setG(0);
    setSaw(null);
    say(`${TESTS[t + 1].title} ${TESTS[t + 1].line}`);
  }

  const tipped = tip ? (phase === "set" ? 0 : Math.min(1, g * 4) * 90) : 0;
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-10">
      <div className="little-card relative mx-auto w-full max-w-lg overflow-hidden transition-colors duration-500 lg:max-w-none" style={{ background: dark ? "#1B2148" : "#BFE6EE" }}>
        <svg viewBox="-170 -170 340 340" className="block w-full" role="img" aria-label={phase === "set" ? "Three beans in a jar, held up by a wet paper towel" : tip ? "The jar is on its side. The roots have turned to point at the ground." : `Three beans growing${dark ? " in the dark" : ""}. Every root bends down and every stem bends up.`}>
          {!dark && <circle cx="128" cy="-130" r="24" fill="#F6BC3B" />}
          <rect x="-170" y="146" width="340" height="24" fill={dark ? "#10143A" : "#C98A4B"} />
          <g transform={`rotate(${tipped})`}>
            <g transform="translate(-150 -100)">
              <rect x="-2" y="0" width="304" height="200" rx="22" fill={dark ? "#5C648F" : "#F1F8FA"} />
              <rect x="10" y="12" width="280" height="176" rx="14" fill={dark ? "#474E78" : "#D5B98A"} />
              {XS.map((x, i) => (
                <Bean key={x} x={x} turn={turns[i]} g={phase === "set" ? 0 : g} tip={tip} />
              ))}
              <path d="M22 26v130" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity={dark ? 0.15 : 0.6} />
              <rect x="-6" y="-14" width="312" height="18" rx="6" fill="#D9503F" />
            </g>
          </g>
        </svg>
        {t === 0 && phase === "set" && (
          <div className="absolute inset-0">
            {XS.map((x, i) => (
              <button
                key={x}
                type="button"
                className="absolute h-[22%] w-[21%] -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-dashed border-[#24315E]/50 hover:border-[#24315E]"
                style={{ left: `${((x + 20) / 340) * 100}%`, top: "50%" }}
                aria-label={`Bean ${i + 1}. Its white dot points ${WAY[turns[i]]}. Turn it.`}
                onClick={() => {
                  sfx.tick();
                  setTurns(turns.map((v, k) => (k === i ? (v + 1) % 4 : v)));
                }}
              />
            ))}
          </div>
        )}
      </div>

      <div>
        <div className="flex items-start gap-3">
          <h3 className="flex-1 text-2xl font-bold sm:text-3xl">{test.title}</h3>
          <SayButton text={phase === "grown" ? (saw === 0 ? test.saw : "Look at the white roots. Which way did they go? Down, up, or all over?") : `${test.title} ${test.line}`} label="Hear it" />
        </div>
        {phase !== "grown" ? (
          <>
            <p className="mt-3 text-xl leading-snug">{test.line}</p>
            <button type="button" className="little-btn mt-6" disabled={phase === "growing"} onClick={() => (sfx.tick(), setPhase("growing"))}>
              {phase === "growing" ? "Watch!" : test.go}
            </button>
          </>
        ) : (
          <>
            <p className="mt-3 text-xl leading-snug">Look at the white roots. Which way did they go?</p>
            <div className="mt-4 flex flex-wrap gap-3">
              {LOOK.map((l, i) => (
                <button
                  key={l}
                  type="button"
                  disabled={saw === 0}
                  className="little-btn little-btn-plain"
                  style={saw === 0 && i === 0 ? { background: "#A5CF78", opacity: 1 } : undefined}
                  onClick={() => {
                    setSaw(i);
                    if (i === 0) sfx.right();
                    else sfx.wrong();
                    say(i === 0 ? test.saw : "Look again. Find the white parts, and point your finger along them.");
                  }}
                >
                  {l}
                </button>
              ))}
            </div>
            <p className="mt-5 text-xl font-bold leading-snug" aria-live="polite">
              {saw !== null && (saw === 0 ? test.saw : "Look again. Find the white parts, and point your finger along them.")}
            </p>
            {saw === 0 && (
              <button type="button" className="little-btn mt-6" onClick={next}>
                {t === 2 ? "So how does it know?" : "Next test"}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
