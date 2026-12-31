"use client";

// Open 20 boxes, watch 100 people do the same, then find how many it really takes.

import { useEffect, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { atLeastOne, BOX, SURE } from "@/lib/lula/wonder";
import { sfx } from "@/lib/lula/sound";

const pct = (x: number) => `${(x * 100).toFixed(1).replace(".0", "")}%`;

const roll = () => Math.random() < BOX;

function Pack({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <path d="M8 26h8l-4 12zM24 26h8l-4 12z" fill="#FF4D3D" />
      <rect x="6" y="6" width="12" height="22" rx="6" fill="#10164A" />
      <rect x="22" y="6" width="12" height="22" rx="6" fill="#10164A" />
      <rect x="15" y="12" width="10" height="7" fill="#10164A" />
    </svg>
  );
}

export function Odds({ onDone }: { onDone: () => void }) {
  const [boxes, setBoxes] = useState<(boolean | null)[]>(() => Array(20).fill(null));
  const [crowd, setCrowd] = useState<{ won: boolean[]; runs: number; wins: number } | null>(null);
  const [shown, setShown] = useState(0);
  const [n, setN] = useState(20);
  const [tried, setTried] = useState<number | null>(null);
  const left = boxes.filter((b) => b === null).length;
  const wins = boxes.filter(Boolean).length;
  const all = shown >= 100;
  const count = crowd ? crowd.won.slice(0, shown).filter(Boolean).length : 0;

  useEffect(() => {
    if (!crowd || shown >= 100) return;
    const quick = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = setTimeout(() => setShown((s) => (quick ? 100 : Math.min(100, s + 4))), quick ? 0 : 60);
    return () => clearTimeout(id);
  }, [crowd, shown]);

  function open(i: number) {
    const won = roll();
    if (won) sfx.win();
    else sfx.tick();
    setBoxes(boxes.map((b, k) => (k === i ? won : b)));
  }
  function rest() {
    const now = boxes.map((b) => b ?? roll());
    if (now.filter(Boolean).length > wins) sfx.win();
    else sfx.tick();
    setBoxes(now);
  }
  function run() {
    const won = Array.from({ length: 100 }, () => Array.from({ length: 20 }, roll).some(Boolean));
    setShown(0);
    setCrowd({ won, runs: (crowd?.runs ?? 0) + 1, wins: (crowd?.wins ?? 0) + won.filter(Boolean).length });
    sfx.tick();
    requestAnimationFrame(() => document.getElementById("crowd")?.scrollIntoView({ block: "start" }));
  }

  const chance = atLeastOne(n);
  const [X0, Y0, W, H] = [44, 12, 340, 190];
  const px = (k: number) => X0 + (k / 100) * W;
  const py = (c: number) => Y0 + (1 - c) * H;
  return (
    <div className="space-y-14">
      <section aria-labelledby="one">
        <h3 id="one" className="lula-shout text-3xl">
          One person: you
        </h3>
        <div className="mt-5 grid grid-cols-5 gap-2 sm:grid-cols-10 sm:gap-3">
          {boxes.map((b, i) =>
            b === null ? (
              <button key={i} type="button" onClick={() => open(i)} aria-label={`Open box ${i + 1}`} className="flex aspect-square items-center justify-center bg-[var(--panel)] text-3xl font-black text-[var(--gold)] shadow-[inset_0_-8px_0_rgb(0_0_0/0.25)] hover:brightness-125 active:translate-y-0.5">
                ?
              </button>
            ) : (
              <span key={i} role="img" aria-label={`Box ${i + 1}: ${b ? "gold jet pack" : "nothing"}`} className={cn("flex aspect-square items-center justify-center", b ? "lula-pop bg-[var(--gold)]" : "border-2 border-[var(--line)] text-[var(--line)]")}>
                {b ? <Pack className="h-3/4 w-3/4" /> : <X className="h-6 w-6" aria-hidden />}
              </span>
            )
          )}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-5" aria-live="polite">
          {left > 0 ? (
            <button type="button" className="lula-btn lula-btn-quiet" onClick={rest}>
              {left === 20 ? "Open all 20" : `Open the other ${left}`}
            </button>
          ) : (
            <>
              <p className="text-xl font-bold">{wins ? `You got ${wins === 1 ? "it" : `${wins} of them`}.` : "Twenty boxes, no jet pack."} But that&apos;s only one person.</p>
              {!crowd && (
                <button type="button" className="lula-btn" onClick={run}>
                  Watch 100 people try
                </button>
              )}
            </>
          )}
        </div>
      </section>

      {crowd && (
        <section aria-labelledby="crowd">
          <h3 id="crowd" className="lula-shout scroll-mt-36 text-3xl">
            100 people, 20 boxes each
          </h3>
          <div className="mt-5 grid items-center gap-8 md:grid-cols-[minmax(0,26rem)_1fr]">
            <div className="grid grid-cols-[repeat(20,minmax(0,1fr))] gap-1 sm:grid-cols-10 sm:gap-1.5" role="img" aria-label={`${count} of ${shown} people got a jet pack`}>
              {crowd.won.map((won, i) => (
                <span key={i} className="aspect-square rounded-full" style={{ background: i >= shown ? "var(--panel)" : won ? "var(--gold)" : "transparent", border: i < shown && !won ? "2px solid var(--line)" : undefined }} />
              ))}
            </div>
            <div aria-live="polite">
              <p className="lula-shout text-7xl text-[var(--gold)]">{count}</p>
              <p className="mt-1 text-xl font-bold">{all ? `got it. ${100 - count} opened 20 boxes for nothing.` : "so far"}</p>
              {all && (
                <>
                  {crowd.runs > 1 && <p className="mt-3 text-lg">Over {crowd.runs * 100} people, that&apos;s {pct(crowd.wins / (crowd.runs * 100))}.</p>}
                  <button type="button" className="lula-btn lula-btn-quiet mt-5" onClick={run}>
                    Try 100 more
                  </button>
                </>
              )}
            </div>
          </div>
        </section>
      )}

      {crowd && (all || crowd.runs > 1) && (
        <section aria-labelledby="sure">
          <h3 id="sure" className="lula-shout text-3xl">
            So how many boxes would it take?
          </h3>
          <p className="mt-3 max-w-2xl text-lg">Find the fewest boxes that make you 95% sure of getting one.</p>
          <div className="mt-5 grid items-center gap-8 lg:grid-cols-[1.3fr_1fr]">
            <svg viewBox="0 0 400 240" className="w-full bg-[var(--deep)]" role="img" aria-label={`At ${n} boxes the real chance is ${pct(chance)}. Adding 5% a box would say ${pct(Math.min(1, n * BOX))}.`}>
              {[0, 0.5, 0.95].map((c) => (
                <g key={c}>
                  <path d={`M${X0} ${py(c)}H${X0 + W}`} stroke={c === 0.95 ? "#5CF2D6" : "#4A5BD4"} strokeWidth={c === 0.95 ? 2 : 1} strokeDasharray={c === 0.95 ? "5 5" : undefined} />
                  <text x={X0 - 6} y={py(c) + 4} textAnchor="end" fontSize="12" fontWeight="700" fill="#fff">
                    {c * 100}%
                  </text>
                </g>
              ))}
              {[0, 25, 50, 75, 100].map((k) => (
                <text key={k} x={px(k)} y={Y0 + H + 18} textAnchor="middle" fontSize="12" fill="#C9D1FF">
                  {k}
                </text>
              ))}
              <text x={X0 + W / 2} y="236" textAnchor="middle" fontSize="12" fill="#C9D1FF">
                boxes opened
              </text>
              <path d={`M${px(0)} ${py(0)}L${px(20)} ${py(1)}`} stroke="#FF8A7D" strokeWidth="3" strokeDasharray="7 6" />
              <text x={px(22)} y={py(0.985) - 1} fontSize="12" fontWeight="700" fill="#FF8A7D">
                what it feels like
              </text>
              <path d={Array.from({ length: 101 }, (_, k) => `${k ? "L" : "M"}${px(k).toFixed(1)} ${py(atLeastOne(k)).toFixed(1)}`).join("")} stroke="#FFC93C" strokeWidth="4" fill="none" />
              <path d={`M${px(n)} ${py(0)}V${py(chance)}`} stroke="#fff" strokeWidth="2" />
              <circle cx={px(n)} cy={py(chance)} r="7" fill="#fff" />
            </svg>
            <div>
              <p className="text-xl font-bold">
                {n} {n === 1 ? "box" : "boxes"}: <span className="lula-shout text-5xl text-[var(--gold)]">{pct(chance)}</span>
              </p>
              <div className="mt-4 flex items-center gap-3">
                <button type="button" aria-label="One less box" className="flex h-12 w-12 shrink-0 items-center justify-center bg-[var(--panel)]" onClick={() => setN(Math.max(1, n - 1))}>
                  <Minus className="h-5 w-5" aria-hidden />
                </button>
                <input type="range" min={1} max={100} value={n} onChange={(e) => setN(Number(e.target.value))} aria-label="Boxes opened" className="h-12 min-w-0 flex-1 accent-[#FFC93C]" />
                <button type="button" aria-label="One more box" className="flex h-12 w-12 shrink-0 items-center justify-center bg-[var(--panel)]" onClick={() => setN(Math.min(100, n + 1))}>
                  <Plus className="h-5 w-5" aria-hidden />
                </button>
              </div>
              <button
                type="button"
                className="lula-btn mt-5"
                disabled={tried === SURE}
                onClick={() => {
                  setTried(n);
                  if (n === SURE) sfx.win();
                  else sfx.wrong();
                }}
              >
                That&apos;s the fewest
              </button>
              <div className="mt-4 min-h-14 text-lg font-semibold" aria-live="polite">
                {tried !== null && (tried < SURE ? `${tried} boxes gets you ${pct(atLeastOne(tried))}. You need more.` : tried > SURE ? `${tried} works, but you can do it with fewer.` : "59 boxes. If they were $2 each, that's $118, and you still might not get it.")}
              </div>
              {tried === SURE && (
                <button type="button" className="lula-btn mt-2 text-lg" onClick={onDone}>
                  So what&apos;s going on?
                </button>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
