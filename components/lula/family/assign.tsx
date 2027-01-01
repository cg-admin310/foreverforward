"use client";

// Give a track to one kid, or a few at once.

import { useState } from "react";
import { assignTrack } from "@/lib/actions/lula-family";
import { LENGTHS, type Length, type TrackId } from "@/lib/lula/tracks/track";
import { LONG } from "@/components/lula/tracks/track";
import { useRun } from "@/components/lula/use-run";

export function Assign({ id, kids, picked }: { id: TrackId; /** The ones it fits. */ kids: { id: string; name: string; on: boolean }[]; picked?: string }) {
  const { busy, run, note } = useRun();
  const free = kids.filter((k) => !k.on);
  const [who, setWho] = useState<string[]>(() => free.filter((k) => free.length === 1 || k.id === picked).map((k) => k.id));
  const [len, setLen] = useState<Length>(30);
  const chosen = free.filter((k) => who.includes(k.id));
  const names = chosen.map((k) => k.name).join(" and ");
  if (!free.length) return note || <p className="text-lg text-[var(--soft)]">{kids.map((k) => k.name).join(" and ")} {kids.length === 1 ? "is" : "are"} already on this track.</p>;
  return (
    <form method="post" onSubmit={(e) => { e.preventDefault(); void run(() => assignTrack(chosen.map((k) => k.id), id, len), `Done. ${names} can start today.`); }}>
      <fieldset>
        <legend className="text-lg font-bold">Who is it for?</legend>
        <div className="mt-2 flex flex-wrap gap-x-8">
          {kids.map((k) => (
            <label key={k.id} className="flex min-h-12 items-center gap-3 text-lg font-semibold">
              <input type="checkbox" className="h-6 w-6 accent-[#FFC93C]" disabled={k.on || busy} checked={k.on || who.includes(k.id)} onChange={(e) => setWho(e.target.checked ? [...who, k.id] : who.filter((x) => x !== k.id))} />
              {k.name}{k.on && <span className="font-normal text-[var(--soft)]">already on it</span>}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-4">
        <legend className="text-lg font-bold">For how long?</legend>
        <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {LENGTHS.map((n) => (
            <label key={n} className="trk-pick block cursor-pointer !text-center has-[:focus-visible]:outline has-[:focus-visible]:outline-4 has-[:focus-visible]:outline-white" data-s={n === len ? "mine" : undefined}>
              <input type="radio" name="len" className="sr-only" value={n} checked={n === len} onChange={() => setLen(n)} />
              <span className="block text-3xl font-extrabold">{n} days</span>
              <span className="mt-1 block text-sm font-semibold">{LONG[n]}</span>
            </label>
          ))}
        </div>
        <p className="mt-3 text-[var(--soft)]">Not sure? Start with 30. It begins with a quick look that finds the right place for them, and you can add another after.</p>
      </fieldset>
      <button type="submit" className="lula-btn mt-5" disabled={busy || !chosen.length}>{busy ? "Saving…" : chosen.length ? `Give it to ${names}` : "Pick a kid first"}</button>
      {note}
    </form>
  );
}
