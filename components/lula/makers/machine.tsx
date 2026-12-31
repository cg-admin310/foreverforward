"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import type { MakerId } from "@/lib/lula/museum";
import { maker, makerKey, MAKER_POINTS } from "@/lib/lula/museum";
import { award, countPlay, doneOnce } from "@/lib/lula/progress";
import type { MachineProps } from "./parts";

const wait = () => <div className="aspect-square w-full bg-[var(--panel)]" />;
const MACHINES: Record<MakerId, React.ComponentType<MachineProps>> = {
  lawson: dynamic(() => import("./channel-f").then((m) => m.ChannelF), { loading: wait }),
  west: dynamic(() => import("./gps").then((m) => m.Gps), { loading: wait }),
  johnson: dynamic(() => import("./orbit").then((m) => m.Orbit), { loading: wait }),
  brown: dynamic(() => import("./door").then((m) => m.Door), { loading: wait }),
  dean: dynamic(() => import("./bus").then((m) => m.Bus), { loading: wait }),
  thomas: dynamic(() => import("./mirror").then((m) => m.Mirror), { loading: wait }),
  morgan: dynamic(() => import("./signal").then((m) => m.Signal), { loading: wait }),
};

/** The invention, working. Pays once, the first time you get it to do its job. */
export function MakerMachine({ id }: { id: MakerId }) {
  const e = maker(id)!;
  const [won, setWon] = useState<number | null>(null);
  const Run = MACHINES[id];
  const win = useCallback(() => {
    const first = doneOnce(makerKey(id));
    if (first) {
      countPlay(makerKey(id));
      award(e.bucket, MAKER_POINTS, { title: e.title, skill: e.skill });
    }
    setWon((was) => was ?? (first ? MAKER_POINTS : 0));
  }, [id, e.bucket]);
  return (
    <div>
      <Run onWin={win} />
      <div aria-live="polite">
        {won !== null && (
          <div className="bg-[var(--gold)] p-5 text-[var(--ink)] sm:p-6">
            <p className="lula-shout lula-pop text-3xl">{won ? `It works. +${won}` : "It works"}</p>
            <p className="mt-2 text-lg font-semibold leading-snug">{e.won}</p>
          </div>
        )}
      </div>
    </div>
  );
}
