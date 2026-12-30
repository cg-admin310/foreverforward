"use client";

// Your planet, how it's doing, and what each subject has grown on it.

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { BUCKETS, levelOf, totalPoints, type BucketId } from "@/lib/lula/buckets";
import { GAMES } from "@/lib/lula/catalog";
import { LITTLE } from "@/lib/lula/little/games";
import { countPlants, GROWS, health, moons, mood, quietest, type Mood } from "@/lib/lula/planet";
import { useLula } from "@/lib/lula/progress";
import { StageBox } from "@/components/lula/stage-box";

const PlanetStage = dynamic(() => import("./planet-stage"), { ssr: false });

const SAY: Record<Mood, { title: string; line: string }> = {
  new: { title: "It's just a sprout", line: "Learn one thing and watch what comes up." },
  well: { title: "It's growing well", line: "Keep learning and it keeps growing." },
  thirsty: { title: "It's getting thirsty", line: "It's been over a week. Learn one thing and it perks right up." },
  wilting: { title: "It's wilting", line: "You haven't lost anything. Learn one thing and it all comes back." },
};
const say = (n: number, id: BucketId) => `${n} ${n === 1 ? GROWS[id].one : GROWS[id].many}`;

export function MyPlanet({ little = false }: { little?: boolean }) {
  const save = useLula();
  const [now] = useState(() => Date.now());
  const h = health(save.learned, now);
  const m = mood(save, now);
  const games = little ? LITTLE.map((g) => ({ ...g, href: `/lula/little/${g.id}` })) : GAMES.filter((g) => !g.fun).map((g) => ({ ...g, href: `/lula/play/${g.id}` }));
  const first = (id: BucketId) => games.find((g) => g.bucket === id);
  const next = first(quietest(save.points, games.map((g) => g.bucket)))!;
  const around = moons(save.credits);
  return (
    <div className="grid items-center gap-x-10 gap-y-8 lg:grid-cols-[1.15fr_1fr]">
      <div className="lula-space relative h-[23rem] overflow-hidden rounded-2xl sm:h-[30rem] lg:h-[34rem]">
        <StageBox label={`Your planet, floating in glass. ${SAY[m].title}. It has ${BUCKETS.map((b) => say(countPlants(save.points[b.id]), b.id)).join(", ")}.`} scene={PlanetStage} with={{ points: save.points, credits: save.credits, health: h }} />
      </div>
      <div>
        <h3 className="lula-shout text-3xl sm:text-4xl">{SAY[m].title}</h3>
        <p className="mt-2 text-lg">{SAY[m].line}</p>
        <p className="mt-1 font-semibold">
          Level {levelOf(totalPoints(save.points)).level} planet{around > 0 && `, with ${around} ${around === 1 ? "moon" : "moons"}`}
        </p>
        <ul className="mt-5 divide-y divide-[var(--line)]">
          {BUCKETS.map((b) => {
            const n = countPlants(save.points[b.id]);
            const g = first(b.id);
            const row = (
              <>
                <span aria-hidden className="h-9 w-3 shrink-0 -skew-x-12" style={{ background: b.color }} />
                <span className="flex-1 leading-tight">
                  <span className="block text-lg font-bold underline-offset-4 group-hover:underline">{b.name}</span>
                  <span className="block text-[var(--soft)]">{n ? say(n, b.id) : `Grows ${GROWS[b.id].many}`}</span>
                </span>
                <span className="text-right font-bold tabular-nums">{save.points[b.id].toLocaleString("en-US")} points</span>
              </>
            );
            return (
              <li key={b.id}>
                {g ? (
                  <Link href={g.href} className="group flex min-h-14 items-center gap-4 py-2.5">
                    {row}
                    <span className="sr-only">. Play {g.name}</span>
                  </Link>
                ) : (
                  <div className="flex min-h-14 items-center gap-4 py-2.5">{row}</div>
                )}
              </li>
            );
          })}
        </ul>
        <Link href={next.href} className="lula-btn mt-6 text-lg">
          {m === "thirsty" || m === "wilting" ? "Bring it back" : `Grow a ${GROWS[next.bucket].one}`}: play {next.name}
        </Link>
      </div>
    </div>
  );
}
