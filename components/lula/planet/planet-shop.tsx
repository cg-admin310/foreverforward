"use client";

// Things for the planet. Learning points buy them; money can't.

import { useState } from "react";
import { cn } from "@/lib/utils";
import { GIFTS } from "@/lib/lula/level";
import { THINGS } from "@/lib/lula/planet";
import { buyForPlanet, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { balance } from "@/lib/lula/wallet";

export function PlanetShop() {
  const save = useLula();
  const have = balance(save);
  const [said, setSaid] = useState("");
  return (
    <section aria-labelledby="planet-shop">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h3 id="planet-shop" className="lula-shout text-3xl">Add something to it</h3>
        <p className="font-bold">You have {have.toLocaleString("en-US")} points</p>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {THINGS.map((t, i) => {
          const mine = save.owned.includes(`world:${i}`);
          const short = t.price - have;
          return (
            <li key={t.name}>
              <button
                type="button"
                disabled={mine || short > 0}
                onClick={() => {
                  if (!buyForPlanet(i)) return;
                  sfx.win();
                  setSaid(`${t.name} is on your planet now.`);
                }}
                className={cn("flex h-full min-h-28 w-full flex-col rounded-2xl bg-[var(--panel)] p-4 text-left enabled:hover:bg-[var(--line)]", mine && "outline-2 -outline-offset-2 outline-[var(--coral)]")}
              >
                <span className="text-lg font-bold leading-tight">{t.name}</span>
                <span className="mt-1 flex-1 text-[15px] leading-snug text-[var(--soft)]">{t.about}{!mine && `. Free at level ${GIFTS[i].level}`}</span>
                <span className="mt-3 font-bold">{mine ? "On your planet" : short > 0 ? `${t.price} points, ${short} to go` : `Get it for ${t.price}`}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p role="status" className="mt-3 min-h-6 font-semibold">{said}</p>
    </section>
  );
}
