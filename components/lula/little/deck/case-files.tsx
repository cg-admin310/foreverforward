"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { CASES, RANKS, solved } from "@/lib/lula/little/deck/cases";
import { DECK } from "@/lib/lula/little/deck/deck";
import { useLula } from "@/lib/lula/progress";
import { cn } from "@/lib/utils";
import { CaseScene } from "./case-art";

const nextCase = (done: string[]) => CASES.find((x) => !done.includes(x.key)) ?? CASES[0];

/** The case they should open next: a folder lying open, with the whole picture clipped inside. */
export function OpenCase({ h }: { h: "h1" | "h2" }) {
  const { done } = useLula();
  const c = nextCase(done);
  const H = h;
  return (
    <div className="open-case">
      <span className="open-case-tab">The Mystery Room</span>
      <div className="open-case-words">
        <H id="mystery" className="text-4xl leading-[1.02] sm:text-6xl">{c.title}</H>
        <p className="mt-4 text-xl font-medium leading-snug sm:text-2xl">{c.hook}</p>
        <Link href={`${DECK}/mystery/${c.id}`} className="deck-btn deck-btn-navy mt-6 !min-h-16 !px-8 !text-2xl">Take the case <ArrowRight className="h-6 w-6" aria-hidden /></Link>
      </div>
      <CaseScene id={c.start[0].art} className="open-case-art" />
    </div>
  );
}
/** Every case. `rest` leaves out the one that's already lying open. */
export function CaseFiles({ rest = false }: { rest?: boolean }) {
  const { done } = useLula();
  const open = rest ? nextCase(done).id : "";
  return (
    <ul className={cn("grid gap-6", rest ? "mt-6 md:grid-cols-2" : "md:grid-cols-3")}>
      {CASES.map((c, i) => {
        if (c.id === open) return null;
        const did = done.includes(c.key);
        return (
          <li key={c.id}>
            <Link href={`${DECK}/mystery/${c.id}`} className={cn("case-file group", rest && "is-row")}>
              <span className="case-file-tab">Case {i + 1}</span>
              <span className="relative block">
                <CaseScene id={c.start[0].art} className="block aspect-[16/10] w-full" />
                {did && <span className="case-stamp">Solved</span>}
              </span>
              <span className="block p-5">
                <span className="block font-[family-name:var(--font-pop)] text-2xl font-bold leading-tight sm:text-3xl">{c.title}</span>
                <span className="mt-2 block text-lg leading-snug">{c.hook}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
export function DetectiveRank() {
  const { done } = useLula();
  const n = solved(done);
  return (
    <ol className="grid grid-cols-2 gap-x-6 gap-y-3 sm:flex sm:flex-wrap sm:gap-x-10" aria-label={`Your rank: ${RANKS[n]}`}>
      {RANKS.map((r, i) => (
        <li key={r} aria-current={i === n ? "step" : undefined} className={cn("flex items-center gap-2.5 text-lg font-bold sm:text-xl", i > n && "text-[#a9b6e2]", i === n && "text-[#ffc542]")}>
          <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", i <= n ? "bg-[#ffc542] text-[#101d38]" : "bg-[#22316a]")}>{i <= n ? <Check className="h-5 w-5" strokeWidth={4} aria-hidden /> : i}</span>{r}
        </li>
      ))}
    </ol>
  );
}
