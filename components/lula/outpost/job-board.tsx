"use client";

// The board and the map: ten jobs, what's open, and where they are.

import { Check, Lock } from "lucide-react";
import { bucket } from "@/lib/lula/buckets";
import { JOBS, RANKS, rankOf, type JobId } from "@/lib/lula/outpost/jobs";
import { LAND, LAKE, site, SITES } from "@/lib/lula/outpost/world";
import { useLula } from "@/lib/lula/progress";
import { jobsDone } from "@/lib/lula/save";
import { Panel } from "@/components/lula/center/panel";

export function Map({ at }: { at: JobId | null }) {
  return (
    <svg viewBox={`${-LAND} ${-LAND} ${LAND * 2} ${LAND * 2}`} className="w-full rounded-xl" role="img" aria-label="Map of the valley, with the Outpost in the middle and ten job sites around it">
      <rect x={-LAND} y={-LAND} width={LAND * 2} height={LAND * 2} fill="#9C6C5F" />
      <circle r={LAND - 26} fill="#5FAF78" />
      <circle cx={LAKE.x} cy={LAKE.z} r={LAKE.r * 0.8} fill="#38C6D9" />
      {SITES.slice(1).map((s) => (
        <line key={s.id} x1={0} y1={0} x2={s.x} y2={s.z} stroke="#F6E3BD" strokeWidth={6} />
      ))}
      {SITES.map((s) => (
        <g key={s.id}>
          <circle cx={s.x} cy={s.z} r={s.id === "hub" ? 26 : 15} fill={s.color} stroke="#0F1E45" strokeWidth={s.id === at ? 8 : 4} />
          <text x={s.x} y={s.z + (s.id === "hub" ? 50 : 38)} textAnchor="middle" fontSize={20} fontWeight={800} fill="#0F1E45">
            {s.name}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function JobBoard({ current, onPick, onClose }: { current: JobId | null; onPick: (id: JobId) => void; onClose: () => void }) {
  const save = useLula();
  const done = jobsDone(save);
  const rank = rankOf(done);
  const next = RANKS.find((r) => r.at > done);
  return (
    <Panel title="Jobs" onClose={onClose}>
      <p className="text-lg">
        You&apos;re {rank.name === "Intern" || rank.name === "Engineer" ? "an" : "a"} <strong className="text-[var(--gold)]">{rank.name}</strong>.{" "}
        {next && `Finish ${next.at - done} more job${next.at - done === 1 ? "" : "s"} to make ${next.name}.`}
      </p>
      <ul className="mt-4 space-y-2.5">
        {JOBS.map((j) => {
          const shut = j.needs > done;
          const times = save.jobs[j.id] ?? 0;
          return (
            <li key={j.id}>
              <button type="button" disabled={shut} onClick={() => onPick(j.id)} className="w-full rounded-xl bg-white px-4 py-3 text-left text-[var(--ink)] hover:bg-[#E4EAFB] disabled:bg-[var(--panel)] disabled:text-[var(--soft)]">
                <span className="flex items-start justify-between gap-3">
                  <span className="text-lg font-extrabold leading-tight">{j.name}</span>
                  {shut ? <Lock className="h-5 w-5 shrink-0" aria-hidden /> : times > 0 ? <Check className="h-6 w-6 shrink-0 text-[#0C7A5F]" aria-label="Done" /> : <span className="shrink-0 rounded-md px-2 py-0.5 text-sm font-bold" style={{ background: bucket(j.bucket).color }}>+{j.points}</span>}
                </span>
                <span className="mt-1 block font-medium leading-snug">{shut ? `Opens after ${j.needs} job${j.needs === 1 ? "" : "s"}` : j.call}</span>
                <span className="mt-1.5 block text-sm font-semibold opacity-80">{site(j.id).name}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <h3 className="mb-2 mt-7 text-lg font-extrabold">The valley</h3>
      <Map at={current} />
    </Panel>
  );
}
