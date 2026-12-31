"use client";

// Three more turns on Paper Hill: fill a shape, put things where they go, play a tune back.

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { BIRDS, putRound, SHAPES, shapeRound, SPOTS, tune, type SpotId } from "@/lib/lula/little/more-games";
import type { PicId } from "@/lib/lula/little/pics";
import { audio, sfx } from "@/lib/lula/sound";
import { ART, Pic } from "./pics";
import { After, Ask, useTries, type TurnProps } from "./turns";

const corner = (i: number, r = 90): [number, number] => [100 + r * Math.cos((i * Math.PI) / 3), 100 + r * Math.sin((i * Math.PI) / 3)];
/** A piece of the hexagon: 1, 2 or 3 of its six triangles, starting at `from`. */
const wedge = (from: number, size: number) => `M100 100${Array.from({ length: size + 1 }, (_, k) => `L${corner(from + k).map((v) => v.toFixed(1)).join(" ")}`).join("")}Z`;

export function ShapeShop({ step, used, last, onNext }: TurnProps) {
  const [r] = useState(() => shapeRound(step, used));
  const [put, setPut] = useState<number[]>([]);
  const t = useTries();
  const sum = put.reduce((a, b) => a + b, 0);
  function add(size: number) {
    if (sum + size > 6) return t.answer(false, "That piece is too big for the space. Try a smaller one, or take one off.");
    const now = [...put, size];
    setPut(now);
    sfx.snap();
    if (sum + size === 6) {
      if (r.ok(now)) t.answer(true, `You filled it! ${r.why}`);
      else t.answer(false, "It's full, but that's not the job. Take a piece off and try again.");
    }
  }
  return (
    <div>
      <Ask text={r.say} />
      <svg viewBox="0 0 200 200" className="paper mx-auto mt-4 h-60 w-60 sm:h-72 sm:w-72" role="group" aria-label={`A shape with ${put.length} ${put.length === 1 ? "piece" : "pieces"} in it. ${sum === 6 ? "It is full." : "It has space left."}`}>
        <path d={wedge(0, 6)} fill="#FFFDF5" stroke="#B9A26D" strokeWidth="4" strokeDasharray="8 7" strokeLinejoin="round" />
        {put.map((size, i) => {
          const from = put.slice(0, i).reduce((a, b) => a + b, 0);
          const s = SHAPES[size - 1];
          const off = () => {
            if (t.good) return;
            sfx.off();
            setPut(put.filter((_, k) => k !== i));
          };
          return <path key={i} d={wedge(from, size)} fill={s.color} stroke="#FFFDF5" strokeWidth="4" strokeLinejoin="round" className="cursor-pointer" role="button" tabIndex={0} aria-label={`Take off the ${s.name}`} onClick={off} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), off())} />;
        })}
      </svg>
      <div className="mt-4 flex flex-wrap justify-center gap-3 sm:gap-5">
        {SHAPES.map((s) => (
          <button key={s.size} type="button" disabled={!!t.good} onClick={() => add(s.size)} className="little-card flex w-28 flex-col items-center p-3 text-lg font-bold sm:w-40 sm:text-2xl">
            <svg viewBox={s.size === 1 ? "95 90 100 100" : s.size === 2 ? "45 85 155 110" : "0 85 200 110"} className="h-16 w-20 sm:h-24 sm:w-28" aria-hidden><path d={wedge(0, s.size)} fill={s.color} /></svg>
            {s.name}
          </button>
        ))}
      </div>
      {!t.good && put.length > 0 && <p className="mt-4 text-center text-lg font-semibold">Tap a piece in the shape to take it off.</p>}
      <After good={t.good} text={t.text} last={last} onNext={() => onNext(t.first, r.say)} />
    </div>
  );
}

export function PutIt({ step, last, onNext }: TurnProps) {
  const [r] = useState(() => putRound(step));
  const [hold, setHold] = useState<PicId | null>(null);
  const [put, setPut] = useState<{ thing: PicId; spot: SpotId }[]>([]);
  const t = useTries();
  const job = r.jobs[put.length];
  function drop(spot: SpotId) {
    if (t.good) return;
    if (!hold) return t.answer(false, "Pick something up first. Then tap where it goes.");
    if (hold !== job.thing || spot !== job.spot) {
      setHold(null);
      return t.answer(false, r.jobs.length > 1 && r.jobs.some((j) => j.thing === hold && j.spot === spot) ? "That one comes later. What's first?" : "Listen one more time. What goes where?");
    }
    const now = [...put, job];
    setPut(now);
    setHold(null);
    if (now.length === r.jobs.length) t.answer(true, "You listened to every word!");
    else sfx.snap();
  }
  return (
    <div>
      <Ask text={r.say} />
      <svg viewBox="0 0 400 220" className="paper mx-auto mt-5 w-full max-w-3xl rounded-[2rem]" role="group" aria-label="Sprig's house">
        <path d="M0 0h400v220H0z" fill="#F9E0A0" />
        <path d="M0 182h400v38H0z" fill="#D9A066" />
        <path d="M36 28h62v62H36z" fill="#BFE6EE" stroke="#FFFDF5" strokeWidth="7" /><path d="M67 28v62M36 59h62" stroke="#FFFDF5" strokeWidth="4" />
        <path d="M268 66h112v10H268z" fill="#8A5A3B" /><path d="M280 76v12M368 76v12" stroke="#8A5A3B" strokeWidth="6" />
        <path d="M96 102h130v13H96z" fill="#8A5A3B" /><path d="M106 115h11v85h-11zM205 115h11v85h-11z" fill="#6E4529" />
        <path d="M280 136h86v64h-86z" fill="#8C5F35" />
        {SPOTS.map((s) => {
          const has = put.find((p) => p.spot === s.id);
          return (
            <g key={s.id} role="button" tabIndex={0} aria-label={`${s.say}${has ? `, the ${has.thing} is here` : ""}`} className="cursor-pointer" onClick={() => drop(s.id)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), drop(s.id))}>
              <rect x={s.x - 34} y={s.y - 32} width="68" height="64" rx="14" fill="#FFFDF5" fillOpacity={hold ? 0.55 : 0.18} stroke="#24315E" strokeOpacity={hold ? 0.8 : 0.3} strokeWidth="2.5" strokeDasharray="6 6" />
              {has && <g transform={`translate(${s.x - 28} ${s.y - 28}) scale(.56)`}>{ART[has.thing]}</g>}
            </g>
          );
        })}
        {/* The front of the box, so things look like they're inside it. */}
        <path d="M276 166h94v36h-94z" fill="#C98A4B" pointerEvents="none" /><path d="M276 166h94v8h-94z" fill="#A86F38" pointerEvents="none" />
      </svg>
      <div className="mt-5 flex flex-wrap justify-center gap-3 sm:gap-5">
        {r.tray.map((id) => {
          const gone = put.some((p) => p.thing === id);
          return (
            <button key={id} type="button" aria-pressed={hold === id} disabled={gone || !!t.good} onClick={() => (sfx.tick(), setHold(hold === id ? null : id))} className={cn("little-card flex w-20 flex-col items-center p-2 text-base font-bold sm:w-32 sm:p-3 sm:text-xl", gone && "opacity-30", hold === id && "-translate-y-2 bg-[#F9E0A0] outline-4 outline-[#24315E]")}>
              <Pic id={id} className="h-14 w-14 sm:h-20 sm:w-20" />
              {id}
            </button>
          );
        })}
      </div>
      <After good={t.good} text={t.text} last={last} onNext={() => onNext(t.first, r.say)} />
    </div>
  );
}

export function BirdBand({ step, last, onNext }: TurnProps) {
  const [notes] = useState(() => tune(step));
  const [lit, setLit] = useState<number | null>(null);
  const [heard, setHeard] = useState(false);
  const [busy, setBusy] = useState(false);
  const [at, setAt] = useState(0);
  const t = useTries();
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (ms: number, f: () => void) => void timers.current.push(setTimeout(f, ms));
  function sing(i: number) {
    sfx.note(BIRDS[i].hz);
    setLit(i);
    later(380, () => setLit((l) => (l === i ? null : l)));
  }
  function play(wait = 0) {
    audio();
    setBusy(true);
    setAt(0);
    notes.forEach((b, k) => later(wait + 300 + k * 700, () => sing(b)));
    later(wait + 300 + notes.length * 700, () => (setBusy(false), setHeard(true)));
  }
  function tap(i: number) {
    if (busy || !heard || t.good) return;
    sing(i);
    if (notes[at] !== i) {
      t.answer(false, "Almost! Watch and listen one more time.");
      return play(1800);
    }
    if (at + 1 === notes.length) later(450, () => t.answer(true, `You played all ${notes.length} notes!`));
    setAt(at + 1);
  }
  return (
    <div className="text-center">
      <Ask text={`Listen to the birds. Then play the same ${notes.length} notes.`} />
      <div className="mx-auto mt-8 grid max-w-3xl grid-cols-2 gap-3 border-b-[14px] border-[#8A5A3B] pb-1 sm:grid-cols-4 sm:gap-4">
        {BIRDS.map((b, i) => (
          <button key={b.name} type="button" aria-label={`The ${b.name} bird`} aria-disabled={busy || !heard} onClick={() => tap(i)} className={cn("rounded-3xl p-2 transition-transform duration-150", lit === i && "-translate-y-3 scale-110")}>
            <svg viewBox="0 0 120 120" className="paper mx-auto h-32 w-32 sm:h-40 sm:w-40" aria-hidden>
              {lit === i && <path d="M98 22q8-10 16-4M100 8q4-6 10-6" stroke="#24315E" strokeWidth="5" fill="none" strokeLinecap="round" />}
              <path d="M22 78 4 60l24 4z" fill={b.color} /><ellipse cx="58" cy="70" rx="38" ry="36" fill={b.color} /><ellipse cx="62" cy="82" rx="22" ry="20" fill="#FFFDF5" fillOpacity=".75" />
              <path d="M34 62q-8 24 16 30 8-18-16-30z" fill="#24315E" fillOpacity=".25" />
              <circle cx="72" cy="52" r="8" fill="#FFFDF5" /><circle cx="74" cy="52" r="4.2" fill="#14243F" />
              {lit === i ? <path d="M88 50l24-10-14 18 12 12-22-6z" fill="#F08A2B" /> : <path d="M90 52l22 6-22 7z" fill="#F08A2B" />}
              <path d="M50 104v12M66 104v12" stroke="#F08A2B" strokeWidth="5" strokeLinecap="round" />
              <text x="62" y="92" textAnchor="middle" fontSize="24" fontWeight="800" fill="#14243F">{i + 1}</text>
            </svg>
          </button>
        ))}
      </div>
      <div className="mt-5 flex justify-center gap-2" role="img" aria-label={`${at} of ${notes.length} notes played`}>
        {notes.map((_, k) => <span key={k} className={cn("h-5 w-5 rounded-full border-[3px] border-[#24315E]", k < at ? "bg-[#5E9E4A]" : "bg-[#FFFDF5]")} />)}
      </div>
      {!t.good && <button type="button" className="little-btn mt-5" disabled={busy} onClick={() => play()}>{busy ? "Listen" : heard ? "Hear it again" : "Start the tune"}</button>}
      <After good={t.good} text={t.text} last={last} onNext={() => onNext(t.first, notes.join("-"))} />
    </div>
  );
}
