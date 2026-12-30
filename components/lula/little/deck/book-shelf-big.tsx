"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { bookKey, BOOKS, chapterKey, minutes, type DeckBook } from "@/lib/lula/little/deck/books";
import { DECK } from "@/lib/lula/little/deck/deck";
import { useLula } from "@/lib/lula/progress";
import { cn } from "@/lib/utils";
import { DeckCover } from "./book-covers";

export function DeckBookCard({ b }: { b: DeckBook }) {
  const { done } = useLula();
  const read = b.chapters.filter((_, i) => done.includes(chapterKey(b.id, i))).length;
  const all = done.includes(bookKey(b.id));
  return (
    <Link href={`${DECK}/library/${b.id}`} className="group block">
      <DeckCover b={b} className="transition-transform duration-200 group-hover:-translate-y-2 group-hover:-rotate-1" />
      <span className="mt-4 block text-base font-bold text-[#a4501f]">{b.kind}</span>
      <span className="mt-0.5 block text-lg leading-snug">{b.about}</span>
      <span className="mt-1.5 flex items-center gap-1.5 text-base font-semibold">
        {all ? <><Check className="h-5 w-5 text-[#0a6b56]" strokeWidth={3.5} aria-hidden /> You read this</> : b.choose ? "3 endings to find" : read ? `${read} of ${b.chapters.length} chapters read` : `${b.chapters.length > 1 ? `${b.chapters.length} chapters, ` : ""}about ${minutes(b)} minutes`}
      </span>
    </Link>
  );
}
export function DeckBooks({ most, className }: { most?: number; className?: string }) {
  return <ul className={cn("grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3 lg:gap-x-8", className)}>{BOOKS.slice(0, most).map((b) => <li key={b.id}><DeckBookCard b={b} /></li>)}</ul>;
}
