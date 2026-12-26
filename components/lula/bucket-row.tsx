"use client";

// The five buckets, filling with real points. Each fills toward its own next level.

import { BUCKETS, levelOf } from "@/lib/lula/buckets";
import { useLula } from "@/lib/lula/progress";

export function BucketRow() {
  const { points } = useLula();
  return (
    <ul className="grid grid-cols-5 gap-2 sm:gap-6">
      {BUCKETS.map((b) => {
        const { level, into, need } = levelOf(points[b.id]);
        return (
          <li key={b.id}>
            <a href={`#${b.id}`} className="group block" aria-label={`${b.name}: level ${level}, ${points[b.id]} points. See ${b.name} games.`}>
              <span className="lula-bucket block transition-transform group-hover:-translate-y-2 group-hover:-rotate-2">
                <span className="lula-bucket-body">
                  <span className="lula-bucket-paint" style={{ background: b.color, height: `${10 + (72 * into) / need}%` }} />
                </span>
                <span className="lula-bucket-rim" style={{ background: b.color }} />
              </span>
              <span className="mt-3 block text-center text-sm font-bold sm:text-xl">{b.name}</span>
              <span className="block text-center text-xs tabular-nums text-[var(--soft)] sm:text-sm">
                Level {level}
                <span className="hidden sm:inline">, {points[b.id]} points</span>
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
