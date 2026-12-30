"use client";

// The four kids up front. The 3D world draws them; these are the buttons you
// press, with flat pictures standing in until it's ready (or when it can't run).

import { useState } from "react";
import { CREW, type CrewId } from "@/lib/lula/little/full-sync";
import { say } from "@/lib/lula/little/say";
import { callSolo, sync, useSync } from "@/lib/lula/little/sync-state";
import { sfx } from "@/lib/lula/sound";

export function Heroes() {
  const { armor, over } = useSync();
  const [last, setLast] = useState<CrewId | null>(null);
  const who = CREW.find((c) => c.id === (over ?? last));
  const all = armor.length === CREW.length;
  return (
    <div>
      <ul className="sync-row" data-big="true">
        {CREW.map((c) => {
          const up = armor.includes(c.id);
          const shown = up || over === c.id;
          return (
            <li key={c.id} className="w-full">
              <button
                type="button"
                data-kid={c.id}
                className="sync-hit"
                aria-pressed={up}
                aria-label={`${c.name}. ${up ? "Armor on. Tap to take it off" : "Tap to turn on the armor"}`}
                // A mouse only has to pass over them. A finger or a key taps.
                onPointerEnter={(e) => e.pointerType === "mouse" && sync.set({ over: c.id })}
                onPointerLeave={() => over === c.id && sync.set({ over: null })}
                onClick={() => {
                  sync.set({ armor: up ? armor.filter((x) => x !== c.id) : [...armor, c.id] });
                  setLast(c.id);
                  if (up) return sfx.tick();
                  if (armor.length === CREW.length - 1) callSolo();
                  sfx.win();
                  say(c.says);
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/images/lula/players/${c.id}-action${shown ? "-armor" : ""}.webp`} alt="" style={{ height: `${c.tall * 100}%` }} />
              </button>
              <span className="sync-name">{c.name}</span>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex min-h-24 items-center justify-center text-center">
        <p className="sync-say" aria-live="polite">
          {all ? "Whole crew, armor on. Now they're ready!" : who ? (armor.includes(who.id) || over === who.id ? who.says : who.does) : "Tap a kid. Watch the armor come on!"}
        </p>
      </div>
    </div>
  );
}
