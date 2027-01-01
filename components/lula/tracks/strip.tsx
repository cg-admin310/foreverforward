"use client";

// Today's track on the home pages. Teens also get an invitation to start one.
// Little kids only see a track their grown-up picked.

import Link from "next/link";
import { SayButton } from "@/components/lula/little/say-button";
import { useLula } from "@/lib/lula/progress";
import { weekName } from "@/lib/lula/tracks/plan";
import { phaseOf, TRACK_IDS, trackName, weekOf } from "@/lib/lula/tracks/track";
import { today } from "@/lib/lula/wallet";
import { cn } from "@/lib/utils";
import { btn } from "./steps";
import { useHere } from "./track";

export function TrackStrip({ little }: { little: boolean }) {
  const save = useLula();
  const here = useHere();
  const base = little ? "/lula/little/tracks" : "/lula/tracks";
  const mine = here ? TRACK_IDS.filter((id) => id.endsWith("9") !== little && save.tracks[id] && !["done", "off"].includes(phaseOf(save.tracks[id], today()))) : [];
  if (little && !mine.length) return null;
  const ready = mine.find((id) => phaseOf(save.tracks[id]!, today()) !== "rest");
  const t = ready && save.tracks[ready]!;
  const title = t ? `${trackName(ready)}${t.before && t.days.length < t.len ? `: day ${t.days.length + 1}` : ""}` : mine.length ? (little ? "Lesson done for today" : "Track done for today") : "Get better in 30 days";
  const line = t ? (t.before && t.days.length < t.len ? `Today is about this: ${weekName(ready, weekOf(t, t.days.length))}.` : t.before ? "Your last check is ready." : "Your first check is ready.") : mine.length ? "The next day opens tomorrow." : "Reading, spelling or math. One short lesson a day.";
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-[2rem] bg-[#ffb92e] p-5 text-[#101d38] sm:p-7">
      <div className="min-w-56 flex-1">
        {little && <p className="text-lg font-bold">My lessons</p>}
        <h2 className={cn("text-3xl first-letter:uppercase sm:text-4xl", !little && "lula-shout")}>{title}</h2>
        <p className="mt-2 text-lg font-semibold sm:text-xl">{line}</p>
      </div>
      {little && <SayButton text={`${title}. ${line}`} label="Read this to me" />}
      <Link href={ready ? `${base}/${ready}` : base} className={btn(little, !little)}>{ready ? "Go" : mine.length ? (little ? "See my lessons" : "See my tracks") : "Pick one"}</Link>
    </div>
  );
}
