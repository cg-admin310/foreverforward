"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { bucket } from "@/lib/lula/buckets";
import { PROJECT_POINTS, PROJECTS } from "@/lib/lula/catalog";
import { award, doneOnce, updateLula, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";

export function Projects() {
  const save = useLula();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ul className="space-y-3">
      {PROJECTS.map((p) => {
        const b = bucket(p.bucket);
        const ticked = save.steps[p.id] ?? [];
        const finished = save.done.includes(`p:${p.id}`);
        const shown = open === p.id;
        const toggle = (i: number) => updateLula((s) => ({ ...s, steps: { ...s.steps, [p.id]: ticked.includes(i) ? ticked.filter((x) => x !== i) : [...ticked, i] } }));
        return (
          <li key={p.id} id={p.id} className="scroll-mt-32 overflow-hidden rounded-2xl bg-[var(--panel)]">
            <button type="button" aria-expanded={shown} onClick={() => setOpen(shown ? null : p.id)} className="flex min-h-24 w-full items-center gap-4 px-5 py-4 text-left sm:px-7" style={{ background: b.color, color: "#0F1E45" }}>
              <span className="flex-1">
                <span className="lula-shout block text-2xl sm:text-3xl">{p.name}</span>
                <span className="mt-1 block font-semibold">
                  {b.name}, {p.time}
                </span>
              </span>
              <span className="text-right text-lg font-extrabold tabular-nums">{finished ? "Done" : ticked.length ? `${ticked.length}/${p.steps.length}` : `+${PROJECT_POINTS}`}</span>
            </button>
            {shown && (
              <div className="grid gap-8 px-5 py-6 sm:px-7 lg:grid-cols-[1fr_1.6fr]">
                <div className="space-y-4 text-lg leading-relaxed">
                  <p>{p.why}</p>
                  <p>
                    <strong>You need:</strong> {p.need}.
                  </p>
                </div>
                <div>
                  <ol className="space-y-2.5">
                    {p.steps.map((s, i) => (
                      <li key={s}>
                        <button type="button" role="checkbox" aria-checked={ticked.includes(i)} disabled={finished} onClick={() => toggle(i)} className="flex min-h-14 w-full items-center gap-4 rounded-xl bg-[var(--ink)] px-4 py-3 text-left text-lg leading-snug">
                          <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[var(--soft)] font-bold", ticked.includes(i) && "border-transparent text-[var(--ink)]")} style={ticked.includes(i) ? { background: b.color } : undefined}>
                            {ticked.includes(i) ? <Check className="h-5 w-5" strokeWidth={3} aria-hidden /> : i + 1}
                          </span>
                          {s}
                        </button>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-6 text-lg">
                    <strong>Then tell someone:</strong> {p.show}
                  </p>
                  <button
                    type="button"
                    className="lula-btn mt-4"
                    disabled={finished || ticked.length < p.steps.length}
                    onClick={() => {
                      if (!doneOnce(`p:${p.id}`)) return;
                      award(p.bucket, PROJECT_POINTS);
                      sfx.win();
                    }}
                  >
                    {finished ? `${PROJECT_POINTS} ${b.name} points. Your planet grew.` : ticked.length < p.steps.length ? "Tick every step first" : `I made it, +${PROJECT_POINTS}`}
                  </button>
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
