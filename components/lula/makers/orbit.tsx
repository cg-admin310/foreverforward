"use client";

// Katherine Johnson's job: is the computer right? One orbit, one splashdown.

import { useState } from "react";
import { COMPUTER_SAYS, DRIFT, landsAt, MILES, missBy, SHIP } from "@/lib/lula/makers";
import { sfx } from "@/lib/lula/sound";
import { Bench, Dial, Says, useTick, type MachineProps } from "./parts";

const C = 180;
const EARTH = 92;
const HIGH = 136;
const at = (deg: number, r: number) => ({ x: C + r * Math.sin((deg * Math.PI) / 180), y: C - r * Math.cos((deg * Math.PI) / 180) });
const Capsule = ({ deg, r, hot }: { deg: number; r: number; hot: boolean }) => {
  const p = at(deg, r);
  return (
    <g transform={`translate(${p.x} ${p.y}) rotate(${deg + 90})`}>
      {hot && <path d="M10 -7 34 0 10 7Z" fill="#ff7a3c" />}
      <path d="M-13 -4 9 -11V11L-13 4Z" fill="#fbf1e3" stroke="#0b1230" strokeWidth="2.5" strokeLinejoin="round" />
    </g>
  );
};

export function Orbit({ onWin }: MachineProps) {
  const [minute, setMinute] = useState(COMPUTER_SAYS);
  const [deg, setDeg] = useState<number | null>(null);
  const end = landsAt(minute);
  const fire = minute * 4;
  const down = deg !== null && deg >= end;
  const flying = deg !== null && !down;
  const miss = missBy(minute);
  const good = down && miss === 0;
  useTick(flying, (dt) => {
    const next = Math.min(end, deg! + dt * (deg! < fire ? 95 : 32));
    setDeg(next);
    if (next < end) return;
    if (miss === 0) {
      sfx.win();
      onWin();
    } else sfx.wrong();
  });
  const d = deg ?? 0;
  const r = d <= fire ? HIGH : HIGH - (HIGH - EARTH - 4) * ((d - fire) / DRIFT);
  const ship = at(SHIP, EARTH + 6);
  const mark = at(fire, HIGH);
  return (
    <div>
      <svg viewBox="0 0 360 360" className="block w-full bg-[#070b20]" role="img" aria-label={`The Earth from above, with a capsule going around it. The ship is waiting at ${SHIP} degrees.`}>
        {[[30, 40], [330, 60], [50, 300], [318, 320], [20, 180], [348, 200], [270, 22], [96, 14]].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="1.8" fill="#fff" />
        ))}
        <circle cx={C} cy={C} r={EARTH + 7} fill="#7fc7ff" opacity="0.25" />
        <circle cx={C} cy={C} r={EARTH} fill="#2f7fc4" />
        <path d="M150 112c26-14 52-6 58 10s-10 22-4 36-22 26-36 14-12-20-26-22-12-28 8-38ZM214 190c18-8 36 2 34 20s-16 34-28 30-10-20-14-28 0-18 8-22ZM128 206c14-4 24 8 20 22s-20 16-28 6-4-26 8-28Z" fill="#6fae5c" />
        <circle cx={C} cy={C} r={HIGH} fill="none" stroke="#c5cef4" strokeWidth="1.5" strokeDasharray="3 7" />
        {[0, 90, 180, 270].map((a) => {
          const p = at(a, HIGH + 25);
          return (
            <text key={a} x={p.x} y={p.y + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill="#c5cef4">
              {a}°
            </text>
          );
        })}
        <g transform={`translate(${ship.x} ${ship.y}) rotate(${SHIP})`}>
          <path d="M-17 -3h34l-6 10h-22zM-7 -12h11v9H-7z" fill="#ffb92e" stroke="#0b1230" strokeWidth="2" strokeLinejoin="round" />
        </g>
        <text x="14" y="296" fontSize="15" fontWeight="700" fill="#ffb92e">
          Ship, {SHIP}°
        </text>
        {deg === null && <circle cx={mark.x} cy={mark.y} r="13" fill="none" stroke="#ff9d76" strokeWidth="3" />}
        {deg === null || !down ? <Capsule deg={deg ?? 0} r={r} hot={d > fire && d < fire + 9} /> : <Capsule deg={end} r={EARTH + 5} hot={false} />}
      </svg>
      <Bench>
        <div className="grid gap-4 sm:grid-cols-2">
          <pre className="whitespace-pre-wrap bg-[#e9f2dc] p-4 font-mono text-base font-bold leading-relaxed text-[#14301c]">{`COMPUTER SAYS\nFIRE ROCKETS AT\nMINUTE ${COMPUTER_SAYS}`}</pre>
          <ul className="space-y-1.5 text-lg">
            <li>All the way around is 360° and takes 90 minutes.</li>
            <li>After the rockets fire, it goes {DRIFT}° more before it lands.</li>
            <li>The ship is at {SHIP}°.</li>
          </ul>
        </div>
        <Dial
          name="Fire the rockets at minute"
          value={minute}
          show={String(minute)}
          min={20}
          max={80}
          disabled={flying}
          onChange={(n) => {
            setMinute(n);
            setDeg(null);
          }}
        />
        <button
          type="button"
          className="lula-btn w-full"
          disabled={flying}
          onClick={() => {
            sfx.tick();
            setDeg(0);
          }}
        >
          {down && !good ? "Launch again" : "Launch"}
        </button>
        <Says>
          {flying ? (d < fire ? "In orbit..." : "Rockets fired. Coming down.") : good ? "Splashdown, right by the ship." : down ? `${Math.abs(miss)}° ${miss > 0 ? "past" : "short of"} the ship. That's about ${(Math.abs(miss) * MILES).toLocaleString("en-US")} miles. ${minute === COMPUTER_SAYS ? "What did the computer forget?" : ""}` : "Do you trust it?"}
        </Says>
      </Bench>
    </div>
  );
}
