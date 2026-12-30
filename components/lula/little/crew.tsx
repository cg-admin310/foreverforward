"use client";

// The Full Sync crew, on the Littles home page (posed from the 3D models: Design/Crew_Master_01/scripts/site).
// Point at one, or tap, and their armor sweeps up from their shoes. The Full Sync page has its own 3D crew in sync/.

import { useState } from "react";
import { CREW, type CrewId } from "@/lib/lula/little/full-sync";
import { say } from "@/lib/lula/little/say";
import { sfx } from "@/lib/lula/sound";

export function Crew() {
  const [on, setOn] = useState<CrewId[]>([]);
  const [over, setOver] = useState<CrewId | null>(null);
  const [last, setLast] = useState<CrewId | null>(null);
  const who = CREW.find((c) => c.id === (over ?? last));
  return (
    <div>
      <ul className="sync-row" data-big={false}>
        {CREW.map((c) => {
          const up = on.includes(c.id);
          return (
            <li key={c.id}>
              <button
                type="button"
                className="sync-kid"
                aria-pressed={up}
                data-armor={up || over === c.id}
                onPointerEnter={(e) => e.pointerType === "mouse" && setOver(c.id)}
                onPointerLeave={() => setOver(null)}
                aria-label={`${c.name}. ${up ? "Armor on. Tap to take it off" : "Tap to turn on the armor"}`}
                onClick={() => {
                  setOn((now) => (up ? now.filter((x) => x !== c.id) : [...now, c.id]));
                  setLast(c.id);
                  if (up) sfx.tick();
                  else sfx.win();
                  if (!up) say(c.says);
                }}
              >
                {(["action", "action-armor"] as const).map((k) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={k} src={`/images/lula/players/${c.id}-${k}.webp`} alt="" data-k={k} style={{ height: `${c.tall * 100}%` }} />
                ))}
              </button>
              <span className="mt-2 block text-center font-[family-name:var(--font-pop)] text-xl font-bold sm:text-3xl">{c.name}</span>
            </li>
          );
        })}
      </ul>
      <p className="mx-auto mt-3 min-h-16 max-w-xl text-center text-lg font-bold leading-snug sm:text-2xl" aria-live="polite">
        {who ? (on.includes(who.id) || over === who.id ? who.says : who.does) : "Tap a kid. Watch the armor come on!"}
      </p>
    </div>
  );
}
