"use client";

// Mark Dean's bus: plug it in, and everybody waits their turn.

import { useState } from "react";
import { audio, drum, sfx } from "@/lib/lula/sound";
import { Bench, key, Says, useTick, type MachineProps } from "./parts";

const CARDS = [
  { id: "color", name: "Color card", color: "#ff9d76", does: "Now it has color." },
  { id: "sound", name: "Sound card", color: "#7fe0ff", does: "Now it can play a beat." },
  { id: "print", name: "Printer card", color: "#ffb92e", does: "Now it can print." },
] as const;
type CardId = (typeof CARDS)[number]["id"];

function beat() {
  const t = audio().currentTime + 0.05;
  [0, 0.5, 1].forEach((d) => drum.kick(t + d));
  [0.25, 0.75].forEach((d) => drum.snare(t + d));
  [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875].forEach((d) => drum.hat(t + d));
}

export function Bus({ onWin }: MachineProps) {
  const [inn, setIn] = useState<CardId[]>([]);
  const [turns, setTurns] = useState(false);
  const [t, setT] = useState(0);
  useTick(inn.length > 0, (dt) => setT((x) => (x + dt * 0.5) % 1000));
  const jam = inn.length > 1 && !turns;
  const has = (id: CardId) => inn.includes(id) && !jam;
  const done = inn.length === 3 && turns;
  const c = (on: string, off: string) => (has("color") ? on : off);
  const G = "#5fe08a";
  const plug = (id: CardId) => {
    sfx.snap();
    const next = inn.includes(id) ? inn.filter((x) => x !== id) : [...inn, id];
    setIn(next);
    if (id === "sound" && next.includes("sound") && (next.length < 2 || turns)) beat();
    if (next.length === 3 && turns) onWin();
  };
  return (
    <div>
      <svg viewBox="0 0 400 330" className="block w-full bg-[#223063]" role="img" aria-label={jam ? "The screen is scrambled. Messages are crashing on the shared path." : `A computer with ${inn.length} of 3 cards plugged in.`}>
        <path d="M0 296H400V330H0Z" fill="#8a5a36" />
        {/* Screen */}
        <rect x="26" y="14" width="218" height="150" rx="10" fill="#e4dcc6" stroke="#0b1230" strokeWidth="4" />
        <rect x="42" y="28" width="186" height="118" rx="8" fill="#06140c" />
        <clipPath id="crt">
          <rect x="42" y="28" width="186" height="118" rx="8" />
        </clipPath>
        <g clipPath="url(#crt)">
          {jam ? (
            Array.from({ length: 15 }, (_, i) => <rect key={i} x={42 + ((i * 53 + Math.floor(t * 14) * 37) % 150)} y={28 + i * 8} width={24 + ((i * 31 + Math.floor(t * 14) * 11) % 60)} height="6" fill={["#ff5a3c", "#5fe08a", "#fff"][i % 3]} />)
          ) : (
            <>
              {has("color") && <rect x="42" y="28" width="186" height="118" fill="#ff9d76" />}
              <circle cx="135" cy="94" r="32" fill={c("#ffd76a", "none")} stroke={c("none", G)} strokeWidth="2.5" />
              <path d="M42 108 82 74l32 34 36-26 40 34 38-22v54H42Z" fill={c("#7a3d8f", "#06140c")} stroke={c("none", G)} strokeWidth="2.5" />
              <path d="M42 124H228V146H42Z" fill={c("#2b6fb8", "#06140c")} stroke={c("none", G)} strokeWidth="2.5" />
              {has("sound") && [0, 1, 2, 3, 4, 5, 6, 7].map((i) => <rect key={i} x={54 + i * 21} y={140 - 10 - 16 * Math.abs(Math.sin(t * 9 + i * 1.3))} width="13" height={10 + 16 * Math.abs(Math.sin(t * 9 + i * 1.3))} fill={c("#fff", G)} />)}
            </>
          )}
        </g>
        <path d="M112 164h46v12h-46z" fill="#c9bfa4" />
        {/* Printer */}
        <g transform="translate(272 96)">
          {has("print") && (
            <g>
              <path d="M22 -66H88V14H22Z" fill="#fff" stroke="#0b1230" strokeWidth="3" />
              <circle cx="55" cy="-34" r="13" fill={c("#ffd76a", "#fff")} stroke="#0b1230" strokeWidth="2.5" />
              <path d="M28 -12 46 -30l12 14 12-9 14 13Z" fill={c("#7a3d8f", "#fff")} stroke="#0b1230" strokeWidth="2.5" strokeLinejoin="round" />
            </g>
          )}
          <rect x="4" y="8" width="102" height="50" rx="7" fill="#e4dcc6" stroke="#0b1230" strokeWidth="4" />
          <circle cx="90" cy="24" r="4.5" fill={has("print") ? "#5fe08a" : "#8d8570"} />
          <path d="M16 42h60" stroke="#8d8570" strokeWidth="5" />
        </g>
        {/* The open case: slots on one shared path */}
        <rect x="26" y="178" width="352" height="122" rx="8" fill="#e4dcc6" stroke="#0b1230" strokeWidth="4" />
        <rect x="40" y="190" width="324" height="98" rx="4" fill="#1d5a3b" />
        <rect x="52" y="262" width="300" height="12" rx="3" fill="#d6b24a" />
        <rect x="56" y="214" width="52" height="44" rx="4" fill="#0b1230" />
        <text x="82" y="241" textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff">
          Chip
        </text>
        <path d="M82 258v8" stroke="#d6b24a" strokeWidth="7" />
        {CARDS.map((card, i) => {
          const x = 150 + i * 70;
          const on = inn.includes(card.id);
          return (
            <g key={card.id}>
              <rect x={x - 5} y="250" width="58" height="12" rx="2" fill="#0b1230" />
              <g style={{ transform: on ? "none" : "translateY(-90px)", opacity: on ? 1 : 0, transition: "transform .3s, opacity .2s" }}>
                <path d={`M${x} 200h48v52H${x}z`} fill={card.color} stroke="#0b1230" strokeWidth="3" />
                <path d={`M${x + 8} 210h14v12H${x + 8}zM${x + 28} 210h12v26H${x + 28}zM${x + 8} 228h14v8H${x + 8}z`} fill="#0b1230" />
              </g>
            </g>
          );
        })}
        {inn.map((id, i) => {
          const slot = CARDS.findIndex((x) => x.id === id);
          const far = 174 + slot * 70;
          // Taking turns: one message on the path at a time. Otherwise, all at once.
          const phase = turns ? t * 1.6 - i : t * 1.6;
          const my = turns ? phase % inn.length : phase % 1;
          if (my < 0 || my > 1) return null;
          return (
            <g key={id}>
              <circle cx={far - (far - 82) * my} cy="268" r="8" fill={CARDS[slot].color} stroke="#0b1230" strokeWidth="2.5" />
              {jam && i === 0 && <path d="M120 250l7 11 12-6-4 12 13 5-13 5 4 12-12-6-7 11-6-11-12 6 4-12-13-5 13-5-4-12 12 6z" fill="#ff5a3c" stroke="#fff" strokeWidth="2" opacity={my > 0.5 ? 1 : 0.25} />}
            </g>
          );
        })}
      </svg>
      <Bench>
        <div className="grid gap-3 sm:grid-cols-3">
          {CARDS.map((card) => (
            <button key={card.id} type="button" className={key} aria-pressed={inn.includes(card.id)} onClick={() => plug(card.id)}>
              {card.name}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={`${key} w-full`}
          aria-pressed={turns}
          onClick={() => {
            setTurns(!turns);
            sfx.snap();
            if (!turns && inn.includes("sound")) beat();
            if (!turns && inn.length === 3) onWin();
          }}
        >
          {turns ? "Taking turns" : "Make them take turns"}
        </button>
        <Says>{done ? "Color, sound and paper, all at once." : jam ? "Crash! They're all talking at the same time." : inn.length ? CARDS.find((x) => x.id === inn.at(-1))!.does : "Right now it can only draw green lines."}</Says>
      </Bench>
    </div>
  );
}
