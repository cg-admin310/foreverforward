"use client";

// A parent's side of the daily tracks: start one, see how it's going, stop it.

import { useState } from "react";
import { startKidTrack, stopKidTrack, type FamilyKid } from "@/lib/actions/lula-family";
import { AREAS, LENGTHS, LEVELS, levelsFor, live, trackName, type Area, type Length, type Level, type TrackId } from "@/lib/lula/tracks/track";
import { TrackReport } from "@/components/lula/tracks/report";
import { useRun } from "@/components/lula/use-run";
import { box, link } from "./fields";

export function KidTracks({ k }: { k: FamilyKid }) {
  const { busy, run, note } = useRun();
  const levels = levelsFor(k.grade, k.school);
  const [area, setArea] = useState<Area>("reading");
  const [level, setLevel] = useState<Level>(levels[0] ?? "1");
  const [len, setLen] = useState<Length>(30);
  const can = k.role !== "see";
  const id: TrackId = `${area}-${level}`;
  const going = live(k.record.tracks[id]);
  return (
    <section className="mb-10" aria-labelledby="tracks">
      <h3 id="tracks" className="text-xl font-extrabold">Daily tracks</h3>
      <p className="mb-4 mt-1 max-w-3xl text-[var(--soft)]">One short lesson a day in reading, spelling or math, with a check every fifth day. What {k.name} misses comes back a day, 3 days and 7 days later. Skipping a day is fine.</p>
      <TrackReport
        tracks={k.record.tracks}
        name={k.name}
        tools={can ? (x, t) => live(t) && (
          <button type="button" className={`${link} mt-2`} disabled={busy} onClick={() => window.confirm(`Stop the ${trackName(x)} track? What ${k.name} finished stays in the record.`) && void run(() => stopKidTrack(k.id, x), "Stopped.")}>Stop this track</button>
        ) : undefined}
      />
      {can && (levels.length ? (
        <form method="post" className="mt-5 rounded-2xl bg-[var(--deep)] p-5" onSubmit={(e) => { e.preventDefault(); void run(() => startKidTrack(k.id, id, len), `Ready. It's waiting for ${k.name} ${k.school === "elementary" ? "on My Planet" : "under Tracks"}.`); }}>
          <p className="text-lg font-bold">Start a track for {k.name}</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            <label className="font-semibold">Subject
              <select className={box} value={area} onChange={(e) => setArea(e.target.value as Area)}>{AREAS.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
            </label>
            <label className="font-semibold">Level
              <select className={box} value={level} onChange={(e) => setLevel(e.target.value as Level)}>{levels.map((l) => <option key={l} value={l}>{LEVELS.find((x) => x.id === l)!.name}</option>)}</select>
            </label>
            <label className="font-semibold">How long
              <select className={box} value={len} onChange={(e) => setLen(Number(e.target.value) as Length)}>{LENGTHS.map((n) => <option key={n} value={n}>{n} days</option>)}</select>
            </label>
          </div>
          <button type="submit" className="lula-btn mt-4" disabled={busy || going}>{going ? "Already on this one" : "Start it"}</button>
        </form>
      ) : <p className="mt-3 text-[var(--soft)]">Tracks are for 1st, 2nd and 9th grade right now.</p>)}
      {note}
    </section>
  );
}
