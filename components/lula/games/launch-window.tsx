"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { sfx } from "@/lib/lula/sound";
import type { GameProps } from "./types";

// Meters across the picture. Real surface gravity, and no air on any of them.
const W = 120;
const H = 62;
const HIT = 4;
export const WORLDS = [
  { name: "Earth", g: 9.81, d: 70, wall: 0, sky: "#8EC5FF", land: "#2F7D5B", fact: "Earth pulls you down at 9.8 meters per second, every second. That's the number to beat." },
  { name: "Moon", g: 1.62, d: 70, wall: 0, sky: "#0A1533", land: "#9AA3B8", fact: "Same distance as Earth, but the Moon pulls about 6 times less. So the pod needs a lot less speed." },
  { name: "Mars", g: 3.72, d: 95, wall: 0, sky: "#E9A06E", land: "#A34A2A", fact: "Mars pulls a little over a third as hard as Earth. Things hang in the air longer." },
  { name: "Moon ridge", g: 1.62, d: 80, wall: 26, sky: "#0A1533", land: "#9AA3B8", fact: "To clear something tall, go steeper. A steeper launch trades distance for height." },
  { name: "Pluto", g: 0.62, d: 100, wall: 18, sky: "#141C3A", land: "#C9B79C", fact: "Pluto's pull is about 1/16 of Earth's. A good jump there could keep you up for around ten seconds." },
] as const;
const PODS = 4;
/** The same throw, on worlds they know. */
const ELSEWHERE = [["Earth", 9.81, "#5CB8FF"], ["Mars", 3.72, "#FF8A5C"], ["Moon", 1.62, "#C4CEE8"]] as const;

/** Where a pod comes down, or the wall if it hits that first. */
export function fly(g: number, angle: number, speed: number, wallAt: number, wall: number) {
  const a = (angle * Math.PI) / 180;
  const [vx, vy] = [speed * Math.cos(a), speed * Math.sin(a)];
  const y = (x: number) => (vy * x) / vx - (g * x * x) / (2 * vx * vx);
  const range = (2 * vx * vy) / g;
  const hitWall = wall > 0 && range > wallAt && y(wallAt) < wall;
  return { y, range, vx, end: hitWall ? wallAt : range, hitWall };
}

export default function LaunchWindow({ onDone }: GameProps) {
  const [n, setN] = useState(0);
  const [angle, setAngle] = useState(45);
  const [speed, setSpeed] = useState(20);
  const [pods, setPods] = useState(PODS);
  const [x, setX] = useState<number | null>(null);
  const [trails, setTrails] = useState<string[]>([]);
  const [said, setSaid] = useState<string | null>(null);
  const [over, setOver] = useState<boolean | null>(null);
  const total = useRef(0);
  const landed = useRef(0);
  const raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const w = WORLDS[n];
  const wallAt = w.d / 2;
  const ground = H - 8;

  const path = (f: ReturnType<typeof fly>, to: number) => {
    let d = "M4 " + ground;
    for (let i = 1; i <= 40; i++) {
      const at = (to * i) / 40;
      d += `L${(4 + at).toFixed(1)} ${(ground - Math.max(0, f.y(at))).toFixed(1)}`;
    }
    return d;
  };

  function launch() {
    if (x !== null || over !== null) return;
    sfx.tick();
    setSaid(null);
    const f = fly(w.g, angle, speed, wallAt, w.wall);
    const flight = f.end / f.vx;
    // Long flights are sped up to keep the wait short.
    const show = Math.min(2.6, Math.max(0.9, flight / 2));
    const start = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - start) / 1000 / show);
      setX(f.end * k);
      if (k < 1) return void (raf.current = requestAnimationFrame(step));
      setX(null);
      setTrails((t) => [...t.slice(-2), path(f, f.end)]);
      const off = f.end - w.d;
      const left = pods - 1;
      setPods(left);
      if (!f.hitWall && Math.abs(off) <= HIT) {
        sfx.win();
        landed.current++;
        total.current += 4 + left * 3;
        setOver(true);
        return setSaid(`Landed, ${Math.round(flight)} seconds in the air. ${w.fact}`);
      }
      sfx.wrong();
      const miss = f.hitWall ? "Hit the ridge. Try a steeper angle." : `${Math.abs(Math.round(off))} meters too ${off > 0 ? "far" : "short"}.`;
      if (left === 0) {
        setOver(false);
        setSaid(`${miss} That was the last pod. ${w.fact}`);
      } else setSaid(miss);
    };
    raf.current = requestAnimationFrame(step);
  }
  function next() {
    if (n + 1 === WORLDS.length) return onDone({ check: { right:landed.current, of:WORLDS.length, mode:"Worlds reached" }, score: total.current * 10, points: Math.min(60, total.current + 5), note: `You landed on ${landed.current} of ${WORLDS.length} worlds.` });
    setN(n + 1);
    setPods(PODS);
    setTrails([]);
    setSaid(null);
    setOver(null);
  }

  const live = x === null ? null : fly(w.g, angle, speed, wallAt, w.wall);
  const podY = live ? ground - live.y(x!) : 0;
  const dark = n === 1 || n >= 3;
  return (
    <div className="mx-auto flex h-full max-w-5xl flex-col justify-center px-4 py-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h2 className="lula-shout text-3xl sm:text-4xl">{w.name}</h2>
        <p className="font-semibold tabular-nums text-[var(--soft)]">
          Gravity {w.g} m/s², target {w.d} m, {pods} {pods === 1 ? "pod" : "pods"} left
        </p>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 max-h-[44dvh] w-full rounded-2xl" style={{ background: w.sky }} role="img" aria-label={`${w.name}: a launch pad on the left and a landing pad ${w.d} meters away${w.wall ? `, with a ridge ${w.wall} meters tall in between` : ""}`}>
        {dark && [[12, 8], [31, 17], [48, 5], [66, 13], [83, 7], [104, 15], [112, 4], [22, 26], [92, 24]].map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r=".45" fill="#fff" />)}
        <rect x={-W} y={ground} width={W * 3} height={H - ground} fill={w.land} />
        {w.wall > 0 && <path d={`M${4 + wallAt - 7} ${ground}L${4 + wallAt} ${ground - w.wall}L${4 + wallAt + 7} ${ground}z`} fill={w.land} />}
        {[20, 40, 60, 80, 100].map((m) => (
          <text key={m} x={4 + m} y={H - 2} fontSize="3" textAnchor="middle" fill="#0F1E45" fontWeight="700">
            {m}
          </text>
        ))}
        {trails.map((t, i) => (
          <path key={i} d={t} fill="none" stroke={dark ? "#fff" : "#0F1E45"} strokeOpacity=".45" strokeWidth=".5" strokeDasharray="1.2 1.4" />
        ))}
        {over &&
          ELSEWHERE.filter(([, g]) => Math.abs(g - w.g) > 0.1).map(([name, g, color]) => {
            const f = fly(g, angle, speed, 0, 0);
            // The name sits at the top of a short throw, or where a long one leaves the picture.
            let at = Math.min(f.range / 2, W - 16);
            if (f.y(at) > ground - 7) for (at = 8; f.y(at) < ground - 7; ) at++;
            return (
              <g key={name}>
                <path d={path(f, Math.min(f.range, W))} fill="none" stroke={color} strokeWidth=".8" />
                <text x={4 + at} y={ground - f.y(at) - 1.5} textAnchor="middle" fontSize="3.2" fontWeight="800" fill={color} stroke="#0A1533" strokeWidth=".7" paintOrder="stroke">
                  {name}
                </text>
              </g>
            );
          })}
        <rect x={4 + w.d - HIT} y={ground - 1.2} width={HIT * 2} height="1.6" rx=".6" fill="#FFC93C" />
        <path d={`M${4 + w.d} ${ground - 1}v-7l5 2-5 2`} fill="#FFC93C" stroke="#FFC93C" strokeWidth=".5" />
        <g transform={`translate(4 ${ground}) rotate(${-angle})`}>
          <rect x="-1" y="-1.6" width="8" height="3.2" rx="1" fill="#FF6B4A" stroke="#0F1E45" strokeWidth=".4" />
        </g>
        <circle cx="4" cy={ground} r="2.4" fill="#0F1E45" />
        {live && (podY < 1 ? <path d={`M${4 + x!} 1l2 3h-4z`} fill="#FF6B4A" /> : <circle cx={4 + x!} cy={podY} r="1.8" fill="#FF6B4A" stroke="#fff" strokeWidth=".5" />)}
      </svg>
      <div className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {([["Angle", angle, setAngle, 10, 85, "°"], ["Launch speed", speed, setSpeed, 4, 40, " m/s"]] as const).map(([label, value, set, min, max, unit]) => (
          <label key={label} className="block font-semibold">
            <span className="flex justify-between">
              {label}
              <span className="tabular-nums text-[var(--gold)]">
                {value}
                {unit}
              </span>
            </span>
            <input type="range" min={min} max={max} step={1} value={value} disabled={x !== null || over !== null} onChange={(e) => set(Number(e.target.value))} className="h-10 w-full accent-[#FFC93C]" />
          </label>
        ))}
      </div>
      <div className="mt-3 flex min-h-24 flex-wrap items-center gap-x-5 gap-y-3">
        <button type="button" className="lula-btn min-w-36" disabled={x !== null} onClick={over === null ? launch : next}>
          {over === null ? "Launch" : n + 1 === WORLDS.length ? "Finish" : "Next world"}
        </button>
        <p aria-live="polite" className={cn("min-w-0 flex-1 basis-64 text-lg font-semibold leading-snug", over && "text-[var(--gold)]")}>
          {over && <span className="mb-1 block text-base text-white">The colored lines are your same throw on other worlds.</span>}
          {said ?? "Set the angle and the speed. There's no air here, so gravity does all the work."}
        </p>
      </div>
    </div>
  );
}
