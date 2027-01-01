"use client";

// One form, three uses: plan a session, start one now, or add time that
// already happened.

import { useState } from "react";
import { useRun } from "@/components/lula/use-run";
import { box } from "@/components/lula/family/fields";
import { addPast, planSession, startNow, type Teaching } from "@/lib/actions/lula-tutoring";
import { BUCKETS, type BucketId } from "@/lib/lula/buckets";
import { LA, PLACE, type Place, type Session } from "@/lib/lula/tutoring-shared";

export type Mode = "plan" | "now" | "past";
const SAY = {
  plan: { title: "Plan a session", go: "Book it", done: "Booked. We told their family." },
  now: { title: "Start a session now", go: "Start the clock", done: "Your clock is running." },
  past: { title: "Add time you forgot to clock", go: "Add it", done: "Added. Forever Forward checks it, then it counts." },
};
const day = (iso?: string) => new Date(iso ?? Date.now()).toLocaleDateString("en-CA", { timeZone: LA });
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { timeZone: LA, hour: "2-digit", minute: "2-digit" });

export function SessionForm({ mode, data, from, kid, onClose }: { mode: Mode; data: Pick<Teaching, "students" | "places">; from?: Session; kid?: string; onClose: (done?: string) => void }) {
  const { busy, run, note } = useRun();
  const students = data.students.filter((s) => s.status === "active");
  const [kids, setKids] = useState<string[]>(from?.kids.map((k) => k.id) ?? (kid ? [kid] : students.length === 1 ? [students[0].kid] : []));
  const [minutes, setMinutes] = useState(from?.planned ?? 45);
  const [place, setPlace] = useState<Place>(from?.place ?? data.places[0] ?? "video");
  const [area, setArea] = useState<BucketId>(from?.bucket ?? students.find((s) => s.kid === kid)?.bucket ?? students[0]?.bucket ?? "math");
  const [date, setDate] = useState(from ? day(from.startsAt) : day());
  const [at, setAt] = useState(from ? time(from.startsAt) : "16:00");
  const [weeks, setWeeks] = useState(1);
  const [text, setText] = useState("");
  const say = SAY[mode];
  const base = { kids, minutes, place, bucket: area };
  return (
    <form method="post"
      className="max-w-3xl space-y-5 rounded-2xl bg-[var(--panel)] p-5 sm:p-7"
      onSubmit={async (e) => {
        e.preventDefault();
        const ok = await run(() => (mode === "plan" ? planSession({ ...base, date, time: at, weeks, plan: text }) : mode === "now" ? startNow(base) : addPast({ ...base, date, time: at, did: text, from: from?.id ?? null })));
        if (ok) onClose(say.done);
      }}
    >
      <h2 className="text-2xl font-extrabold">{say.title}</h2>
      <fieldset>
        <legend className="font-semibold">Who with?</legend>
        <div className="mt-2 flex flex-wrap gap-2.5">
          {students.map((s) => (
            <label key={s.kid} className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl bg-[var(--deep)] px-4 font-semibold">
              <input type="checkbox" className="h-5 w-5 accent-[#FFC93C]" checked={kids.includes(s.kid)} onChange={(e) => setKids(e.target.checked ? [...kids, s.kid] : kids.filter((k) => k !== s.kid))} />
              {s.name}
            </label>
          ))}
        </div>
      </fieldset>
      {mode !== "now" && (
        <div className="grid gap-5 sm:grid-cols-3">
          <label className="font-semibold">
            Day
            <input type="date" required value={date} min={mode === "plan" ? day() : undefined} max={mode === "past" ? day() : undefined} onChange={(e) => setDate(e.target.value)} className={box} />
          </label>
          <label className="font-semibold">
            Start time
            <input type="time" required value={at} onChange={(e) => setAt(e.target.value)} className={box} />
          </label>
          {mode === "plan" && (
            <label className="font-semibold">
              Repeat
              <select value={weeks} onChange={(e) => setWeeks(Number(e.target.value))} className={box}>
                <option value={1}>Just once</option>
                {[2, 4, 6, 8, 10].map((n) => (
                  <option key={n} value={n}>
                    Weekly, {n} weeks
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}
      <div className="grid gap-5 sm:grid-cols-3">
        <label className="font-semibold">
          Minutes
          <input type="number" required min={10} max={240} value={minutes || ""} onChange={(e) => setMinutes(Number(e.target.value))} className={box} />
        </label>
        <label className="font-semibold">
          Subject
          <select value={area} onChange={(e) => setArea(e.target.value as BucketId)} className={box}>
            {BUCKETS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        <label className="font-semibold">
          Where
          <select value={place} onChange={(e) => setPlace(e.target.value as Place)} className={box}>
            {data.places.map((p) => (
              <option key={p} value={p}>
                {PLACE[p]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {mode !== "now" && (
        <label className="block font-semibold">
          {mode === "plan" ? "Your plan (optional, only you see it)" : "What you worked on. Their parent reads this."}
          <textarea rows={3} required={mode === "past"} minLength={mode === "past" ? 10 : undefined} maxLength={mode === "past" ? 1000 : 3000} value={text} onChange={(e) => setText(e.target.value)} className={box} />
          {mode === "plan" && <span className="mt-1 block font-normal text-[var(--soft)]">Leave it empty and AI can draft one after you book. Los Angeles time.</span>}
        </label>
      )}
      <div className="flex flex-wrap items-center gap-6">
        <button type="submit" className="lula-btn" disabled={busy || !kids.length}>
          {busy ? "Saving…" : say.go}
        </button>
        <button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={() => onClose()}>
          Never mind
        </button>
      </div>
      {note}
    </form>
  );
}
