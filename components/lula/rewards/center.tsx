"use client";

// The rewards page: what you have, what's on the shelves, what you asked for,
// and every way to earn more.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { dropRequest, type myRewards } from "@/lib/actions/lula-rewards";
import { syncNow, useLula } from "@/lib/lula/progress";
import { ORDER_TEXT, type Reward } from "@/lib/lula/rewards";
import type { School } from "@/lib/lula/school";
import { balance, CREDIT_NAMES, WAYS } from "@/lib/lula/wallet";
import { useRun } from "@/components/lula/use-run";
import { Shelf } from "./shelf";

const day = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
/** Elementary has its own world, so skip what isn't in it. */
const LITTLE_WAYS = ["/lula/reports", "/lula/tutors"];

export function RewardCenter({ rewards, mine, school }: { rewards: Reward[]; mine: Awaited<ReturnType<typeof myRewards>>; school: School | null }) {
  const router = useRouter();
  const { busy, run, note } = useRun();
  const have = balance(useLula());
  const little = school === "elementary";
  const ways = little ? [...WAYS.filter((w) => LITTLE_WAYS.includes(w.href)), { what: "Finish a class with a teacher", points: "250, plus 30 a lesson", href: "/lula/courses" }, { what: "Play a game on Paper Hill", points: "a few each time", href: "/lula/little" }] : WAYS;
  return (
    <div className="space-y-14">
      <section className="grid gap-6 rounded-2xl bg-[var(--panel)] p-6 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-10 sm:p-8">
        <p>
          <span className="lula-shout block text-6xl tabular-nums text-[var(--gold)] sm:text-7xl">{have.toLocaleString("en-US")}</span>
          <span className="font-bold">points to spend</span>
        </p>
        <p className="max-w-xl text-lg leading-relaxed">
          {mine?.canAsk
            ? "Pick something, and your parent or guardian gets an email. When they say yes, we ship it or have it ready at an event."
            : mine
              ? "To get something from the shelves, your parent or guardian needs an account that we've talked with. Your points are saved until then."
              : "You're playing without an account. To get something from the shelves, a parent or guardian sets one up with you, and your points come along."}
          {!mine?.canAsk && (
            <Link href="/lula/family" className="mt-3 block font-bold underline underline-offset-4">
              Show a grown-up
            </Link>
          )}
        </p>
      </section>

      <section>
        <h2 className="lula-shout mb-5 text-3xl sm:text-4xl">On the shelves</h2>
        <Shelf rewards={rewards} canAsk={!!mine?.canAsk} onAsked={() => router.refresh()} />
      </section>

      {!!mine?.orders.length && (
        <section>
          <h2 className="lula-shout text-3xl sm:text-4xl">What you asked for</h2>
          <ul className="mt-5 divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {mine.orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-4">
                <span className="text-lg font-bold">
                  {o.title}
                  {o.size && `, size ${o.size}`}
                </span>
                <span className="ml-auto text-[var(--soft)]">{o.status === "sent" && o.how === "pickup" ? "Ready to pick up. Your grown-up has the details" : ORDER_TEXT[o.status]}</span>
                {o.status === "asked" && (
                  <button
                    type="button"
                    disabled={busy}
                    className="min-h-11 font-bold underline underline-offset-4"
                    onClick={async () => {
                      if (await run(() => dropRequest(o.id), "Called off. Your points are back.")) void syncNow();
                    }}
                  >
                    Never mind
                  </button>
                )}
              </li>
            ))}
          </ul>
          {note}
        </section>
      )}

      <section>
        <h2 className="lula-shout text-3xl sm:text-4xl">Ways to earn</h2>
        <ul className="mt-5 grid gap-x-10 sm:grid-cols-2">
          {ways.map((w) => (
            <li key={w.what}>
              <Link href={w.href} className="group flex min-h-14 items-baseline justify-between gap-4 border-t border-[var(--line)] py-3.5 text-lg">
                <span className="font-bold underline-offset-4 group-hover:underline">{w.what}</span>
                <span className="text-right text-[var(--soft)]">{w.points}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-4 max-w-xl text-[var(--soft)]">Points never run out, and nobody can buy them.</p>
      </section>

      {!!mine?.credits.length && (
        <section>
          <h2 className="lula-shout text-3xl sm:text-4xl">Points we added for you</h2>
          <ul className="mt-5 max-w-xl">
            {mine.credits.map((c, i) => (
              <li key={i} className="flex justify-between gap-4 border-t border-[var(--line)] py-3 text-lg">
                <span suppressHydrationWarning>
                  {CREDIT_NAMES[c.kind]}, {day(c.at)}
                </span>
                <strong className="tabular-nums text-[var(--gold)]">+{c.points}</strong>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
