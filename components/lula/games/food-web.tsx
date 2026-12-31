"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { gone, MOVE_LIMIT, MOVES, PLACES, season, SEASONS, type Land, type Move } from "@/lib/lula/games/food-web";
import { sfx } from "@/lib/lula/sound";
import type { GameProps } from "./types";

const WHO = [
  { id: "grass", name: "Grass", color: "#5FE08A", top: 100 },
  { id: "rabbits", name: "Rabbits", color: "#FFC93C", top: 120 },
  { id: "foxes", name: "Foxes", color: "#FF8A6B", top: 24 },
] as const;
const OUT = { grass: "The grass is gone, so the rabbits have nothing to eat.", rabbits: "The rabbits are gone, so the foxes have nothing to eat.", foxes: "The foxes are gone. Nothing keeps the rabbits in check now." };
// Spread out evenly, and in the same places every time.
const spot = (i: number, k: number) => ({ x: 10 + ((i * 0.7549 + k * 0.31) % 1) * 180, y: 40 + ((i * 0.5698 + k * 0.47) % 1) * 52 });

export default function FoodWeb({ onDone }: GameProps) {
  const [n, setN] = useState(0);
  const p = PLACES[n];
  const [past, setPast] = useState<Land[]>([p.start]);
  const [left, setLeft] = useState(MOVE_LIMIT);
  const [tries, setTries] = useState(1);
  const got = useRef(0);
  const saved = useRef(0);
  const now = past.at(-1)!;
  const at = past.length - 1;
  const lost = at > 0 ? gone(now) : null;
  const won = !lost && at === SEASONS;

  function play(m: Move) {
    if (lost || won) return;
    const next = season(p, now, m);
    if (m !== "wait") setLeft(left - 1);
    setPast([...past, next]);
    if (gone(next)) sfx.wrong();
    else if (at + 1 === SEASONS) {
      sfx.win();
      saved.current++;
      got.current += Math.max(8, 24 - tries * 4);
    } else sfx.tick();
  }
  const reset = (to: number) => (setPast([PLACES[to].start]), setLeft(MOVE_LIMIT));
  function next() {
    if (n + 1 === PLACES.length) return onDone({ check: { right:saved.current, of:PLACES.length, mode:"Habitats sustained" }, score: got.current, points: got.current, note: `You kept ${saved.current} of ${PLACES.length} places alive for ${SEASONS} seasons.` });
    setN(n + 1);
    setTries(1);
    reset(n + 1);
  }
  const x = (i: number) => 4 + (i / SEASONS) * 192;
  return (
    <div className="mx-auto flex min-h-full max-w-6xl flex-col justify-center px-4 py-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h2 className="lula-shout text-3xl sm:text-4xl">{p.name}</h2>
        <p className="font-semibold tabular-nums text-[var(--soft)]">Season {at} of {SEASONS}. {left} {left === 1 ? "change" : "changes"} left.</p>
      </div>
      <p className="mt-1 text-lg">{p.story} Keep all three alive.</p>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <svg viewBox="0 0 200 100" preserveAspectRatio="xMidYMax slice" className="h-full w-full rounded-2xl max-lg:max-h-[24dvh]" role="img" aria-label={`${Math.round(now.grass)} grass, ${Math.round(now.rabbits)} rabbits, ${Math.round(now.foxes)} foxes`}>
          <rect width="200" height="100" fill="#8EC5FF" />
          <circle cx="172" cy="16" r="9" fill="#FFE07A" />
          <path d="M0 34q50-18 100-4t100-6v76H0z" fill="#B98B52" />
          <path d="M0 34q50-18 100-4t100-6v76H0z" fill="#3FA763" style={{ opacity: Math.min(1, now.grass / 80), transition: "opacity .5s" }} />
          {Array.from({ length: Math.round(now.grass / 4) }, (_, i) => { const s = spot(i, 1); return <path key={i} d={`M${s.x} ${s.y}l-2-6m2 6v-7m0 7l2-6`} stroke="#1F6B3B" strokeWidth=".9" strokeLinecap="round" />; })}
          {Array.from({ length: Math.min(45, Math.ceil(now.rabbits / 3)) }, (_, i) => { const s = spot(i, 2); return <g key={i} transform={`translate(${s.x} ${s.y})`}><ellipse rx="3.4" ry="2.4" fill="#FFF6DC" /><circle cx="3" cy="-2" r="1.7" fill="#FFF6DC" /><path d="M2.4-3.2l-.6-3.6M3.6-3.2l.4-3.6" stroke="#FFF6DC" strokeWidth="1.1" strokeLinecap="round" /><circle cx="3.6" cy="-2.2" r=".4" fill="#0F1E45" /></g>; })}
          {Array.from({ length: Math.min(24, Math.round(now.foxes)) }, (_, i) => { const s = spot(i, 5); return <g key={i} transform={`translate(${s.x} ${s.y})`}><path d="M-4 0q-6-1-7-5 5 0 8 2z" fill="#fff" /><ellipse rx="5" ry="2.7" fill="#E8602C" /><path d="M3-1l1-5 2 2 2-2 1 5-3 3z" fill="#E8602C" /><circle cx="5" cy="-1.6" r=".45" fill="#0F1E45" /><circle cx="7.2" cy="-1.6" r=".45" fill="#0F1E45" /></g>; })}
        </svg>
        <div className="rounded-2xl bg-[var(--panel)] p-3">
          <svg viewBox="0 0 200 78" className="w-full" role="img" aria-label="How each one has changed, season by season">
            {Array.from({ length: SEASONS + 1 }, (_, i) => <path key={i} d={`M${x(i)} 4v68`} stroke="#fff" strokeOpacity=".1" strokeWidth=".5" />)}
            {WHO.map((w) => <path key={w.id} d={past.map((l, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${(72 - Math.min(1, l[w.id] / w.top) * 66).toFixed(1)}`).join("")} fill="none" stroke={w.color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />)}
            {WHO.map((w) => <circle key={w.id} cx={x(at)} cy={72 - Math.min(1, now[w.id] / w.top) * 66} r="2.6" fill={w.color} />)}
          </svg>
          <ul className="mt-1 flex flex-wrap gap-x-5 text-lg font-bold">
            {WHO.map((w) => { const was = past.at(-2)?.[w.id]; const d = was === undefined ? 0 : Math.round(now[w.id]) - Math.round(was); return <li key={w.id} className="tabular-nums"><span style={{ color: w.color }}>{w.name}</span> {Math.round(now[w.id])}{d !== 0 && <span className="text-base font-semibold text-[var(--soft)]"> ({d > 0 ? "up" : "down"} {Math.abs(d)})</span>}</li>; })}
          </ul>
        </div>
      </div>
      {lost || won ? (
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3" aria-live="polite">
          <p className={cn("min-w-0 flex-1 basis-72 text-lg font-semibold", won && "text-[var(--gold)]")}>{won ? `Ten seasons, and everybody's still here. ${p.learned}` : `${OUT[lost!]} ${p.learned}`}</p>
          {lost && <button type="button" className="lula-btn" onClick={() => (setTries(tries + 1), reset(n))}>Try again</button>}
          {(won || tries > 2) && <button type="button" className={cn("lula-btn", lost && "lula-btn-quiet")} onClick={next}>{n + 1 === PLACES.length ? "Finish" : "Next place"}</button>}
        </div>
      ) : (
        <ul className="mt-5 grid grid-cols-2 gap-2.5 lg:grid-cols-5">
          {MOVES.map((m) => (
            <li key={m.id} className={cn(m.id === "wait" && "max-lg:col-span-2")}>
              <button type="button" disabled={(m.id !== "wait" && !left) || (m.id === "move" && now.foxes < 1)} onClick={() => play(m.id)} className="h-full min-h-16 w-full rounded-xl bg-[var(--panel)] px-4 py-3 text-left hover:bg-[#2B3C75] disabled:opacity-40">
                <span className="block text-lg font-bold leading-tight">{m.name}</span>
                <span className="mt-0.5 block text-[var(--soft)]">{m.does}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-sm text-[var(--soft)]">This is a simple model. Real places have a lot more living things in them.</p>
    </div>
  );
}
