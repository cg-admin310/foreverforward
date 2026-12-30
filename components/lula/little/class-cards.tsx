"use client";

import Link from "next/link";
import { CLASSES, lessonKey } from "@/lib/lula/little/classes";
import { useLula } from "@/lib/lula/progress";
import { Pic } from "./pics";

export function ClassCards() {
  const { done } = useLula();
  return (
    <ul className="grid gap-5 md:grid-cols-3">
      {CLASSES.map((c) => {
        const did = c.lessons.filter((_, i) => done.includes(lessonKey(c.id, i))).length;
        return (
          <li key={c.id}>
            <Link href={`/lula/little/activities/${c.id}`} className="little-lift group flex h-full items-center gap-4 rounded-[2rem] p-5 md:flex-col md:items-start md:p-7" style={{ background: c.color }}>
              <Pic id={c.pic} className="h-24 w-24 shrink-0 transition-transform group-hover:-rotate-6 group-hover:scale-110 md:h-36 md:w-36 md:self-center" />
              <span className="flex-1">
                <span className="block font-[family-name:var(--font-pop)] text-2xl font-bold leading-tight sm:text-3xl">{c.name}</span>
                <span className="mt-1.5 block text-lg leading-snug">{c.line}</span>
                <span className="mt-3 flex gap-2" role="img" aria-label={`${did} of ${c.lessons.length} lessons done`}>
                  {c.lessons.map((_, i) => (
                    <span key={i} className={`h-4 w-10 rounded-full ${i < did ? "bg-[#101D38]" : "bg-[#101D3826]"}`} />
                  ))}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
