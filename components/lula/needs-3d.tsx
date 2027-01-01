"use client";

import Link from "next/link";
import { DECK } from "@/lib/lula/little/deck/deck";
import { useCanDraw } from "./stage-box";

/** The big worlds need 3D. A computer that can't draw it gets somewhere else to go, not a crash. */
export function Needs3D({ deck, children }: { /** Somewhere else in Sky Deck to go, not the teens' side. */ deck?: boolean; children: React.ReactNode }) {
  const can = useCanDraw();
  if (can === null) return <p className="flex min-h-[70dvh] items-center justify-center text-lg font-semibold text-[var(--soft)]">Loading…</p>;
  if (can) return children;
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 sm:px-6">
      <h1 className="lula-shout text-5xl sm:text-6xl">This computer can&apos;t draw this place</h1>
      <p className="mt-5 text-xl leading-relaxed">It needs 3D graphics, and they&apos;re off or missing here. A phone or a different computer will probably work. These all work right now:</p>
      <p className="mt-7 flex flex-wrap gap-3">
        {(deck ? ([[`${DECK}/games`, "Play something"], [`${DECK}/mystery`, "Solve a mystery"], [`${DECK}/library`, "Read a book"]] as const) : ([["/lula/arcade", "Play in the arcade"], ["/lula/courses", "Take a course"], ["/lula/projects", "Make something"]] as const)).map(([href, label], i) => (
          <Link key={href} href={href} className={i ? "lula-btn lula-btn-quiet" : "lula-btn"}>{label}</Link>
        ))}
      </p>
    </div>
  );
}
