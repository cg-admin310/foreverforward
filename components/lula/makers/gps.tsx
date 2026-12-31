"use client";

// Dr. Gladys West's work: three circles find you, if the shape of the Earth is right.

import { useState } from "react";
import { Satellite } from "lucide-react";
import { BULGE, fix, SATS } from "@/lib/lula/makers";
import { sfx } from "@/lib/lula/sound";
import { Bench, Dial, key, Says, type MachineProps } from "./parts";

const COLORS = ["#ffb92e", "#7fe0ff", "#ff9d76"];

export function Gps({ onWin }: MachineProps) {
  const [on, setOn] = useState([false, false, false]);
  const [bulge, setBulge] = useState(0);
  const f = fix(bulge, on);
  const count = on.filter(Boolean).length;
  const slide = (n: number) => {
    setBulge(n);
    if (fix(n, on).found && !f.found) {
      sfx.win();
      onWin();
    }
  };
  return (
    <div>
      <svg viewBox="0 0 360 360" className="block w-full bg-[#dfe9d2]" role="img" aria-label={`A map. ${count} of 3 satellites on. ${f.found ? "All three circles meet at the phone." : ""}`}>
        <path d="M-10 300C70 250 90 330 180 300S300 230 380 262V380H-10Z" fill="#8fcbe6" />
        <path d="M232 92h96v84h-96zM28 118h66v74H28z" fill="#a9d08a" />
        <g stroke="#fff" strokeLinecap="round">
          <path d="M-10 60 380 26M-10 214 380 180M118 -10 138 380M212 -10 226 380" strokeWidth="13" />
          <path d="M-10 136 380 102M52 -10 66 380M300 -10 318 250M-10 262 220 244" strokeWidth="7" />
        </g>
        <g fill="#c9bfa8">
          {[[74, 70, 34, 26], [146, 62, 26, 32], [150, 118, 46, 24], [246, 44, 40, 34], [150, 204, 30, 22], [240, 196, 52, 26], [78, 214, 30, 24], [80, 146, 28, 34]].map(([x, y, w, h]) => (
            <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx="3" />
          ))}
        </g>
        {SATS.map((s, i) => (
          <g key={i} opacity={on[i] ? 1 : 0.35}>
            {on[i] && (
              <>
                <circle cx={s.x} cy={s.y} r={Math.max(0, f.circles[i])} fill={COLORS[i]} opacity="0.13" />
                <circle cx={s.x} cy={s.y} r={Math.max(0, f.circles[i])} fill="none" stroke="#0b1230" strokeWidth="7" />
                <circle cx={s.x} cy={s.y} r={Math.max(0, f.circles[i])} fill="none" stroke={COLORS[i]} strokeWidth="4" />
              </>
            )}
            <g transform={`translate(${s.x} ${s.y}) rotate(-28)`}>
              <path d="M-27 -8h17V8h-17zM10 -8h17V8H10z" fill="#2f5fb8" stroke="#0b1230" strokeWidth="2.5" />
              <rect x="-10" y="-11" width="20" height="22" rx="4" fill={on[i] ? COLORS[i] : "#fff"} stroke="#0b1230" strokeWidth="2.5" />
            </g>
          </g>
        ))}
        {count === 3 && (
          <g transform={`translate(${f.dot.x} ${f.dot.y})`}>
            <circle r={f.found ? 22 : 15} fill="#1f6fff" opacity="0.28" />
            <circle r="9" fill="#1f6fff" stroke="#fff" strokeWidth="4" />
          </g>
        )}
      </svg>
      <Bench>
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {on.map((yes, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={yes}
              className={key}
              onClick={() => {
                sfx.snap();
                setOn((was) => was.map((o, k) => (k === i ? !o : o)));
              }}
            >
              <Satellite className="h-5 w-5 shrink-0" aria-hidden /> <span className="sr-only">Satellite</span> {i + 1}
            </button>
          ))}
        </div>
        <Dial name="How much wider the Earth is at the middle" value={bulge} show={`${bulge} km`} min={0} max={40} onChange={slide} disabled={count < 3} />
        <Says>
          {f.found
            ? `They meet. The real number is about ${BULGE} kilometers.`
            : count === 0
              ? "The phone is lost. Turn on a satellite."
              : count === 1
                ? "One satellite knows how far away the phone is. It could be anywhere on that circle."
                : count === 2
                  ? "Two circles. Now it can only be where they cross."
                  : bulge === 0
                    ? "Three circles, and they don't quite meet. The map thinks the Earth is a perfect ball."
                    : `Still off. ${bulge < BULGE ? "Go wider." : "Too wide."}`}
        </Says>
      </Bench>
    </div>
  );
}
