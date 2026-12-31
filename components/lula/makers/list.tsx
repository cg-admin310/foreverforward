"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { EXHIBITS, makerHref, makerKey, type Exhibit } from "@/lib/lula/museum";
import { useLula } from "@/lib/lula/progress";
import { MakerArt } from "./art";

/** Every invention, as something to pick up. `not` leaves one out. */
export function MakerList({ not }: { not?: string }) {
  const { done } = useLula();
  const list: Exhibit[] = EXHIBITS.filter((e) => e.id !== not);
  return (
    <ul className={not ? "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6" : "grid gap-5 sm:grid-cols-2 lg:grid-cols-4"}>
      {list.map((e, i) => (
        <li key={e.id} className={!not && i === 0 ? "sm:col-span-2" : ""}>
          <Link href={makerHref(e)} className={`lula-cut group flex h-full flex-col justify-between text-[var(--ink)] ${not ? "p-4 pb-6" : "min-h-80 p-6 pb-9"}`} style={{ background: [0, 3, 5, 6].includes(i) ? "var(--gold)" : "var(--cream)" }}>
            <MakerArt id={e.id} className={`mx-auto w-full transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105 ${not ? "max-w-36" : i === 0 ? "max-w-80" : "max-w-56"}`} />
            <span className={not ? "mt-3" : "mt-6"}>
              <span className={not ? "block font-extrabold leading-tight" : `lula-shout block ${i === 0 ? "text-4xl sm:text-5xl" : "text-3xl"}`}>{e.title}</span>
              {!not && (
                <span className="mt-2 flex items-center gap-1.5 text-lg font-bold">
                  {done.includes(makerKey(e.id)) && <Check className="h-5 w-5 shrink-0" strokeWidth={3} role="img" aria-label="You ran this" />}
                  {e.name}
                </span>
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
