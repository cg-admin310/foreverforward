"use client";

// A chapter's session plan, as a 60 or 90 minute session.

import { useState } from "react";

export interface PlanRowView {
  minutes: number;
  label: string;
  steps: string[];
  how: string | null;
}

export function PlanToggle({
  plan60,
  plan90,
  chapterTitle,
}: {
  plan60: PlanRowView[];
  plan90: PlanRowView[];
  chapterTitle: string;
}) {
  const has60 = plan60.length > 0;
  const has90 = plan90.length > 0;
  const [length, setLength] = useState<60 | 90>(has60 ? 60 : 90);
  if (!has60 && !has90) {
    return <p className="text-sm text-[#6F6B61]">No session plan for this chapter yet.</p>;
  }
  const rows = length === 60 ? plan60 : plan90;
  const total = rows.reduce((n, r) => n + r.minutes, 0);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label={`Session length for ${chapterTitle}`} className="inline-flex rounded-lg bg-[#F1EFE8] p-1">
          {([60, 90] as const).map((n) => {
            const available = n === 60 ? has60 : has90;
            const on = length === n;
            return (
              <button
                key={n}
                type="button"
                disabled={!available}
                aria-pressed={on}
                onClick={() => setLength(n)}
                className={`min-h-10 rounded-md px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                  on ? "bg-[#1A1A1A] text-white" : "text-[#3F3F3A] hover:text-[#1A1A1A]"
                }`}
              >
                {n} minutes
              </button>
            );
          })}
        </div>
        <p className="text-sm tabular-nums text-[#6F6B61]">Adds up to {total} minutes</p>
      </div>
      <div className="mt-4 overflow-x-auto rounded-xl border border-[#E4E1D8] bg-white">
        <table className="w-full min-w-[600px] text-left text-[15px]">
          <thead>
            <tr className="border-b border-[#E4E1D8] text-sm text-[#6F6B61]">
              <th scope="col" className="w-20 px-4 py-3 font-medium">Time</th>
              <th scope="col" className="px-4 py-3 font-medium">Part</th>
              <th scope="col" className="px-4 py-3 font-medium">Steps</th>
              <th scope="col" className="px-4 py-3 font-medium">How</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-[#EFEDE6] align-top last:border-0">
                <td className="whitespace-nowrap px-4 py-3 tabular-nums">{r.minutes} min</td>
                <td className="px-4 py-3 font-semibold">{r.label}</td>
                <td className="px-4 py-3 text-sm text-[#55524A]">{r.steps.join(", ")}</td>
                <td className="px-4 py-3 text-sm leading-relaxed text-[#3F3F3A]">{r.how}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
