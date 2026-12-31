"use client";
import { finishSyncTask } from "@/lib/lula/little/sync-learning";

// The four job games drawn flat, for computers that can't run 3D.

import { useState } from "react";
import { cn } from "@/lib/utils";
import { say } from "@/lib/lula/little/say";
import { sfx } from "@/lib/lula/sound";

const Done = ({ children, again, label = "Do it again" }: { children: React.ReactNode; again: () => void; label?: string }) => (
  <div className="toy-done">
    <p>{children}</p>
    <button type="button" className="little-btn little-btn-plain" onClick={again}>
      {label}
    </button>
  </div>
);

const HOUSES = [[12, 56], [31, 27], [50, 58], [69, 25], [88, 55]] as const;
const WALLS = ["#ff7a59", "#fffdf5", "#8fd8f2", "#ffb92e", "#a7dc8a"];
export function FlatWires() {
  const [way, setWay] = useState<number[]>([]);
  const done = way.length === HOUSES.length;
  return (
    <div className="toy bg-[#0f2358]">
      <svg viewBox="0 0 100 60" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        {way.slice(1).map((h, i) => {
          const [a, b] = [HOUSES[way[i]], HOUSES[h]];
          const d = `M${a[0]} ${a[1] * 0.6} Q${(a[0] + b[0]) / 2} ${Math.max(a[1], b[1]) * 0.6 + 13} ${b[0]} ${b[1] * 0.6}`;
          return (
            <g key={h} fill="none" strokeLinecap="round">
              <path d={d} stroke="#17b8c4" strokeWidth="5" vectorEffect="non-scaling-stroke" className="toy-wire" />
              {done && <path d={d} stroke="#fff3c4" strokeWidth="5" vectorEffect="non-scaling-stroke" className="toy-pulse" />}
            </g>
          );
        })}
      </svg>
      {HOUSES.map(([x, y], i) => {
        const on = way.includes(i);
        return (
          <button
            key={i}
            type="button"
            className="toy-bit w-[17%] min-w-14"
            style={{ left: `${x}%`, top: `${y}%` }}
            aria-pressed={on}
            aria-label={`House ${i + 1}. ${on ? "Online" : "No internet yet"}`}
            onClick={() => {
              if (on) return;
              setWay([...way, i]);
              if (way.length < HOUSES.length - 1) return sfx.right();
              sfx.win();
              finishSyncTask("wires","Flat");
              say("The whole block is online!");
            }}
          >
            <svg viewBox="0 -8 60 68" aria-hidden>
              <path d="M8 28 30 9l22 19v24a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" fill={WALLS[i]} />
              <path d="M4 30 30 7l26 23" fill="none" stroke="#fffdf5" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="15" y="32" width="12" height="12" rx="2" fill="#ffe27a" />
              <rect x="33" y="32" width="12" height="24" rx="2" fill="#ffe27a" />
              {on && <path d="M22 5a11 11 0 0 1 16 0M17-1a19 19 0 0 1 26 0" fill="none" stroke="#5fe9f0" strokeWidth="4" strokeLinecap="round" />}
            </svg>
          </button>
        );
      })}
      {done && <Done again={() => setWay([])}>The whole block is online!</Done>}
    </div>
  );
}

const TRICKS = [
  { id: "pip", name: "Pip", fake: "Plp", at: 2, why: "That says P, L, P. A letter got swapped!" },
  { id: "echo", name: "Echo", fake: "Ecno", at: 0, why: "Look close. The H turned into an N!" },
  { id: "sprig", name: "Sprig", fake: "Spring", at: 3, why: "Spring has an extra N. Sneaky!" },
  { id: "skim", name: "Skim", fake: "Skin", at: 1, why: "That says skin, not Skim!" },
];
export function FlatCopycat() {
  const [firsts,setFirsts] = useState(0);
  const [round, setRound] = useState(0);
  const [got, setGot] = useState<number | null>(null);
  const [miss, setMiss] = useState<number | null>(null);
  const r = TRICKS[round];
  return (
    <div className="toy flex items-start justify-center bg-[#cfeeff]">
      <ul className="grid w-full grid-cols-2 gap-3 p-4 pb-24 sm:grid-cols-4 sm:gap-4 sm:p-6 sm:pt-10">
        {[0, 1, 2, 3].map((i) => (
          <li key={`${round}-${i}`}>
            <button
              type="button"
              className={cn("toy-tag", got === i && "is-got", miss === i && "is-miss")}
              onClick={() => {
                if (got !== null) return;
                if (i === r.at) {
                  const score = firsts + Number(miss===null);
                  const last = round===TRICKS.length-1;
                  if(last) finishSyncTask("copycat","Flat",{right:score,of:TRICKS.length});
                  setFirsts(last ? 0 : score);
                  setGot(i);
                  setMiss(null);
                  sfx.win();
                  say(`You caught it! ${r.why}`);
                } else {
                  setMiss(i);
                  sfx.wrong();
                }
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/images/lula/solo/${r.id}.webp`} alt="" />
              <span>{i === r.at ? r.fake : r.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {got !== null ? (
        <Done
          label="Another one"
          again={() => {
            setRound((round + 1) % TRICKS.length);
            setGot(null);
          }}
        >
          {r.why}
        </Done>
      ) : (
        <p className="toy-hint" aria-live="polite">{miss === null ? `The real name is ${r.name}.` : `That one really is ${r.name}. Look again!`}</p>
      )}
    </div>
  );
}

const THINGS = [
  { name: "drawing", art: <><rect x="6" y="6" width="48" height="48" rx="7" fill="#fffdf5" /><circle cx="22" cy="23" r="7" fill="#ffb92e" /><path d="M10 48 25 32l9 9 8-9 10 16z" fill="#4fae4a" /></> },
  { name: "song", art: <><rect x="6" y="6" width="48" height="48" rx="7" fill="#ffb92e" /><path d="M24 42V19l19-5v23" fill="none" stroke="#101d38" strokeWidth="4.500" strokeLinejoin="round" /><ellipse cx="19" cy="42" rx="6" ry="5" fill="#101d38" /><ellipse cx="38" cy="37" rx="6" ry="5" fill="#101d38" /></> },
  { name: "story", art: <><rect x="6" y="6" width="48" height="48" rx="7" fill="#ff7a59" /><path d="M16 19h28M16 28h28M16 37h18" stroke="#fffdf5" strokeWidth="5" strokeLinecap="round" /></> },
];
export function FlatCloud() {
  const [up, setUp] = useState<number[]>([]);
  const [step, setStep] = useState<"send" | "splash" | "back">("send");
  const full = up.length === THINGS.length;
  return (
    <div className="toy bg-[linear-gradient(#5cbfee,#d9f3ff)]">
      <svg viewBox="0 0 200 90" className={cn("toy-cloud", full && "is-full")} aria-hidden>
        <path d="M46 82a30 30 0 0 1-3-59A40 40 0 0 1 118 15a34 34 0 0 1 46 24 22 22 0 0 1-4 43z" fill="#fff" />
      </svg>
      <div className={cn("toy-tablet", step === "splash" && "is-wet")} aria-hidden />
      {THINGS.map((t, i) => {
        const sent = up.includes(i);
        return (
          <button
            key={t.name}
            type="button"
            disabled={sent}
            className="toy-bit toy-file w-[13%] min-w-12"
            style={{ left: `${33 + i * 17}%`, top: sent && step !== "back" ? "27%" : "72%" }}
            aria-label={sent ? `The ${t.name} is in the cloud` : `Send the ${t.name} to the cloud`}
            onClick={() => {
              setUp([...up, i]);
              sfx.right();
            }}
          >
            <svg viewBox="0 0 60 60" aria-hidden>{t.art}</svg>
          </button>
        );
      })}
      {full && step === "send" && <Done label="Uh-oh, juice!" again={() => (setStep("splash"), sfx.wrong())}>All three are safe up there.</Done>}
      {step === "splash" && <Done label="Bring them back" again={() => (setStep("back"), finishSyncTask("cloud","Flat"), sfx.win(), say("Nothing got lost. That's why people back things up."))}>The tablet got soaked!</Done>}
      {step === "back" && <Done again={() => (setStep("send"), setUp([]))}>New tablet, and nothing got lost.</Done>}
    </div>
  );
}

const HEADS = [
  <g key="a"><path d="M60 14V4" stroke="#101d38" strokeWidth="4" /><circle cx="60" cy="5" r="5" fill="#e8604a" /><rect x="32" y="14" width="56" height="42" rx="18" fill="#ffb92e" /><rect x="40" y="24" width="40" height="22" rx="11" fill="#101d38" /><circle cx="51" cy="35" r="5" fill="#7ff0e4" /><circle cx="69" cy="35" r="5" fill="#7ff0e4" /></g>,
  <g key="b"><path d="M38 20 30 2l18 10zM82 20l8-18-18 10z" fill="#2f6fd0" /><circle cx="60" cy="33" r="25" fill="#2f6fd0" /><circle cx="60" cy="33" r="16" fill="#101d38" /><circle cx="60" cy="33" r="8" fill="#7ff0e4" /></g>,
  <g key="c"><path d="M30 34a30 30 0 0 1 60 0v22H30z" fill="#ff7a59" /><path d="M41 38c5-8 11-8 15 0M64 38c5-8 11-8 15 0" fill="none" stroke="#101d38" strokeWidth="5" strokeLinecap="round" /><path d="M46 48h28" stroke="#fffdf5" strokeWidth="5" strokeLinecap="round" /></g>,
];
const BODIES = [
  <g key="a"><path d="M30 72 12 92M90 72l18 20" stroke="#8a94ad" strokeWidth="9" strokeLinecap="round" /><circle cx="11" cy="94" r="8" fill="#101d38" /><circle cx="109" cy="94" r="8" fill="#101d38" /><rect x="29" y="58" width="62" height="50" rx="16" fill="#fffdf5" /><circle cx="60" cy="83" r="13" fill="#ffb92e" /></g>,
  <g key="b"><path d="M34 74C10 60 8 80 6 66M86 74c24-14 26 6 28-8" fill="none" stroke="#4fae4a" strokeWidth="9" strokeLinecap="round" /><path d="M30 58h60l-9 50H39z" fill="#4fae4a" /><path d="M42 72h36M44 84h32M47 96h26" stroke="#fffdf5" strokeWidth="4" strokeLinecap="round" /></g>,
  <g key="c"><path d="M24 78 4 70l-1 22zM96 78l20-8 1 22z" fill="#17b8c4" /><circle cx="60" cy="83" r="26" fill="#17b8c4" /><path d="m64 66-14 20h11l-5 15 15-21H60z" fill="#ffe27a" /></g>,
];
const FEET = [
  <g key="a"><path d="M47 108v22M73 108v22" stroke="#8a94ad" strokeWidth="9" /><path d="M30 142c0-10 6-13 14-13h9v13zM67 129h9c8 0 14 3 14 13H67z" fill="#e8604a" /></g>,
  <g key="b"><rect x="24" y="110" width="72" height="32" rx="16" fill="#101d38" /><circle cx="41" cy="126" r="8" fill="#8a94ad" /><circle cx="60" cy="126" r="8" fill="#8a94ad" /><circle cx="79" cy="126" r="8" fill="#8a94ad" /></g>,
  <g key="c"><path d="M42 108h36l6 14H36z" fill="#2f6fd0" /><path d="M43 124c2 14 7 14 9 0zM56 124c2 20 6 20 8 0zM68 124c2 14 7 14 9 0z" fill="#ffb92e" /></g>,
];
const PARTS = [
  { name: "head", list: HEADS, box: "20 0 80 57" },
  { name: "body", list: BODIES, box: "0 57 120 52" },
  { name: "feet", list: FEET, box: "20 109 80 36" },
];
export function FlatRobot() {
  const [on, setOn] = useState([0, 1, 2]);
  const [changed,setChanged] = useState(false);
  const [dance, setDance] = useState(0);
  return (
    <div className="toy flex items-center justify-center gap-4 bg-[#ffe9b0] pb-2">
      <div key={dance} className={cn("toy-bot", dance > 0 && "is-dancing")}>
        {PARTS.map((p, i) => (
          <button
            key={p.name}
            type="button"
            aria-label={`Swap the ${p.name}. Now showing number ${on[i] + 1} of 3`}
            onClick={() => {
              setChanged(true);
              setOn(on.map((v, k) => (k === i ? (v + 1) % 3 : v)));
              sfx.tick();
            }}
          >
            <svg key={on[i]} viewBox={p.box} aria-hidden className="toy-swap" style={{ aspectRatio: p.box.split(" ").slice(2).join("/"), width: i === 1 ? "100%" : "66.700%" }}>
              {p.list[on[i]]}
            </svg>
          </button>
        ))}
      </div>
      <button type="button" className="little-btn little-btn-plain" onClick={() => { if(changed) finishSyncTask("robot","Flat"); setChanged(false); setDance(dance + 1); sfx.win(); }}>
        Make it dance
      </button>
    </div>
  );
}
