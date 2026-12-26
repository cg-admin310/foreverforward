"use client";
import { useLula } from "@/lib/lula/progress";
export function BestScore({ id }: { id: string }) {
  const best = useLula().best[id];
  return best ? <span className="tabular-nums">, your best {best}</span> : null;
}
