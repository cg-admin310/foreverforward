"use client";

// The hands-on part of each lesson.

import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { Evidence as EvidenceData } from "@/lib/lula/academy";
import { sfx } from "@/lib/lula/sound";

interface LabProps {
  onDone: () => void;
}
/* Sorting rocks from crystals. Two features: shine and weight. */
type Rock = { s: number; w: number; gem: boolean };
const POOL: Rock[] = [
  { s: 92, w: 36, gem: true }, { s: 86, w: 42, gem: true }, { s: 78, w: 30, gem: true }, { s: 36, w: 38, gem: true }, { s: 20, w: 42, gem: true }, { s: 54, w: 34, gem: true },
  { s: 10, w: 62, gem: false }, { s: 20, w: 58, gem: false }, { s: 14, w: 70, gem: false }, { s: 80, w: 60, gem: false }, { s: 92, w: 66, gem: false }, { s: 56, w: 62, gem: false },
];
const TESTS: Rock[] = [
  { s: 90, w: 40, gem: true }, { s: 72, w: 38, gem: true }, { s: 30, w: 44, gem: true }, { s: 12, w: 40, gem: true }, { s: 46, w: 42, gem: true },
  { s: 16, w: 60, gem: false }, { s: 8, w: 56, gem: false }, { s: 88, w: 60, gem: false }, { s: 74, w: 57, gem: false }, { s: 62, w: 64, gem: false },
];
/** Nearest example wins. It's one of the simplest real ways a machine learns. */
const guess = (r: Rock, from: Rock[]) => [...from].sort((a, b) => Math.hypot(a.s - r.s, a.w - r.w) - Math.hypot(b.s - r.s, b.w - r.w))[0].gem;
function Stone({ r }: { r: Rock }) {
  const size = 14 + r.w * 0.48;
  return (
    <svg viewBox="0 0 60 60" className="h-14 w-14" aria-hidden>
      <polygon points="30,4 54,20 48,50 14,54 6,22" transform={`translate(30 30) scale(${size / 46}) translate(-30 -30)`} fill={`hsl(${r.gem ? 185 : 22} ${20 + r.s * 0.6}% ${34 + r.s * 0.36}%)`} />
      {r.s > 55 && <path d="M22 16l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#fff" />}
    </svg>
  );
}
function Sorter({ onDone }: LabProps) {
  const [mine, setMine] = useState<number[]>([]);
  const [score, setScore] = useState<{ right: number; missed: Rock[] } | null>(null);
  const [best, setBest] = useState(0);
  const picked = mine.map((i) => POOL[i]);
  const both = picked.some((r) => r.gem) && picked.some((r) => !r.gem);
  return (
    <div>
      <p className="text-lg leading-relaxed">Pick 6 examples to teach your sorter. Then it gets 10 stones it has never seen. Each one shows its shine and its weight.</p>
      <div className="mt-5 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
        {POOL.map((r, i) => {
          const on = mine.includes(i);
          return (
            <button key={i} type="button" aria-pressed={on} disabled={!on && mine.length >= 6} onClick={() => (setMine(on ? mine.filter((x) => x !== i) : [...mine, i]), setScore(null))} className={cn("flex flex-col items-center rounded-xl border-4 border-transparent bg-[var(--panel)] p-2 text-sm font-semibold disabled:opacity-50", on && "border-[var(--gold)]")}>
              <Stone r={r} />
              <span className="font-bold">{r.gem ? "Crystal" : "Rock"}</span>
              <span className="text-[var(--soft)]">
                {r.s} / {r.w}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button
          type="button"
          className="lula-btn"
          disabled={mine.length < 6 || !both}
          onClick={() => {
            const missed = TESTS.filter((t) => guess(t, picked) !== t.gem);
            const right = TESTS.length - missed.length;
            setScore({ right, missed });
            setBest(Math.max(best, right));
            (right >= 9 ? sfx.win : sfx.tick)();
            if (right >= 9) onDone();
          }}
        >
          Train and test
        </button>
        <span className="font-semibold text-[var(--soft)]">{mine.length < 6 ? `${mine.length} of 6 picked` : both ? "Ready" : "It needs some of each kind"}</span>
      </div>
      {score && (
        <div className="mt-5 rounded-xl bg-white p-5 text-[var(--ink)]" aria-live="polite">
          <p className="text-2xl font-extrabold">
            {score.right} of 10 right. That&apos;s {score.right * 10}%.
          </p>
          {score.missed.length > 0 && (
            <>
              <p className="mt-2">It got these wrong:</p>
              <ul className="mt-2 flex flex-wrap gap-3">
                {score.missed.map((r, i) => (
                  <li key={i} className="flex flex-col items-center text-sm font-semibold">
                    <Stone r={r} />
                    {r.gem ? "Crystal" : "Rock"}, {r.s} / {r.w}
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="mt-3 text-lg">{score.right >= 9 ? "You taught it well. You gave it the tricky ones, too." : "Look at what it missed. Which examples would teach it about those? Get to 9."}</p>
        </div>
      )}
    </div>
  );
}

const SPOTS = [[3, 2], [-4, 1], [-2, -3], [4, -4]] as const;
function GridLab({ onDone }: LabProps) {
  const [n, setN] = useState(0);
  const [miss, setMiss] = useState<[number, number] | null>(null);
  const goal = SPOTS[n];
  const name = (v: number) => (v < 0 ? `−${-v}` : `${v}`);
  return (
    <div>
      <p className="text-lg font-semibold" aria-live="polite">
        {goal ? (
          <>
            Land the drone at <strong className="text-[var(--gold)]">({name(goal[0])}, {name(goal[1])})</strong>. {miss && `That was (${name(miss[0])}, ${name(miss[1])}). x is left and right. y is up and down.`}
          </>
        ) : (
          "Four for four. Lunch is safe."
        )}
      </p>
      <div className="mt-4 grid aspect-square w-full max-w-md gap-0.5 rounded-xl bg-[var(--line)] p-1" style={{ gridTemplateColumns: "repeat(11, 1fr)" }}>
        {Array.from({ length: 121 }, (_, i) => {
          const [x, y] = [(i % 11) - 5, 5 - Math.floor(i / 11)];
          const hit = SPOTS.slice(0, n).some(([a, b]) => a === x && b === y);
          return (
            <button
              key={i}
              type="button"
              aria-label={`${x}, ${y}`}
              disabled={!goal}
              className={cn("aspect-square rounded-sm text-[10px] font-bold", x === 0 || y === 0 ? "bg-[#46588C]" : "bg-[var(--deep)]", "hover:bg-white hover:text-[var(--ink)]", hit && "bg-[var(--gold)]")}
              onClick={() => {
                if (x === goal[0] && y === goal[1]) {
                  sfx.right();
                  setMiss(null);
                  setN(n + 1);
                  if (n + 1 === SPOTS.length) onDone();
                } else {
                  sfx.wrong();
                  setMiss([x, y]);
                }
              }}
            >
              {x === 0 && y === 0 ? "0" : y === 0 ? name(x) : x === 0 ? name(y) : ""}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const CASES = [
  { want: "The door opens when you have at least 7 gems.", sign: "≥", n: 7 },
  { want: "Robots speed up when you've played more than 30 seconds.", sign: ">", n: 30 },
  { want: "You get a heart when you have fewer than 2.", sign: "<", n: 2 },
] as const;
function RulesLab({ onDone }: LabProps) {
  const [n, setN] = useState(0);
  const [said, setSaid] = useState<string | null>(null);
  const c = CASES[n];
  if (!c) return <p className="text-lg font-semibold">Three rules, no bugs.</p>;
  return (
    <div>
      <p className="text-xl font-bold">{c.want}</p>
      <p className="mt-2 text-lg text-[var(--soft)]">Pick the sign that makes the rule say exactly that.</p>
      <p className="lula-shout mt-4 text-4xl">
        value <span className="text-[var(--gold)]">?</span> {c.n}
      </p>
      <div className="mt-4 flex gap-3">
        {["<", ">", "≥"].map((s) => (
          <button
            key={s}
            type="button"
            className="h-16 w-16 rounded-xl bg-white text-3xl font-extrabold text-[var(--ink)]"
            onClick={() => {
              if (s === c.sign) {
                sfx.right();
                setSaid(null);
                setN(n + 1);
                if (n + 1 === CASES.length) onDone();
              } else {
                sfx.wrong();
                setSaid(`With ${s}, would it work at exactly ${c.n}? Should it?`);
              }
            }}
          >
            {s}
          </button>
        ))}
      </div>
      <p className="mt-4 min-h-7 text-lg" aria-live="polite">
        {said}
      </p>
    </div>
  );
}

function Evidence({ data, onDone }: LabProps & { data: EvidenceData }) {
  const [at, setAt] = useState<number | null>(null);
  const won = at === data.right;
  return (
    <div>
      <p className="text-lg font-semibold">{data.ask}</p>
      <div className="mt-4 rounded-2xl bg-white p-3 text-lg leading-relaxed text-[var(--ink)] sm:p-5">
        {data.lines.map((l, i) => (
          <button
            key={i}
            type="button"
            disabled={won}
            onClick={() => {
              setAt(i);
              if (i === data.right) {
                sfx.right();
                onDone();
              } else sfx.wrong();
            }}
            className={cn("mb-1 block w-full rounded-lg px-3 py-2 text-left hover:bg-[#E4EAFB]", at === i && (won ? "bg-[#8DEBC5]" : "bg-[#FFD9CF]"))}
          >
            {l}
          </button>
        ))}
      </div>
      <p className="mt-4 min-h-7 text-lg" aria-live="polite">
        {at === null ? "" : won ? data.why : "Not that one. Read the question again, then look for the line that answers it."}
      </p>
    </div>
  );
}

function MakerLab({ onDone }: LabProps) {
  const [went, setWent] = useState(false);
  return (
    <div>
      <p className="text-lg leading-relaxed">Open the Game Lab and build one level. Give it at least one gem, one robot and one rule. Then beat it yourself.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link href="/lula/arcade?tab=lab" target="_blank" className="lula-btn" onClick={() => setWent(true)}>
          Open the Game Lab
        </Link>
        <button type="button" className="lula-btn lula-btn-quiet" disabled={!went} onClick={onDone}>
          I built one and beat it
        </button>
      </div>
    </div>
  );
}

export function Lab({ lab, onDone }: LabProps & { lab: "sorter" | "grid" | "rules" | "maker" | EvidenceData }) {
  if (lab === "sorter") return <Sorter onDone={onDone} />;
  if (lab === "grid") return <GridLab onDone={onDone} />;
  if (lab === "rules") return <RulesLab onDone={onDone} />;
  if (lab === "maker") return <MakerLab onDone={onDone} />;
  return <Evidence data={lab} onDone={onDone} />;
}
