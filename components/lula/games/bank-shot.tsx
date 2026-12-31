"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { HOLE, shoot, TABLES, TH, TW, type Shot } from "@/lib/lula/games/bank-shot";
import { sfx } from "@/lib/lula/sound";
import type { GameProps } from "./types";

const TRIES = 5;
const line = (p: [number, number][]) => p.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${(TH - y).toFixed(1)}`).join("");
const SAYS: Record<Shot["end"], string> = { in: "", block: "Blocked.", early: "Right spot, but it has to bounce first.", tired: "It ran out of speed." };

export default function BankShot({ onDone }: GameProps) {
  const [n, setN] = useState(0);
  const [deg, setDeg] = useState(20);
  const [left, setLeft] = useState(TRIES);
  const [puck, setPuck] = useState<[number, number] | null>(null);
  const [old, setOld] = useState<Shot[]>([]);
  const [over, setOver] = useState<boolean | null>(null);
  const got = useRef(0);
  const made = useRef(0);
  const raf = useRef(0);
  const board = useRef<SVGSVGElement>(null);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const t = TABLES[n];
  const busy = puck !== null || over !== null;
  const last = old.at(-1);
  // You only see the way to the first wall. The bounce is yours to work out.
  const aim = shoot(t, deg).path.slice(0, 2);

  function point(e: React.PointerEvent) {
    if (busy || (e.type === "pointermove" && !e.buttons)) return;
    const box = board.current!.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * TW - t.from[0];
    const y = TH - ((e.clientY - box.top) / box.height) * TH - t.from[1];
    setDeg((Math.round((Math.atan2(y, x) * 180) / Math.PI) + 360) % 360);
  }
  function go() {
    if (busy) return;
    sfx.tick();
    const s = shoot(t, deg);
    const legs = s.path.slice(1).map((p, i) => Math.hypot(p[0] - s.path[i][0], p[1] - s.path[i][1]));
    const all = legs.reduce((a, b) => a + b, 0);
    const start = performance.now();
    let leg = 0;
    const step = () => {
      let d = ((performance.now() - start) / 1000) * 110;
      if (d >= all) {
        setPuck(null);
        setOld((o) => [...o.slice(-2), s]);
        const rest = left - 1;
        setLeft(rest);
        if (s.end === "in") {
          sfx.win();
          made.current++;
          got.current += 4 + rest * 2;
          setOver(true);
        } else {
          sfx.wrong();
          if (!rest) setOver(false);
        }
        return;
      }
      let i = 0;
      while (d > legs[i]) d -= legs[i++];
      if (i !== leg) {
        leg = i;
        sfx.tick();
      }
      const [a, b] = [s.path[i], s.path[i + 1]];
      setPuck([a[0] + ((b[0] - a[0]) * d) / legs[i], a[1] + ((b[1] - a[1]) * d) / legs[i]]);
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }
  function next() {
    if (n + 1 === TABLES.length) return onDone({ check: { right:made.current, of:TABLES.length, mode:"Tables cleared" }, score: got.current, points: got.current, note: `You cleared ${made.current} of ${TABLES.length} tables.` });
    setN(n + 1);
    setLeft(TRIES);
    setOld([]);
    setOver(null);
  }
  const at = puck ?? t.from;
  return (
    <div className="mx-auto flex min-h-full max-w-5xl flex-col justify-center px-4 py-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h2 className="lula-shout text-3xl sm:text-4xl">{t.name}</h2>
        <p className="font-semibold text-[var(--soft)]">Bounce off at least {t.bank} {t.bank === 1 ? "wall" : "walls"}. {left} {left === 1 ? "shot" : "shots"} left.</p>
      </div>
      <svg ref={board} viewBox={`-2 -2 ${TW + 4} ${TH + 4}`} className="mt-3 max-h-[42dvh] w-full touch-none select-none" onPointerDown={point} onPointerMove={point} role="img" aria-label={`A table with a puck, a target and ${t.blocks.length} block. Aim is ${deg} degrees.`}>
        <rect x="-2" y="-2" width={TW + 4} height={TH + 4} rx="2.5" fill="#FF6B4A" />
        <rect width={TW} height={TH} fill="#0B3B4A" />
        {t.blocks.map(([x, y, w, h]) => <rect key={x} x={x} y={TH - y - h} width={w} height={h} rx="1" fill="#6F9BFF" />)}
        {old.map((s, i) => <path key={i} d={line(s.path)} fill="none" stroke="#fff" strokeOpacity={i === old.length - 1 ? 0.75 : 0.25} strokeWidth=".5" strokeDasharray="1.4 1.2" />)}
        {last && last.meet !== null && !puck && (
          <g transform={`translate(${Math.max(17, Math.min(TW - 17, last.path[1][0]))} ${Math.max(7, Math.min(TH - 4, TH - last.path[1][1]))})`}>
            <rect x="-16" y="-3.4" width="32" height="5.4" rx="1.4" fill="#0F1E45" />
            <text textAnchor="middle" y=".6" fontSize="3.4" fontWeight="800" fill="#FFC93C">{last.meet}° in, {last.meet}° out</text>
          </g>
        )}
        <circle cx={t.to[0]} cy={TH - t.to[1]} r={HOLE} fill="#0F1E45" stroke="#FFC93C" strokeWidth="1.2" />
        {!busy && <path d={line(aim)} stroke="#FFC93C" strokeWidth=".7" fill="none" />}
        <circle cx={at[0]} cy={TH - at[1]} r="2.2" fill="#fff" stroke="#0F1E45" strokeWidth=".6" />
      </svg>
      <label className="mt-4 block font-semibold">
        <span className="flex justify-between">Angle <span className="tabular-nums text-[var(--gold)]">{deg}°</span></span>
        <input type="range" min={0} max={359} value={deg} disabled={busy} onChange={(e) => setDeg(Number(e.target.value))} className="h-10 w-full accent-[#FFC93C]" />
      </label>
      <div className="mt-2 flex min-h-20 flex-wrap items-center gap-x-5 gap-y-3">
        <button type="button" className="lula-btn min-w-36" disabled={puck !== null} onClick={over === null ? go : next}>
          {over === null ? "Shoot" : n + 1 === TABLES.length ? "Finish" : "Next table"}
        </button>
        <p aria-live="polite" className={cn("min-w-0 flex-1 basis-64 text-lg font-semibold leading-snug", over && "text-[var(--gold)]")}>
          {over ? "In! It left the wall at the same angle it came in." : over === false ? "That was the last one. Look at the lines: each bounce is a mirror of the way in." : last ? `${SAYS[last.end]} Change the angle and look where the bounce goes.` : "Drag on the table to aim. The line stops at the first wall, so picture the bounce."}
        </p>
      </div>
    </div>
  );
}
