// How a kid's tracks are going, for their grown-ups and their educator.

import Link from "next/link";
import { Check } from "lucide-react";
import { laDate } from "@/lib/lula/day";
import { dueName, weekName } from "@/lib/lula/tracks/plan";
import { helpHref, TRACK_IDS, trackName, WEEK, weekOf, type Score, type Track, type TrackId, type Tracks } from "@/lib/lula/tracks/track";

const of = ([r, n]: Score) => `${r} of ${n}`;
/** 20270104 -> "Jan 4, 2027" */
const on = (d: number) => laDate(Date.UTC(Math.floor(d / 10000), (Math.floor(d / 100) % 100) - 1, d % 100, 20));

function One({ id, t, name, help, children }: { id: TrackId; t: Track; name: string; help: boolean; children?: React.ReactNode }) {
  const done = t.days.length, last = t.days.at(-1);
  const weeks = Array.from({ length: Math.ceil(t.len / WEEK) }, (_, w) => weekOf(t, w * WEEK)).filter((w) => t.weeks[w]);
  const low = weeks.filter((w) => t.weeks[w][0] / t.weeks[w][1] < 0.75);
  const back = [...new Set(Object.keys(t.due).map((k) => dueName(id, k)).filter(Boolean))];
  const state = t.off ? "Stopped" : t.after ? "Finished" : t.from < 0 || !t.before ? "Hasn't done the first check yet" : done ? `Day ${done} of ${t.len} done` : "Ready for day 1";
  return (
    <li className="rounded-2xl bg-[var(--deep)] p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h4 className="text-xl font-extrabold first-letter:uppercase">{trackName(id)}</h4>
        <p className="font-semibold">{state}</p>
      </div>
      <div className="mt-3 h-3 overflow-hidden rounded-full bg-[var(--panel)]" role="img" aria-label={`${done} of ${t.len} days`}>
        <span className="block h-full rounded-full bg-[#45F0A0]" style={{ width: `${(100 * done) / t.len}%` }} />
      </div>
      <p className="mt-2 text-[var(--soft)]">Started {laDate(t.at)} by {t.by === "kid" ? name : "a grown-up"}.{last ? ` Last day done ${on(last)}.` : ""}{done && !t.after && !t.off && done < t.len ? <> Working on <span className="font-semibold text-white">{weekName(id, weekOf(t, done))}</span>.</> : null}</p>
      {t.before && (
        <p className="mt-3 text-lg">
          First check: <strong>{of(t.before)}</strong>. {t.after ? <>Last check: <strong>{of(t.after)}</strong>, with new questions on the same skills.</> : t.off ? null : "The last check comes after the final day."}
        </p>
      )}
      {weeks.length > 0 && (
        <details className="mt-3" open={weeks.length <= 3}>
          <summary className="min-h-11 cursor-pointer content-center font-bold">Weekly checks ({weeks.length})</summary>
          <ul className="divide-y divide-[var(--line)]">
            {weeks.map((w) => (
              <li key={w} className="flex justify-between gap-4 py-2">
                <span className="first-letter:uppercase">{weekName(id, w)}</span>
                <span className="inline-flex items-center gap-1 font-bold">{t.weeks[w][0] / t.weeks[w][1] >= 0.75 && <Check className="h-4 w-4" aria-hidden />}{of(t.weeks[w])}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
      {low.length > 0 && <p className="mt-3">Worth another look together: {low.slice(-3).map((w, i) => <span key={w}>{i > 0 && ", "}{help ? <Link href={helpHref(id, w)} className="inline-block py-1 font-bold underline underline-offset-4">{weekName(id, w)}</Link> : <strong>{weekName(id, w)}</strong>}</span>)}.</p>}
      {back.length > 0 && !t.off && !t.after && <p className="mt-3">Missed, and coming back in the next lessons: <strong>{back.slice(0, 12).join(", ")}</strong>{back.length > 12 ? ` and ${back.length - 12} more` : ""}.</p>}
      {t.past.length > 0 && <p className="mt-3 text-[var(--soft)]">Before this: {t.past.slice(0, 4).map((p) => `${p.days} of ${p.len} days${p.before && p.after ? `, ${of(p.before)} to ${of(p.after)}` : ""}`).join("; ")}.</p>}
      {children}
    </li>
  );
}

export function TrackReport({ tracks, name, help = false, tools }: { tracks: Tracks; name: string; /** Link the skills to the parent help. */ help?: boolean; /** Buttons under each one, for a parent. */ tools?: (id: TrackId, t: Track) => React.ReactNode }) {
  const ids = TRACK_IDS.filter((id) => tracks[id]).sort((a, b) => Number(!!tracks[a]!.off || !!tracks[a]!.after) - Number(!!tracks[b]!.off || !!tracks[b]!.after) || tracks[b]!.at - tracks[a]!.at);
  if (!ids.length) return <p className="text-lg text-[var(--soft)]">{name} isn&apos;t on a track yet.</p>;
  return <ul className="grid gap-4 lg:grid-cols-2">{ids.map((id) => <One key={id} id={id} help={help} name={name} t={tracks[id]!}>{tools?.(id, tracks[id]!)}</One>)}</ul>;
}
