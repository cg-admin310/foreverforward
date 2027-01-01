"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { useLula } from "@/lib/lula/progress";
import { schoolInfo, type School } from "@/lib/lula/school";
import { TEEN_WONDERS, wonderHref, wonderKey } from "@/lib/lula/wonder";

/** Questions for teens, big enough to be the picture. Their own school's come first. */
export function WonderList({ first }: { first: School | null }) {
  const { done } = useLula();
  const list = [...TEEN_WONDERS].sort((a, b) => Number(b.school === first) - Number(a.school === first));
  return (
    <ul className="grid gap-5 md:grid-cols-2">
      {list.map((w, i) => (
        <li key={w.id}>
          <Link href={wonderHref(w)} className="lula-cut flex h-full min-h-64 flex-col justify-between gap-8 p-6 pb-9 text-[var(--ink)] hover:brightness-105 sm:p-8 sm:pb-10" style={{ background: i % 4 === 1 || i % 4 === 2 ? "var(--cream)" : "var(--gold)" }}>
            <span className="lula-shout text-4xl sm:text-5xl">{w.q}</span>
            <span className="flex flex-wrap items-center gap-x-2 text-lg font-bold">
              {done.includes(wonderKey(w.id)) && (
                <>
                  <Check className="h-5 w-5" strokeWidth={3} aria-hidden /> You know this.
                </>
              )}
              <span>
                {schoolInfo(w.school).name}, {w.minutes} min
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The same questions as big lines beside a picture, for the courses page. */
export function WonderLines({ first }: { first: School | null }) {
  const { done } = useLula();
  const list = [...TEEN_WONDERS].sort((a, b) => Number(b.school === first) - Number(a.school === first));
  return (
    <ul className="wonder-lines">
      {list.map((w) => (
        <li key={w.id}>
          <Link href={wonderHref(w)}>
            <span className="lula-shout text-2xl sm:text-4xl">{w.q}</span>
            <span className="wonder-min">{done.includes(wonderKey(w.id)) ? <><Check className="h-5 w-5" strokeWidth={3} aria-hidden /> You know this</> : `${w.minutes} min`}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
