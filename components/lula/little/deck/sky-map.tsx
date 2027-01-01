"use client";
/* eslint-disable @next/next/no-img-element -- small see-through pieces, already at the size they show */

// Activities: six floating islands to go to. A little robot flies from one to
// the next and says what's there, and goes wherever you point.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useCalm } from "@/components/lula/stage-box";
import { DECK } from "@/lib/lula/little/deck/deck";
import { cn } from "@/lib/utils";

const ART = "/images/lula/deck/sky";
/** Where each one floats, in percent across and down, and how wide: on a computer, then on a phone. */
const ISLANDS = [
  { id: "mystery", name: "Mystery Room", line: "Somebody's getting blamed. Find out what really happened.", href: `${DECK}/mystery`, at: [3, 35, 22], m: [0, 17, 50], d: 1.1 },
  { id: "games", name: "Games", line: "Code a robot. Crack a code. Spot the trick.", href: "#games", at: [29.5, 5, 25], m: [45, 26, 55], d: 0.7 },
  { id: "center", name: "LULA Center", line: "Run the rooftops, then fly.", href: `${DECK}/city`, at: [65, 6, 28.5], m: [1, 41, 60], d: 1.5 },
  { id: "build", name: "Build Lab", line: "Build it. Test it. Change one thing.", href: "#builds", at: [27, 53, 22], m: [47, 55, 53], d: 1.3 },
  { id: "comic", name: "Comic Studio", line: "Four panels. Your story.", href: `${DECK}/make/comic`, at: [53, 50, 20], m: [1, 68, 50], d: 0.9 },
  { id: "puzzles", name: "Puzzles to print", line: "Mazes and more, for the car.", href: "#print", at: [77, 52, 20], m: [48, 81, 51], d: 1.2 },
] as const;
const STARS = Array.from({ length: 34 }, (_, i) => ({ left: (i * 61.8) % 100, top: (i * 37.3) % 58, s: 2 + (i % 3), d: (i * 0.7) % 6 }));

export function SkyMap() {
  const box = useRef<HTMLElement>(null);
  const calm = useCalm();
  const [at, setAt] = useState(1);
  const [held, setHeld] = useState(false);
  const [paused, setPaused] = useState(false);
  const [seen, setSeen] = useState(true);
  const still = calm || paused;
  useEffect(() => {
    const eye = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    eye.observe(box.current!);
    return () => eye.disconnect();
  }, []);
  const touring = !still && !held && seen;
  useEffect(() => {
    if (!touring) return;
    const t = setInterval(() => setAt((n) => (n + 1) % ISLANDS.length), 4200);
    return () => clearInterval(t);
  }, [touring]);
  const now = ISLANDS[at];
  const robot = { "--x": `${now.at[0] + now.at[2] * 0.62}%`, "--y": `${Math.max(0, now.at[1] - 3)}%`, "--mx": `${Math.min(80, now.m[0] + now.m[2] * 0.6)}%`, "--my": `${now.m[1] - 1.5}%` } as React.CSSProperties;
  return (
    <section
      ref={box}
      className={cn("sky-map", (still || !seen) && "is-still")}
      aria-labelledby="activities"
      onPointerMove={(e) => {
        if (still || e.pointerType !== "mouse") return;
        const b = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--px", String((e.clientX - b.left) / b.width - 0.5));
        e.currentTarget.style.setProperty("--py", String((e.clientY - b.top) / b.height - 0.5));
      }}
    >
      <div aria-hidden className="absolute inset-0 overflow-hidden">
        {STARS.map((s, i) => <i key={i} className="sky-star" style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.s, height: s.s, animationDelay: `-${s.d}s` }} />)}
        <i className="sky-moon" />
        <i className="sky-cloud is-far" />
        <span className="sky-cross is-airship"><img src={`${ART}/airship.webp`} alt="" /></span>
        <span className="sky-cross is-tram"><img src={`${ART}/tram.webp`} alt="" /></span>
        <span className="sky-cross is-drone"><img src={`${ART}/drone.webp`} alt="" /></span>
      </div>
      <div className="sky-in">
        <div className="sky-words">
          <h1 id="activities" className="text-5xl sm:text-7xl">Activities</h1>
          <p className="mt-2 text-xl font-semibold sm:text-2xl">Pick an island.</p>
          <button type="button" className="deck-round mt-4" hidden={calm} aria-label={paused ? "Start the sky moving" : "Hold the sky still"} onClick={() => setPaused(!paused)}>
            {paused ? <Play className="h-5 w-5 fill-current" aria-hidden /> : <Pause className="h-5 w-5 fill-current" aria-hidden />}
          </button>
        </div>
        <ul>
          {ISLANDS.map((i, n) => (
            <li key={i.id} className={cn("sky-isle", n === at && "is-on")} style={{ "--x": `${i.at[0]}%`, "--y": `${i.at[1]}%`, "--w": `${i.at[2]}%`, "--mx": `${i.m[0]}%`, "--my": `${i.m[1]}%`, "--mw": `${i.m[2]}%`, "--d": i.d, "--t": `${-n * 1.7}s` } as React.CSSProperties}>
              <Link
                href={i.href}
                onPointerEnter={(e) => e.pointerType === "mouse" && (setAt(n), setHeld(true))}
                onPointerLeave={() => setHeld(false)}
                onFocus={() => (setAt(n), setHeld(true))}
                onBlur={() => setHeld(false)}
              >
                <span className="sky-bob">
                  <img src={`${ART}/${i.id}.webp`} alt="" />
                  <span className="sky-sign">
                    <b>{i.name}</b>
                    <small>{i.line}</small>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <span aria-hidden className="sky-robot" style={robot}><img src={`${ART}/helper.webp`} alt="" /></span>
        <span aria-hidden className="sky-lantern" style={{ left: "25%", top: "21%" }}><img src={`${ART}/lantern.webp`} alt="" /></span>
        <span aria-hidden className="sky-lantern is-b" style={{ left: "95%", top: "44%" }}><img src={`${ART}/lantern.webp`} alt="" /></span>
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <i className="sky-cloud is-near" />
        <span className="sky-cross is-plane"><img src={`${ART}/plane.webp`} alt="" /></span>
      </div>
    </section>
  );
}
