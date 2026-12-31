"use client";

// Garrett Morgan's signal at rush hour. Same rules as the one for Littles, faster.

import { useState } from "react";
import { isClear, startCrossing, stepCrossing, type Go } from "@/lib/lula/crossing";
import { RUSH } from "@/lib/lula/makers";
import { sfx } from "@/lib/lula/sound";
import { Roads } from "@/components/lula/wonder/crossing";
import { Bench, key, Says, useTick, type MachineProps } from "./parts";

export function Signal({ onWin }: MachineProps) {
  const [c, setC] = useState(startCrossing);
  const [left, setLeft] = useState(RUSH.seconds);
  const [on, setOn] = useState(false);
  const won = c.through.h >= RUSH.need && c.through.v >= RUSH.need;
  const over = c.bump || (left <= 0 && !won);
  useTick(on && !won && !over, (dt) => {
    const next = stepCrossing(c, dt);
    setC(next);
    setLeft(Math.max(0, left - dt));
    if (next.bump) sfx.wrong();
    else if (next.through.h >= RUSH.need && next.through.v >= RUSH.need) {
      sfx.win();
      onWin();
    }
  });
  const go = (g: Go) => {
    sfx.tick();
    setC((s) => ({ ...s, go: g }));
  };
  const count = (n: number) => Math.min(RUSH.need, n);
  return (
    <div>
      <div className="relative">
        <Roads c={c} night />
        <p className="lula-shout absolute left-0 top-0 bg-[var(--gold)] px-4 py-3 text-3xl tabular-nums text-[var(--ink)] sm:text-5xl">{Math.ceil(left)}</p>
      </div>
      <Bench>
        <dl className="grid grid-cols-2 gap-4 text-lg font-bold">
          {(["h", "v"] as const).map((k) => (
            <div key={k}>
              <dt>{k === "h" ? "Left road" : "Top road"}</dt>
              <dd className="mt-1 h-3 bg-[var(--deep)]">
                <span className="block h-full bg-[var(--gold)]" style={{ width: `${(100 * count(c.through[k])) / RUSH.need}%` }} />
                <span className="sr-only">
                  {count(c.through[k])} of {RUSH.need} cars
                </span>
              </dd>
            </div>
          ))}
        </dl>
        {!on || over ? (
          <button
            type="button"
            className="lula-btn w-full"
            onClick={() => {
              setC(startCrossing());
              setLeft(RUSH.seconds);
              setOn(true);
              sfx.tick();
            }}
          >
            {over ? "Try again" : "Start the clock"}
          </button>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <button type="button" className={key} aria-pressed={c.go === "h"} disabled={won} onClick={() => go("h")}>
              Left, go
            </button>
            <button type="button" className={key} aria-pressed={c.go === "none"} disabled={won} onClick={() => go("none")}>
              All stop
            </button>
            <button type="button" className={key} aria-pressed={c.go === "v"} disabled={won} onClick={() => go("v")}>
              Top, go
            </button>
          </div>
        )}
        <Says>{won ? `Done, with ${Math.ceil(left)} seconds left.` : c.bump ? "Crash. Somebody was still in the middle." : over ? "Time's up. Switch less often, and let more cars through each turn." : !on ? "The left road is already moving." : c.go === "none" ? (isClear(c) ? "Clear. Send somebody." : "Wait for the middle to empty.") : ""}</Says>
      </Bench>
    </div>
  );
}
