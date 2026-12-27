"use client";

import Link from "next/link";
import { useState } from "react";
import { useRun } from "@/components/lula/use-run";
import { chooseMonth, type Teaching } from "@/lib/actions/lula-tutoring";
import { dayText, hoursText, money, monthText, type PayMonth } from "@/lib/lula/tutoring-shared";
import { cn } from "@/lib/utils";

const card = "rounded-2xl bg-[var(--panel)] p-5 sm:p-7";

function Month({ m }: { m: PayMonth }) {
  const { busy, run, note } = useRun();
  const [change, setChange] = useState(false);
  const picking = !m.settledAt && (!m.choice || change);
  return (
    <li className={cn(card, !m.choice && "border-2 border-[var(--gold)]")}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h3 className="text-2xl font-extrabold">{monthText(m.month)}</h3>
        <p className="text-lg">
          {hoursText(m.minutes)}, <strong>{money(m.cents)}</strong>
        </p>
      </div>
      {picking ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {(
            [
              ["pay", "Pay me", "Forever Forward sends it to you and tells you when."],
              ["give", "Give it back", "It stays in the fund for more free tutoring. You get a gift receipt for your taxes."],
            ] as const
          ).map(([id, name, about]) => (
            <button key={id} type="button" disabled={busy} className="rounded-xl bg-white p-5 text-left text-[var(--ink)] hover:brightness-95" onClick={async () => (await run(() => chooseMonth(m.id, id), "Got it. You can change this until we finish it.")) && setChange(false)}>
              <span className="block text-xl font-extrabold">{name}</span>
              <span className="mt-1 block leading-snug">{about}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="mt-3 flex flex-wrap items-center gap-x-6 text-lg">
          {m.settledAt ? (
            m.choice === "pay" ? (
              `Paid ${dayText(m.settledAt)}. ${m.how}`
            ) : (
              <>
                You gave this back on {dayText(m.settledAt)}. Thank you.
                <Link href={`/lula/studio/hours/receipt/${m.id}`} className="font-semibold underline underline-offset-4">
                  See the receipt
                </Link>
              </>
            )
          ) : (
            <>
              {m.choice === "pay" ? "You're getting paid. We'll email you when it's sent." : "You're giving it back. We'll email your receipt."}
              <button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={() => setChange(true)}>
                Change my mind
              </button>
            </>
          )}
        </p>
      )}
      {note}
    </li>
  );
}

export function Hours({ d }: { d: Teaching }) {
  const waiting = d.recent.filter((s) => s.counted === "waiting");
  return (
    <div className="space-y-10">
      <dl className="grid gap-4 sm:grid-cols-3">
        {[
          ["This month", hoursText(d.thisMonth.minutes), d.thisMonth.cents !== null ? `About ${money(d.thisMonth.cents)} so far` : d.thisMonth.minutes ? "The hourly rate isn't set yet. Your time still counts." : ""],
          ["All time", hoursText(d.allTime.minutes), `${d.allTime.kids} kid${d.allTime.kids === 1 ? "" : "s"} tutored`],
          ["You've given back", money(d.allTime.given), ""],
        ].map(([k, v, more]) => (
          <div key={k} className={card}>
            <dt className="font-semibold text-[var(--soft)]">{k}</dt>
            <dd className="lula-shout mt-2 text-4xl">{v}</dd>
            {more && <dd className="mt-2 text-[var(--soft)]">{more}</dd>}
          </div>
        ))}
      </dl>
      <section>
        <h2 className="lula-shout text-3xl">Your months</h2>
        {d.months.length ? (
          <ul className="mt-5 space-y-4">
            {d.months.map((m) => (
              <Month key={m.id} m={m} />
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-lg text-[var(--soft)]">On the 1st we add up the month before and email you. Then you choose: get paid, or give it back.</p>
        )}
        <details className="mt-5 max-w-3xl">
          <summary className="min-h-11 cursor-pointer py-2 text-lg font-semibold">How this works with taxes</summary>
          <div className="space-y-3 text-lg leading-relaxed text-[var(--soft)]">
            <p>What you earn is income, and that&apos;s true even if you give it back. The IRS doesn&apos;t let anybody deduct the value of their time. So we treat it as pay you earned, then a money gift you made, and that gift is what your receipt is for.</p>
            <p>Whether it lowers your taxes depends on your own return. A tax preparer can tell you.</p>
          </div>
        </details>
      </section>
      <section>
        <h2 className="lula-shout text-3xl">Your sessions</h2>
        {waiting.length > 0 && <p className="mt-3 text-lg">{waiting.length === 1 ? "One is" : `${waiting.length} are`} waiting for Forever Forward to check. They count once we do.</p>}
        {d.recent.length ? (
          <div className="mt-5 overflow-x-auto rounded-2xl bg-[var(--panel)]">
            <table className="w-full min-w-[34rem] text-left">
              <thead>
                <tr className="border-b border-[var(--line)] text-[var(--soft)]">
                  <th className="p-4 font-semibold">Day</th>
                  <th className="p-4 font-semibold">With</th>
                  <th className="p-4 font-semibold">Time</th>
                  <th className="p-4 font-semibold">Counts?</th>
                </tr>
              </thead>
              <tbody>
                {d.recent.map((s) => (
                  <tr key={s.id} className="border-b border-[var(--line)] last:border-0">
                    <td className="p-4">{dayText(s.beganAt ?? s.startsAt)}</td>
                    <td className="p-4">{s.kids.map((k) => k.name).join(", ")}</td>
                    <td className="p-4 font-bold">{s.status === "missed" ? "Nobody came" : hoursText(s.minutes)}</td>
                    <td className="p-4">{s.status === "missed" ? "No" : s.counted === "ok" ? "Yes" : s.counted === "waiting" ? `Being checked. ${s.why}.` : "No. Write to us if that's wrong."}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-3 text-lg text-[var(--soft)]">Press Start when you begin and Finish when you&apos;re done. That&apos;s all you have to do.</p>
        )}
      </section>
    </div>
  );
}
