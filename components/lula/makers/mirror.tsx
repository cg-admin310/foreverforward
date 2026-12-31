"use client";

// Valerie Thomas's floating picture: a curved mirror, and light you can't touch.

import { useState } from "react";
import { floats, FOCUS, HAND } from "@/lib/lula/makers";
import { sfx } from "@/lib/lula/sound";
import { Bench, Dial, Says, type MachineProps } from "./parts";

const GLASS = 372;
const AXIS = 130;
const TALL = 42;
const Rocket = ({ x, k, ghost }: { x: number; k: number; ghost?: boolean }) => (
  <g transform={`translate(${x} ${AXIS}) scale(${k})`} opacity={ghost ? 0.85 : 1}>
    <path d="M-7 0-14 0-8 -15zM7 0 14 0 8 -15z" fill="#ff7a3c" stroke="#0b1230" strokeWidth="1.5" />
    <path d="M-8 0V-24Q-6 -38 0 -42Q6 -38 8 -24V0Z" fill={ghost ? "#bff3ff" : "#fbf1e3"} stroke="#0b1230" strokeWidth="1.5" />
    <circle cy="-22" r="4" fill="#2f7fc4" stroke="#0b1230" strokeWidth="1.5" />
  </g>
);

export function Mirror({ onWin }: MachineProps) {
  const [far, setFar] = useState(310);
  const f = floats(far);
  const x = GLASS - far;
  const ix = f ? GLASS - f.far : 0;
  const near = f ? f.far - HAND : 999;
  const got = Math.abs(near) <= 2;
  const tip = AXIS - TALL;
  const slide = (n: number) => {
    setFar(n);
    const g = floats(n);
    if (g && Math.abs(g.far - HAND) <= 2 && !got) {
      sfx.win();
      onWin();
    }
  };
  // Two rays off the rocket's tip: one flat, then through the focus. One through the focus, then flat.
  const lowY = f ? AXIS + TALL * f.size : 0;
  return (
    <div>
      <svg viewBox="0 0 400 290" className="block w-full bg-[#101a45]" role="img" aria-label={!f ? "The rocket is too close. The light spreads out and no picture forms." : got ? "The floating rocket is right over the hand." : `A floating rocket, ${f.size > 1 ? "bigger" : "smaller"} than the real one, ${near > 0 ? "too far from" : "too close to"} the mirror.`}>
        <path d={`M0 ${AXIS}H372`} stroke="#42508f" strokeWidth="2" strokeDasharray="4 7" />
        <path d="M352 12Q392 130 352 250L366 254Q408 130 366 8Z" fill="#cfe8ff" stroke="#fff" strokeWidth="2" />
        <g stroke="#ffb92e" strokeWidth="3" fill="none" strokeLinejoin="round">
          {f ? (
            <>
              <path d={`M${x} ${tip}H${GLASS - 6}L${ix} ${lowY}`} />
              <path d={`M${x} ${tip}L${GLASS - 2} ${lowY}H${ix}`} opacity="0.7" />
            </>
          ) : (
            <path d={`M${x} ${tip}H${GLASS - 6}L${GLASS - 200} ${tip + (200 * TALL) / FOCUS}M${x} ${tip}L${GLASS - 4} ${AXIS}L${GLASS - 200} ${AXIS + (200 * TALL) / far}`} />
          )}
        </g>
        {/* The hand */}
        <g transform={`translate(${GLASS - HAND} 220)`}>
          <path d="M-58 -16Q-60 -26 -50 -25L-14 -10H18Q30 -34 41 -29Q48 -22 36 0Q29 16 16 22V80H-20V22Q-46 12 -58 -16Z" fill="#8a5534" stroke="#0b1230" strokeWidth="3" strokeLinejoin="round" />
          <path d="M-50 -16 -20 -3M-42 -4 -18 5" stroke="#0b1230" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M-25 42H21V80H-25Z" fill="#ffb92e" stroke="#0b1230" strokeWidth="3" />
          <path d="M-24 -62H24" stroke={got ? "#5cf2d6" : "#c5cef4"} strokeWidth="3" strokeDasharray="5 6" opacity={got ? 1 : 0.6} />
        </g>
        {f && f.size < 5 && (
          <g className={got ? "lula-pop" : ""} style={{ filter: "drop-shadow(0 0 8px #7fe0ff)" }}>
            <g transform={`rotate(180 ${ix} ${AXIS})`}>
              <Rocket x={ix} k={f.size} ghost />
            </g>
          </g>
        )}
        <Rocket x={x} k={1} />
        <text x={x} y={AXIS + 24} textAnchor="middle" fontSize="14" fontWeight="700" fill="#fbf1e3">
          real
        </text>
      </svg>
      <Bench>
        <Dial name="Distance from the mirror" value={far} show={`${Math.round(far / 5)} cm`} min={50} max={330} step={5} onChange={slide} />
        <Says>{!f ? "Too close. The light spreads out and never comes back together." : got ? "It's floating over your hand, and it's upside down. Curved mirrors do that." : near > 0 ? `The picture is ${f.size > 1.05 ? "big, but it's " : ""}too far from the mirror. Slide the rocket back.` : "The picture is too close to the mirror. Slide the rocket in."}</Says>
      </Bench>
    </div>
  );
}
