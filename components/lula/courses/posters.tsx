"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { ACADEMY } from "@/lib/lula/academy";
import { bucket } from "@/lib/lula/buckets";
import { courseCover } from "@/lib/lula/covers";
import { useLula } from "@/lib/lula/progress";
import type { School } from "@/lib/lula/school";
import { cn } from "@/lib/utils";

/** Every course for a school as a poster. Point at one and its lessons come up. */
export function Posters({ school }: { school: School }) {
  const { done } = useLula();
  const list = ACADEMY.filter((c) => c.school === school);
  return (
    <ul className="posters" data-few={list.length < 5 || undefined}>
      {list.map((c, i) => {
        const b = bucket(c.bucket);
        const did = c.lessons.filter((l) => done.includes(`l:${c.id}:${l.id}`)).length;
        const passed = done.includes(`course:${c.id}`);
        return (
          <li key={c.id} style={{ "--c": b.color, "--i": i } as React.CSSProperties}>
            <Link href={`/lula/learn/${c.id}`} className="poster group">
              <Image src={courseCover(c.id)} alt="" fill unoptimized priority={i < 3} sizes="(min-width: 1100px) 26rem, 50vw" />
              <span className="poster-words">
                <span className="poster-tag">{b.name}</span>
                <span className="lula-shout poster-name">{c.name}</span>
                <span className="poster-line">{c.line}</span>
                <span className="poster-more" aria-hidden>
                  {c.lessons.map((l) => (
                    <span key={l.id} className={cn(done.includes(`l:${c.id}:${l.id}`) && "is-done")}>
                      {l.title}
                      <i>{l.minutes} min</i>
                    </span>
                  ))}
                </span>
                <span className="poster-foot">
                  {passed ? (
                    <>
                      <Check className="h-5 w-5" strokeWidth={3} aria-hidden /> Passed
                    </>
                  ) : (
                    <>
                      {did ? `${did} of ${c.lessons.length} lessons done` : `${c.lessons.length} lessons, ${c.lessons.reduce((n, l) => n + l.minutes, 0)} min`}
                      <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden />
                    </>
                  )}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
