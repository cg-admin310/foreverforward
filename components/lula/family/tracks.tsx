"use client";

// A parent's side of the daily tracks, on each kid's page: today, and the record.

import Link from "next/link";
import { stopKidTrack, type FamilyKid } from "@/lib/actions/lula-family";
import { weekName } from "@/lib/lula/tracks/plan";
import { helpHref, levelsFor, live, phaseOf, PICK, TRACK_IDS, trackName, weekNow, type Track, type TrackId } from "@/lib/lula/tracks/track";
import { today } from "@/lib/lula/wallet";
import { TrackReport } from "@/components/lula/tracks/report";
import { useRun } from "@/components/lula/use-run";
import { link } from "./fields";

const line = "font-semibold underline underline-offset-4";
/** Where one track stands, in a few words. */
function stands(t: Track) {
  const phase = phaseOf(t, today());
  return phase === "find" ? "Starts with a quick look to find the right place" : phase === "before" ? "Ready for the first check" : phase === "after" ? "Every day done. The last check is ready" : phase === "rest" ? `Day ${t.days.length} of ${t.len}, done today` : `Day ${t.days.length + 1} of ${t.len} is ready`;
}
/** What a kid is on right now, with the way to help next to it. */
export function TracksNow({ k }: { k: FamilyKid }) {
  const on = TRACK_IDS.filter((id) => live(k.record.tracks[id]));
  const fits = levelsFor(k.grade, k.school).length > 0;
  if (!on.length) return <p className="text-lg">{fits ? <>{k.name} isn&apos;t on a track. {k.role !== "see" && <Link href={`${PICK}?for=${k.id}#pick`} className={line}>Pick one</Link>}</> : "Tracks are for kindergarten to 3rd grade and high school right now."}</p>;
  return (
    <ul className="divide-y divide-[var(--line)]">
      {on.map((id) => {
        const t = k.record.tracks[id]!, week = weekNow(t);
        return (
          <li key={id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3">
            <div>
              <p className="text-lg font-bold first-letter:uppercase">{trackName(id)}</p>
              <p className="text-[var(--soft)]" suppressHydrationWarning>{stands(t)}{week !== null && <>. This week: <span className="font-semibold text-white">{weekName(id, week)}</span></>}</p>
            </div>
            <Link href={week === null ? `${PICK}/${id}` : helpHref(id, week)} className={`inline-flex min-h-11 items-center ${line}`}>{week === null ? "See this track" : "How to help"}</Link>
          </li>
        );
      })}
    </ul>
  );
}

export function StopTrack({ kid, name, id }: { kid: string; name: string; id: TrackId }) {
  const { busy, run, note } = useRun();
  return <><button type="button" className={`${link} mt-2`} disabled={busy} onClick={() => window.confirm(`Stop the ${trackName(id)} track? What ${name} finished stays in the record.`) && void run(() => stopKidTrack(kid, id), "Stopped.")}>Stop this track</button>{note}</>;
}

export function KidTracks({ k }: { k: FamilyKid }) {
  const can = k.role !== "see", fits = levelsFor(k.grade, k.school).length > 0;
  return (
    <section className="mb-10" aria-labelledby="tracks">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="max-w-2xl">
          <h3 id="tracks" className="text-xl font-extrabold">Daily tracks</h3>
          <p className="mt-1 text-[var(--soft)]">One short lesson a day, with a check every fifth day. What {k.name} misses comes back later. Skipping a day is fine.</p>
        </div>
        {can && fits && <Link href={`${PICK}?for=${k.id}#pick`} className="lula-btn">Pick a track</Link>}
      </div>
      <TrackReport
        tracks={k.record.tracks}
        name={k.name}
        help
        tools={(id, t) => {
          const week = weekNow(t);
          return (
            <div className="flex flex-wrap items-start gap-x-6">
              {week !== null && <Link href={helpHref(id, week)} className={`${link} mt-2 inline-flex items-center`}>How to help this week</Link>}
              {can && live(t) && <div><StopTrack kid={k.id} name={k.name} id={id} /></div>}
            </div>
          );
        }}
      />
      {!fits && <p className="mt-3 text-[var(--soft)]">Tracks are for kindergarten to 3rd grade and high school right now.</p>}
    </section>
  );
}
