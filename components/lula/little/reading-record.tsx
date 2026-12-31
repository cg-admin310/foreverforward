"use client";

import { useLula } from "@/lib/lula/progress";

export function ReadingRecord({ id, questions, words, pages }: { id: string; questions: number; words: number; pages: number }) {
  const { reading } = useLula();
  const read = reading["me:" + id] ?? 0;
  const heard = reading["sprig:" + id] ?? 0;
  return <span className="mt-3 block text-base font-bold text-[#175856]">
    {pages} pages · {words} words<br />
    {read + heard ? <>I read it: {read} · Sprig read it: {heard}<br />Best first tries: {reading["best:" + id] ?? 0} of {questions}</> : "Earn planet points"}
  </span>;
}
