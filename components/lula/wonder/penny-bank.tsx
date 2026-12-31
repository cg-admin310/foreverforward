"use client";

// Pick how much of everybody's savings to lend, then live with it for ten years.

import { useState } from "react";
import { HOME_GOAL, runBank, SCARE, SCARE_YEAR, START_SAVINGS } from "@/lib/lula/penny-bank";
import { sfx } from "@/lib/lula/sound";

const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

export function PennyBank({ onDone }: { onDone: () => void }) {
  const [share, setShare] = useState(20);
  const [ran, setRan] = useState<number | null>(null);
  const result = ran === null ? null : runBank(ran / 100);
  const most = result ? Math.max(...result.years.map((y) => y.savings)) : 1;
  const last = result?.years.at(-1);
  const won = !!result && result.open && result.homes >= HOME_GOAL;
  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-14">
      <div>
        <p className="text-lg leading-relaxed">
          Your neighbors just trusted you with {usd(START_SAVINGS)}. Lend it out and families can buy homes. Keep it in the vault and it&apos;s there when people want it back.
        </p>
        <p className="mt-4 text-xl font-extrabold">Help {HOME_GOAL} families buy homes in ten years, and keep the doors open.</p>
        <label className="mt-7 block">
          <span className="flex items-baseline justify-between gap-4 text-lg font-bold">
            Lend out
            <span className="lula-shout text-5xl text-[var(--gold)]">{share}%</span>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={share}
            aria-valuetext={`${share} percent lent, ${100 - share} percent kept`}
            onChange={(e) => {
              setShare(Number(e.target.value));
              setRan(null);
            }}
            className="h-12 w-full accent-[#ffb92e]"
          />
        </label>
        <div className="flex h-10 overflow-hidden font-bold text-[var(--ink)]" aria-hidden>
          <span className="flex items-center justify-center overflow-hidden bg-[var(--gold)]" style={{ width: `${share}%` }}>
            {share >= 20 && "Homes"}
          </span>
          <span className="flex flex-1 items-center justify-center overflow-hidden bg-[var(--cream)]">{share <= 80 && "Vault"}</span>
        </div>
        {!won && (
          <button
            type="button"
            className="lula-btn mt-7 text-lg"
            onClick={() => {
              setRan(share);
              const r = runBank(share / 100);
              if (r.open && r.homes >= HOME_GOAL) sfx.win();
              else sfx.wrong();
            }}
          >
            Run it for ten years
          </button>
        )}
        <p className="mt-6 text-[var(--soft)]">This bank is made up, with home loans of $1,000. The {usd(START_SAVINGS)} is close to what Walker&apos;s bank really took in on day one.</p>
      </div>

      <div className="bg-[var(--deep)] p-5 sm:p-7">
        {!result || !last ? (
          <p className="text-lg text-[var(--soft)]">Pick a number, then run it. One of those ten years will be a bad one.</p>
        ) : (
          <div aria-live="polite">
            <h3 className="lula-shout text-3xl sm:text-4xl">{!result.open ? `Closed in year ${last.year}` : won ? "Still open, and it worked" : "Still open"}</h3>
            <p className="mt-3 text-lg font-semibold">
              {result.homes} {result.homes === 1 ? "family" : "families"} bought homes.{" "}
              {!result.open
                ? `Then word went around that a bank was in trouble. People came for ${usd(last.asked ?? 0)}, and the vault only had ${usd(last.savings - last.lent)}.`
                : won
                  ? `In year ${SCARE_YEAR} people got scared and took out ${Math.round(SCARE * 100)}% of the savings. You had it.`
                  : "The money was safe, but most of it just sat there. Could you help more?"}
            </p>
            <ol className="mt-6 flex h-56 items-end gap-1.5 sm:gap-2.5" aria-label="Savings each year, and how much was lent">
              {Array.from({ length: 10 }, (_, i) => {
                const y = result.years[i];
                return (
                  <li key={i} className="flex h-full flex-1 flex-col justify-end text-center">
                    {y ? (
                      <>
                        <span className="sr-only">
                          Year {y.year}: {usd(y.savings)} saved, {usd(y.lent)} lent, {y.homes} {y.homes === 1 ? "home" : "homes"} so far{y.asked ? ", the bad year" : ""}
                        </span>
                        <span aria-hidden className="flex flex-col justify-end" style={{ height: `${(88 * y.savings) / most}%` }}>
                          <span className="bg-[var(--cream)]" style={{ height: `${100 * (1 - y.lent / y.savings)}%` }} />
                          <span className="bg-[var(--gold)]" style={{ height: `${(100 * y.lent) / y.savings}%` }} />
                        </span>
                      </>
                    ) : (
                      <span className="border-b-4 border-dotted border-[var(--line)]" />
                    )}
                    <span aria-hidden className="mt-1.5 text-sm font-bold">
                      {i + 1}
                    </span>
                  </li>
                );
              })}
            </ol>
            <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[var(--soft)]">
              <span className="flex items-center gap-2">
                <span aria-hidden className="h-3.5 w-3.5 bg-[var(--gold)]" /> Lent for homes
              </span>
              <span className="flex items-center gap-2">
                <span aria-hidden className="h-3.5 w-3.5 bg-[var(--cream)]" /> In the vault
              </span>
              <span>Year {SCARE_YEAR} is the bad one.</span>
            </p>
            {won && (
              <button type="button" className="lula-btn mt-7 text-lg" onClick={onDone}>
                How did she do it?
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
