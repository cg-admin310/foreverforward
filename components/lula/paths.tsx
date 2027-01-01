"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { bucket } from "@/lib/lula/buckets";
import { pathCover } from "@/lib/lula/covers";
import { nextAfter, pathsFor, progress, type StepKind } from "@/lib/lula/paths";
import { useLula } from "@/lib/lula/progress";
import type { School } from "@/lib/lula/school";
import { cn } from "@/lib/utils";
import { useSchool } from "./school-context";

const pts = (n: number) => (n > 0 ? `+${n}` : "Up to +60");

/** The five paths for a school, one on stage at a time: pick a subject, see the whole route and what's next. */
export function Paths({ school }: { school: School }) {
  const save = useLula();
  const all = pathsFor(school);
  const [picked, setPicked] = useState<string | null>(null);
  const path = all.find((p) => p.id === picked) ?? all[0];
  const { steps, done, next } = progress(path, save);
  return (
    <div className="route" style={{ "--c": bucket(path.bucket).color } as React.CSSProperties}>
      <div className="route-tabs" role="group" aria-label="Paths">
        {all.map((p) => {
          const b = bucket(p.bucket);
          return (
            <button key={p.id} type="button" aria-pressed={p === path} onClick={() => setPicked(p.id)} style={{ "--c": b.color } as React.CSSProperties}>
              {b.name}
            </button>
          );
        })}
      </div>
      <div className="route-stage" key={path.id}>
        <div className="route-art">
          <Image src={pathCover(path.id)} alt="" fill unoptimized sizes="(min-width: 1000px) 30rem, 100vw" />
          <div className="route-words">
            <h3 className="lula-shout text-4xl sm:text-5xl">{path.name}</h3>
            <p className="mt-3 max-w-md text-lg font-medium leading-snug">{path.line}</p>
            {next ? (
              <Link href={next.href} className="lula-btn mt-5">
                {done ? "Next" : "Start"}: {next.name}
              </Link>
            ) : (
              <p className="lula-shout mt-5 text-2xl text-[var(--gold)]">Path finished</p>
            )}
          </div>
        </div>
        <div className="route-list">
          <p className="font-bold" aria-live="polite">
            {done} of {steps.length} done
          </p>
          <ol>
            {steps.map((s, i) => (
              <li key={s.kind + s.id} className={cn(s.done && "is-done", s === next && "is-next")}>
                <Link href={s.href}>
                  <span className="route-dot" aria-hidden>
                    {s.done ? "✓" : i + 1}
                  </span>
                  <span className="min-w-0">
                    <strong>{s.name}</strong>
                    <span className="text-[var(--soft)]">
                      {s.what}, {s.size.toLowerCase()}
                      {s.done ? ". Done" : `. ${pts(s.points)}`}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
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
