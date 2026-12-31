"use client";

// What the teen and Littles reward pages have in common: your points counting
// up, what you asked for, and points we added. The two pages look nothing alike.
//
// They're built to make kids want to learn, not to keep them hooked: the counts
// are real, nothing runs out on a fake clock, nothing is a surprise box, and
// points can't be bought.

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { dropRequest, type myRewards } from "@/lib/actions/lula-rewards";
import { syncNow, unwrap, updateLula, useLula } from "@/lib/lula/progress";
import { orderStep, orderText, type Order } from "@/lib/lula/rewards";
import { balance, CREDIT_NAMES } from "@/lib/lula/wallet";
import { useRun } from "@/components/lula/use-run";

export type Mine = Awaited<ReturnType<typeof myRewards>>;
const day = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Los_Angeles" });
export const fmt = (n: number) => n.toLocaleString("en-US");

/** What you have to spend. Test mode keeps the orders on the server and the points here, so this matches them up. */
export function usePoints(mine: Mine) {
  const save = useLula();
  const held = mine?.held;
  useEffect(() => {
    if (held !== undefined) updateLula((s) => (s.held === held ? s : { ...s, held }));
  }, [held]);
  useEffect(() => void (mine && unwrap(mine.orders)), [mine]);
  return balance(save);
}

/** Counts up to what you have, once. Screen readers and calm screens get the number. */
export function Count({ to }: { to: number }) {
  const el = useRef<HTMLSpanElement>(null);
  const was = useRef(0);
  useEffect(() => {
    const from = was.current;
    was.current = to;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || from === to) return;
    const node = el.current;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 900);
      if (node) node.textContent = fmt(Math.round(from + (to - from) * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      if (node) node.textContent = fmt(to);
    };
  }, [to]);
  return (
    <>
      <span aria-hidden ref={el}>
        {fmt(to)}
      </span>
      <span className="sr-only">{fmt(to)}</span>
    </>
  );
}

function Track({ o, busy, onDrop }: { o: Order; busy: boolean; onDrop: () => void }) {
  const at = orderStep(o.status);
  return (
    <li className="grid gap-x-8 gap-y-3 py-5 sm:grid-cols-[1fr_1.2fr] sm:items-center">
      <p className="text-lg font-bold">
        {o.title}
        {o.size && `, size ${o.size}`}
        <span className="block text-base font-medium text-[var(--soft)]">{orderText(o)}</span>
      </p>
      <div className="flex items-center gap-5">
        {at > 0 && (
          <span aria-hidden className="grid flex-1 grid-cols-4 gap-1.5">
            {["Asked", "Yes", o.how === "pickup" ? "Ready" : "Sent", "Yours"].map((t, i) => (
              <span key={t} className={cn("text-sm font-semibold", i < at ? "" : "text-[var(--soft)]")}>
                <span className={cn("mb-1.5 block h-2.5 rounded-full", i < at ? "bg-[var(--gold)]" : "bg-[var(--line)]")} />
                {t}
              </span>
            ))}
          </span>
        )}
        {o.status === "asked" && (
          <button type="button" disabled={busy} className="min-h-11 shrink-0 font-bold underline underline-offset-4" onClick={onDrop}>
            Never mind
          </button>
        )}
      </div>
    </li>
  );
}


export function Orders({ mine, title = "What you asked for" }: { mine: Mine; title?: string }) {
  const router = useRouter();
  const { busy, run, note } = useRun();
  if (!mine?.orders.length) return null;
  return (
    <section>
      <h2 className="lula-shout text-3xl sm:text-4xl">{title}</h2>
      <ul className="mt-4 divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {mine.orders.map((o) => (
          <Track
            key={o.id}
            o={o}
            busy={busy}
            onDrop={async () => {
              if (!(await run(() => dropRequest(o.id), "Called off. Your points are back."))) return;
              void syncNow();
              router.refresh();
            }}
          />
        ))}
      </ul>
      {note}
    </section>
  );
}

export function Credits({ mine }: { mine: Mine }) {
  if (!mine?.credits.length) return null;
  return (
    <section>
      <h2 className="lula-shout text-3xl sm:text-4xl">Points we added for you</h2>
      <ul className="mt-5 max-w-xl">
        {mine.credits.map((c, i) => (
          <li key={i} className="flex justify-between gap-4 border-t border-[var(--line)] py-3 text-lg">
            <span>
              {CREDIT_NAMES[c.kind]}, {day(c.at)}
            </span>
            <strong className="tabular-nums text-[var(--gold)]">+{c.points}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}
