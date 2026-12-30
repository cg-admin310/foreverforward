// Courses finished, courses going, and the learning games they play.

import { Check } from "lucide-react";
import { bucket } from "@/lib/lula/buckets";
import { LEVEL_NAME } from "@/lib/lula/little/skills";
import type { RecordCourse, TrackRecord } from "@/lib/lula/record";
import { Bar } from "./growth";

function Course({ c }: { c: RecordCourse }) {
  if (c.before !== null && c.after !== null) return <Bar label={c.title} before={c.before} after={c.after} />;
  const last = c.after === null ? c.last ?? null : null;
  const parts = [c.before !== null && `started at ${c.before} out of 100`, c.after !== null && `last check ${c.after} out of 100`, last !== null && `latest quiz ${last} out of 100`, !c.done && c.percent !== null && `${c.percent}% done`].filter(Boolean);
  return (
    <p className="text-lg leading-snug">
      <strong>{c.title}</strong>
      {parts.length > 0 && `: ${parts.join(", ")}`}
    </p>
  );
}

export function CourseRecord({ courses, empty }: { courses: RecordCourse[]; empty: string }) {
  const done = courses.filter((c) => c.done);
  const going = courses.filter((c) => !c.done);
  if (!courses.length) return <p className="text-lg text-[var(--soft)]">{empty}</p>;
  return (
    <div className="space-y-6">
      {done.length > 0 && (
        <div>
          <h3 className="flex items-center gap-2 text-lg font-extrabold">
            <Check className="h-5 w-5" aria-hidden /> Finished ({done.length})
          </h3>
          <ul className="mt-3 space-y-4">
            {done.map((c, i) => (
              <li key={i}>
                <Course c={c} />
              </li>
            ))}
          </ul>
        </div>
      )}
      {going.length > 0 && (
        <div>
          <h3 className="text-lg font-extrabold">Still going ({going.length})</h3>
          <ul className="mt-3 space-y-4">
            {going.map((c, i) => (
              <li key={i}>
                <Course c={c} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function GameRecord({ games, empty }: { games: TrackRecord["games"]; empty: string }) {
  if (!games.length) return <p className="text-lg text-[var(--soft)]">{empty}</p>;
  return (
    <ul className="divide-y divide-[var(--line)]">
      {games.map((g) => (
        <li key={g.name} className="flex items-start justify-between gap-4 py-3 leading-snug">
          <span>
            <span className="flex items-center gap-2 text-lg font-bold">
              <span aria-hidden className="h-3 w-3 shrink-0" style={{ background: bucket(g.bucket).color }} />
              {g.name}
            </span>
            <span className="mt-0.5 block text-[var(--soft)]">
              {bucket(g.bucket).name}. {g.skill}
            </span>
          </span>
          <span className="shrink-0 font-bold tabular-nums">{g.plays === 1 ? "Once" : `${g.plays} times`}</span>
        </li>
      ))}
    </ul>
  );
}

/** What a younger kid can do, for their grown-up or educator. Shows nothing until there's something to say. */
export function SkillRecord({ skills, you = false }: { skills: TrackRecord["skills"]; you?: boolean }) {
  if (!skills.length) return null;
  return (
    <div>
      <h3 className="mb-1 text-xl font-extrabold">What {you ? "you" : "they"} can do</h3>
      <p className="text-[var(--soft)]">Seen while {you ? "you" : "they"} played. It isn&apos;t a test or a grade.</p>
      <ul className="mt-2 divide-y divide-[var(--line)]">
        {skills.map((s) => (
          <li key={s.name} className="flex items-start justify-between gap-4 py-3 leading-snug">
            <span>
              <span className="block text-lg font-bold">{s.name}</span>
              <span className="mt-0.5 block text-[var(--soft)]">
                {s.did}. Right the first time on {s.alone} of {s.came} {s.came === 1 ? "job" : "jobs"}.
              </span>
            </span>
            <span className="shrink-0 rounded-full bg-[var(--deep)] px-3 py-1 font-bold">{LEVEL_NAME[s.level]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
