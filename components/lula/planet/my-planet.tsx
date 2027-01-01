"use client";

// Your planet, how it's doing, and what each subject has grown on it.

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { BUCKETS, type BucketId } from "@/lib/lula/buckets";
import { GAMES } from "@/lib/lula/catalog";
import { CLUB, openHouse, solved } from "@/lib/lula/little/club";
import { FACTORY, NAMES, openBot } from "@/lib/lula/little/factory";
import { CALLS, RESCUE, saved } from "@/lib/lula/little/rescue";
import { useDay } from "@/components/lula/levels";
import { levelOf, levelPoints } from "@/lib/lula/level";
import { daysDone, openShop, shopName, STORE } from "@/lib/lula/little/store";
import { finished, jobKey, WEATHER } from "@/lib/lula/little/weather";
import { LITTLE } from "@/lib/lula/little/games";
import { countPlants, GROWS, health, moons, mood, quietest, THINGS, thingsOn, type Mood } from "@/lib/lula/planet";
import { useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";
import { StageBox } from "@/components/lula/stage-box";
import { PlanetShop } from "./planet-shop";

const PlanetStage = dynamic(() => import("./planet-stage"), { ssr: false });

const SAY: Record<Mood, { title: string; line: string }> = {
  new: { title: "It's brand new", line: "Learn one thing and watch what comes up." },
  well: { title: "It's growing well", line: "Keep learning and it keeps growing." },
  thirsty: { title: "It's getting thirsty", line: "It's been over a week. Learn one thing and it perks right up." },
  wilting: { title: "It's wilting", line: "You haven't lost anything. Learn one thing and it all comes back." },
};
const say = (n: number, id: BucketId) => `${n} ${n === 1 ? GROWS[id].one : GROWS[id].many}`;

const and = (names: string[]) => names.join(", ").replace(/, ([^,]*)$/, " and $1");
/** Everything there is to say about a kid's own planet, and what the 3D one needs. */
export function usePlanet() {
  const save = useLula();
  const [pokes, setPokes] = useState(0);
  const [now] = useState(() => Date.now());
  const m = mood(save, now);
  const rescued = saved(save.done);
  const shop = openShop(save.store);
  const cases = solved(save.done).length;
  const grown = finished(save.done);
  const label = `Your planet, glowing from the inside. ${SAY[m].title}. It has ${BUCKETS.map((b) => say(countPlants(save.points[b.id]), b.id)).join(", ")}${save.owned.some((o) => o.startsWith("world:")) ? `, and ${thingsOn(save.owned).map((i) => THINGS[i].name.toLowerCase()).join(", ")}` : ""}.`;
  return {
    save,
    mood: m,
    says: SAY[m],
    around: moons(save.credits),
    robots: save.bots.map(openBot).flatMap((b) => (b ? [NAMES[b.name]] : [])),
    rescued,
    shop,
    cases,
    grown,
    hi: () => (sfx.right(), setPokes((n) => n + 1)),
    stage: { label, scene: PlanetStage, with: { seed: save.land, points: save.points, credits: save.credits, health: health(save.learned, now), owned: save.owned, bots: save.bots, found: rescued.map((c) => c.id), store: save.store, days: daysDone(save.done), club: save.club, cases, weather: grown.map(jobKey), sky: save.sky, pokes } },
  };
}

/** Who and what is on it because of something they did. */
export function LivesHere({ p }: { p: ReturnType<typeof usePlanet> }) {
  const { save, robots, rescued, shop, cases, grown } = p;
  return (
    <>
      {robots.length > 0 && <p className="mt-3 text-lg font-semibold">{and(robots)} {robots.length === 1 ? "lives" : "live"} here now. You built {robots.length === 1 ? "that robot" : "those robots"}!</p>}
      {rescued.length > 0 && <p className="mt-3 text-lg font-semibold">{and(rescued.slice(-3).map((c) => c.robot))} {rescued.length === 1 ? "is" : "are"} out for a drive. You and Mango brought {rescued.length === CALLS.length ? "all ten robots" : rescued.length === 1 ? "one robot" : `${rescued.length} robots`} home.</p>}
      {shop && <p className="mt-3 text-lg font-semibold">{shopName(shop)} is open for business. That&apos;s your store!</p>}
      {openHouse(save.club) && <p className="mt-3 text-lg font-semibold">Your detective clubhouse is here{cases > 0 && `, with ${cases} ${cases === 1 ? "case" : "cases"} solved`}.</p>}
      {grown.length > 0 && <p className="mt-3 text-lg font-semibold">Your weather garden has {and(grown.slice(-3).map((g) => g.gift))}.</p>}
    </>
  );
}

export function MyPlanet({ little = false, home = false }: { little?: boolean; /** On the home base: a big planet, and the rest in short. */ home?: boolean }) {
  const p = usePlanet();
  const { save, mood: m, around, robots, rescued, shop, cases, grown, hi, stage } = p;
  // What it says is on the device. Nothing shows until that loads.
  const known = useDay() ? "" : "invisible";
  const games = little ? LITTLE.map((g) => ({ ...g, href: `/lula/little/${g.id}` })) : GAMES.filter((g) => !g.fun).map((g) => ({ ...g, href: `/lula/play/${g.id}` }));
  const first = (id: BucketId) => games.find((g) => g.bucket === id);
  const next = first(quietest(save.points, games.map((g) => g.bucket)))!;
  return (
    <div className={cn("grid gap-x-10", home ? "items-center" : "items-start", home ? "gap-y-5" : "gap-y-8 lg:grid-cols-[1.15fr_1fr]")}>
      <div className="lula-space relative h-[23rem] overflow-hidden rounded-2xl sm:h-[30rem] lg:h-[34rem]">
        <StageBox {...stage} onTap={hi} />
        <button type="button" onClick={hi} className="absolute bottom-4 left-4 min-h-12 rounded-xl bg-[var(--panel)] px-4 font-bold hover:bg-[var(--line)]">
          Say hi
        </button>
      </div>
      <div>
        <h3 className={cn("lula-shout text-3xl sm:text-4xl", known)}>{SAY[m].title}</h3>
        <p className={cn("mt-2 text-lg", known)}>{SAY[m].line}</p>
        <p className={cn("mt-1 font-semibold", known)}>
          Level {levelOf(levelPoints(save)).level} planet{around > 0 && `, with ${around} ${around === 1 ? "moon" : "moons"}`}
        </p>
        <LivesHere p={p} />
        {little && (
          <div className="mt-4 flex flex-wrap gap-3">
          <Link href={FACTORY.href} className="little-btn little-btn-gold">
            {robots.length ? "Build another robot" : "Build a robot to live here"}
          </Link>
          <Link href={RESCUE.href} className="little-btn little-btn-plain">
            {rescued.length ? "Rescue another one" : "Rescue a lost robot"}
          </Link>
          <Link href={STORE.href} className="little-btn little-btn-plain">
            {shop ? "Run my store" : "Open a store"}
          </Link>
          <Link href={CLUB.href} className="little-btn little-btn-plain">
            {cases ? "Solve another case" : "Solve a mystery"}
          </Link>
          <Link href={WEATHER.href} className="little-btn little-btn-plain">
            {grown.length ? "Change the weather" : "Try the Weather Machine"}
          </Link>
          </div>
        )}
        {home ? (
          <p className="mt-3 text-lg text-[var(--soft)]">Growing on it: {BUCKETS.filter((b) => save.points[b.id]).map((b) => say(countPlants(save.points[b.id]), b.id)).join(", ") || "one brave sprout, so far"}.</p>
        ) : <ul className="mt-5 divide-y divide-[var(--line)]">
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
        </ul>}
        {!home && <Link href={next.href} className="lula-btn mt-6 text-lg">
          {m === "thirsty" || m === "wilting" ? "Bring it back" : `Grow a ${GROWS[next.bucket].one}`}: play {next.name}
        </Link>}
      </div>
      {home ? (
        <details>
          <summary className="inline-flex min-h-12 cursor-pointer items-center rounded-xl bg-[var(--panel)] px-5 text-lg font-bold hover:bg-[var(--line)]">Shop for your planet</summary>
          <div className="mt-6">
            <PlanetShop />
          </div>
        </details>
      ) : (
        <div className="lg:col-span-2">
          <PlanetShop />
        </div>
      )}
    </div>
  );
}
