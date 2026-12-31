"use client";

import Link from "next/link";
import { useState } from "react";
import { bucket } from "@/lib/lula/buckets";
import { nextAfter, pathsFor, progress, type StepKind } from "@/lib/lula/paths";
import { useLula } from "@/lib/lula/progress";
import type { School } from "@/lib/lula/school";
import { cn } from "@/lib/utils";
import { useSchool } from "./school-context";

const pts = (n: number) => (n > 0 ? `+${n}` : "Up to +60");

/** The five paths for a school. Each shows how far you are and what's next. */
export function Paths({ school }: { school: School }) {
  const save = useLula();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ul className="mt-6 grid gap-3">
      {pathsFor(school).map((path) => {
        const { steps, done, next } = progress(path, save);
        const b = bucket(path.bucket);
        const shown = open === path.id;
        return (
          <li key={path.id} className="path-row" style={{ "--c": b.color } as React.CSSProperties}>
            <div className="path-head">
              <div className="min-w-0">
                <p className="font-bold text-[var(--c)]">{b.name}</p>
                <h3 className="lula-shout mt-1 text-3xl sm:text-4xl">{path.name}</h3>
                <p className="mt-2 max-w-xl text-lg leading-snug text-[var(--soft)]">{path.line}</p>
              </div>
              <div className="path-go">
                <ol className="path-dots" aria-label={`${done} of ${steps.length} done`}>
                  {steps.map((s) => (
                    <li key={s.kind + s.id} className={cn(s.done && "is-done", s === next && "is-next")} />
                  ))}
                </ol>
                <p className="mt-2 font-bold">
                  {done} of {steps.length} done
                </p>
                {next ? (
                  <Link href={next.href} className="lula-btn mt-3">
                    {done ? "Next" : "Start"}: {next.name}
                  </Link>
                ) : (
                  <p className="lula-shout mt-3 text-2xl text-[var(--gold)]">Path finished</p>
                )}
              </div>
            </div>
            <button type="button" className="path-more" aria-expanded={shown} onClick={() => setOpen(shown ? null : path.id)}>
              {shown ? "Hide the steps" : `See all ${steps.length} steps`}
            </button>
            {shown && (
              <ol className="path-steps">
                {steps.map((s, i) => (
                  <li key={s.kind + s.id}>
                    <Link href={s.href} className={cn("path-step", s.done && "is-done")}>
                      <span className="path-num" aria-hidden>
                        {s.done ? "✓" : i + 1}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-lg font-bold leading-snug">{s.name}</span>
                        <span className="text-[var(--soft)]">
                          {s.what}, {s.size.toLowerCase()}
                          {s.done ? ". Done" : `. ${pts(s.points)}`}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** After you finish something: the next step on the path it's part of. */
export function UpNext({ kind, id, tone = "dark" }: { kind: StepKind; id: string; tone?: "dark" | "gold" }) {
  const save = useLula();
  const school = useSchool();
  const found = nextAfter(kind, id, save, school);
  if (!found) return null;
  const { path, next } = found;
  return (
    <div className={cn("up-next", tone === "gold" && "up-next-gold")}>
      <p className="font-bold">Next on {path.name}</p>
      <p className="lula-shout mt-1 text-2xl sm:text-3xl">{next.name}</p>
      <p className="mt-1">
        {next.what}, {next.size.toLowerCase()}. {pts(next.points)}
      </p>
      <Link href={next.href} className={cn("mt-4", tone === "gold" ? "inline-flex min-h-12 items-center rounded-xl bg-[var(--ink)] px-5 font-bold text-white" : "lula-btn")}>
        Go
      </Link>
    </div>
  );
}
