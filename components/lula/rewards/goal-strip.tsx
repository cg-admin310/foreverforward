"use client";

import Link from "next/link";
import { useGoal } from "@/lib/lula/goal";
import { useLula } from "@/lib/lula/progress";
import { balance } from "@/lib/lula/wallet";

/** Where points are earned. Not inside a game or a lesson, where it would get in the way. */
const SHOW = ["/lula/base", "/lula/arcade", "/lula/courses", "/lula/projects", "/lula/little", "/lula/little/activities"];

/** The thing they picked to save for, and how close they are. Only there if they picked one. */
export function GoalStrip({ path }: { path: string }) {
  const side = path.startsWith("/lula/little") ? "little" : "teen";
  const goal = useGoal(side);
  const have = balance(useLula());
  if (!goal || !SHOW.includes(path)) return null;
  const need = goal.points - have;
  return (
    <Link href={side === "little" ? "/lula/little/rewards" : "/lula/rewards"} className="block bg-[var(--gold)] text-[#0b1230]">
      <span className="mx-auto flex min-h-12 max-w-7xl flex-wrap items-center gap-x-5 gap-y-1.5 px-4 py-2.5 font-bold sm:px-6">
        <span>
          {need > 0 ? "Saving for" : "You have enough for"} {goal.title}
        </span>
        <span aria-hidden className="h-3 min-w-24 flex-1 overflow-hidden rounded-full bg-[#0b123033]">
          <span className="block h-full rounded-full bg-[#0b1230]" style={{ width: `${Math.min(100, (100 * have) / goal.points)}%` }} />
        </span>
        <span className="tabular-nums">{need > 0 ? `${need.toLocaleString("en-US")} to go` : "Go get it"}</span>
      </span>
    </Link>
  );
}
