"use client";

// Pick a place, a job and how you live, then see if it survives three months.

import { useState } from "react";
import { cn } from "@/lib/utils";
import { CITY_WAGE, HOMES, METRO, monthPay, STATE_WAGE } from "@/lib/lula/wonder";
import { sfx } from "@/lib/lula/sound";

const usd = (n: number) => `${n < 0 ? "-" : ""}$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
const START = 300;
const MONTHS = [
  { title: "Month 1", line: "Nothing goes wrong. You buy a pan, a shower curtain and a trash can.", cost: 85, hours: 1 },
  { title: "Month 2", line: "Work is slow, so they cut your hours by a quarter.", cost: 0, hours: 0.75 },
  { title: "Month 3", line: "Your phone screen cracks, and a filling comes out.", cost: 340, hours: 1 },
];
const COLORS = { rent: "#FF6B4A", ride: "#6F9BFF", food: "#FFC93C", bills: "#FF8FC0", fun: "#19C3A6" };

function Dial({ label, value, set, min, max, step, show, note }: { label: string; value: number; set: (n: number) => void; min: number; max: number; step: number; show: string; note?: string }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-4 text-lg font-bold">
        {label}
        <span className="tabular-nums text-[var(--gold)]">{show}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} aria-valuetext={show} onChange={(e) => set(Number(e.target.value))} className="h-11 w-full accent-[#FFC93C]" />
      {note && <span className="-mt-1 block text-[var(--soft)]">{note}</span>}
    </label>
  );
}

export function Rent({ onDone }: { onDone: () => void }) {
  const [wage, setWage] = useState(CITY_WAGE);
  const [hours, setHours] = useState(40);
  const [home, setHome] = useState(0);
  const [car, setCar] = useState(0);
  const [food, setFood] = useState(350);
  const [bills, setBills] = useState(150);
  const [fun, setFun] = useState(100);
  const [lived, setLived] = useState<{ end: number; change: number }[] | null>(null);

  const change = <T,>(f: (v: T) => void) => (v: T) => (f(v), setLived(null));
  const pay = monthPay(wage, hours);
  const rent = HOMES[home].rent;
  const ride = car || METRO;
  const out = rent + ride + food + bills + fun;
  const left = pay.net - out;
  const parts = [["Rent", rent, COLORS.rent], ["Getting around", ride, COLORS.ride], ["Food", food, COLORS.food], ["Phone, power, internet", bills, COLORS.bills], ["Everything else", fun, COLORS.fun]] as const;
  const scale = Math.max(pay.net, out);

  function live() {
    let have = START;
    const rows: { end: number; change: number }[] = [];
    for (const m of MONTHS) {
      const net = monthPay(wage, hours * m.hours).net;
      const c = net - out - m.cost;
      have += c;
      rows.push({ end: have, change: c });
      if (have < 0) break;
    }
    setLived(rows);
    if (have < 0) sfx.wrong();
    else sfx.win();
  }
  const broke = !!lived && lived.at(-1)!.end < 0;
  const made = !!lived && !broke;
  const box = (on: boolean) => cn("flex min-h-14 w-full items-center justify-between gap-4 border-2 px-4 py-3 text-left text-lg font-bold", on ? "border-[var(--gold)] bg-[var(--panel)]" : "border-[var(--line)] hover:bg-[var(--panel)]");

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
      <div className="space-y-9">
        <fieldset>
          <legend className="lula-shout text-3xl">Your job</legend>
          <div className="mt-4 space-y-5">
            <Dial label="Pay an hour" value={wage} set={change(setWage)} min={STATE_WAGE} max={30} step={0.01} show={`$${wage.toFixed(2)}`} note={wage === CITY_WAGE ? "Minimum wage in the City of Los Angeles" : wage < CITY_WAGE ? `California's minimum is $${STATE_WAGE.toFixed(2)}. The city's is $${CITY_WAGE}.` : undefined} />
            <Dial label="Hours a week" value={hours} set={change(setHours)} min={15} max={40} step={1} show={`${hours}`} />
          </div>
        </fieldset>
        <fieldset>
          <legend className="lula-shout text-3xl">Your place</legend>
          <div className="mt-4 grid gap-2.5">
            {HOMES.map((h, i) => (
              <button key={h.id} type="button" aria-pressed={i === home} className={box(i === home)} onClick={() => (change(setHome)(i), sfx.tick())}>
                {h.name}
                <span className="shrink-0 tabular-nums">{usd(h.rent)}</span>
              </button>
            ))}
          </div>
          <p className="mt-2.5 text-[var(--soft)]">Your share of a typical LA rent, from the housing department&apos;s 2027 numbers.</p>
        </fieldset>
        <fieldset>
          <legend className="lula-shout text-3xl">Your life</legend>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            <button type="button" aria-pressed={!car} className={box(!car)} onClick={() => (change(setCar)(0), sfx.tick())}>
              Metro <span className="tabular-nums">{usd(METRO)}</span>
            </button>
            <button type="button" aria-pressed={!!car} className={box(!!car)} onClick={() => (change(setCar)(car || 550), sfx.tick())}>
              A car <span className="tabular-nums">{usd(car || 550)}</span>
            </button>
          </div>
          <p className="mt-2.5 text-[var(--soft)]">Metro stops charging at $18 a week.</p>
          <div className="mt-5 space-y-5">
            {car > 0 && <Dial label="Payment, insurance, gas" value={car} set={change(setCar)} min={150} max={1100} step={10} show={usd(car)} />}
            <Dial label="Food" value={food} set={change(setFood)} min={150} max={800} step={10} show={usd(food)} />
            <Dial label="Phone, power, internet" value={bills} set={change(setBills)} min={40} max={400} step={10} show={usd(bills)} />
            <Dial label="Everything else" value={fun} set={change(setFun)} min={0} max={500} step={10} show={usd(fun)} />
          </div>
          <p className="mt-2.5 text-[var(--soft)]">These start on stand-in numbers. Ask at home what they really cost, and use those.</p>
        </fieldset>
        <details>
          <summary className="min-h-11 cursor-pointer text-lg font-bold">Where these numbers come from</summary>
          <ul className="mt-2 list-disc space-y-2 pl-5 text-[var(--soft)]">
            <li>Pay: City of Los Angeles minimum wage since July 1, 2026, and California&apos;s from January 1, 2027.</li>
            <li>
              Rent:{" "}
              <a className="underline underline-offset-4" href="https://www.huduser.gov/portal/datasets/fmr.html" target="_blank" rel="noreferrer">
                HUD fair market rents
              </a>{" "}
              for the Los Angeles area, October 2026 to September 2027. They include basic utilities. Listings can be higher.
            </li>
            <li>
              Metro:{" "}
              <a className="underline underline-offset-4" href="https://www.metro.net/riding/fares/" target="_blank" rel="noreferrer">
                fares at metro.net
              </a>
              , checked December 2026.
            </li>
            <li>Taxes: our estimate for one person with one job in 2027. A real paycheck will be a little different.</li>
          </ul>
        </details>
      </div>

      <div className="space-y-8 lg:sticky lg:top-24">
        <section aria-labelledby="month" className="bg-[var(--deep)] p-5 sm:p-7">
          <h3 id="month" className="lula-shout text-3xl">
            One month
          </h3>
          <dl className="mt-4 space-y-1.5 text-lg">
            <div className="flex justify-between gap-4">
              <dt>You earn</dt>
              <dd className="tabular-nums">{usd(pay.gross)}</dd>
            </div>
            <div className="flex justify-between gap-4 text-[var(--soft)]">
              <dt>Taxes and state disability, about</dt>
              <dd className="tabular-nums">{usd(-pay.taxes)}</dd>
            </div>
            <div className="flex justify-between gap-4 text-xl font-extrabold">
              <dt>You take home</dt>
              <dd className="tabular-nums">{usd(pay.net)}</dd>
            </div>
          </dl>
          <div className="relative mt-5 flex h-12 overflow-hidden bg-[var(--panel)]" aria-hidden>
            {parts.map(([name, n, color]) => (
              <span key={name} className="h-full border-r-2 border-[var(--deep)] transition-[width] duration-300" style={{ width: `${(100 * n) / scale}%`, background: color }} />
            ))}
            {left < 0 && <span className="absolute inset-y-0 border-l-4 border-white" style={{ left: `${(100 * pay.net) / scale}%` }} />}
          </div>
          {left < 0 && <p className="mt-1.5 font-semibold">The white line is where your pay runs out.</p>}
          <ul className="mt-4 space-y-1.5">
            {parts.map(([name, n, color]) => (
              <li key={name} className="flex items-center gap-3">
                <span aria-hidden className="h-3.5 w-3.5" style={{ background: color }} />
                <span className="flex-1">
                  {name}
                  {name === "Rent" && <strong> ({Math.round((100 * n) / pay.net)}% of take-home)</strong>}
                </span>
                <span className="tabular-nums">{usd(n)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-5 flex items-baseline justify-between gap-4 border-t-2 border-[var(--line)] pt-4 text-xl font-extrabold">
            {left < 0 ? "Short every month" : "Left over"}
            <span className={cn("lula-shout text-5xl", left < 0 ? "text-[#FF8A7D]" : "text-[var(--gold)]")}>{usd(left)}</span>
          </p>
          {!made && (
            <button type="button" className="lula-btn mt-5 w-full text-lg" onClick={live}>
              {lived ? "Try those three months again" : "Live three months"}
            </button>
          )}
        </section>

        <div aria-live="polite">
          {lived && (
            <section aria-labelledby="lived">
              <h3 id="lived" className="lula-shout text-3xl">
                {broke ? `You ran out in month ${lived.length}` : "You made it"}
              </h3>
              <p className="mt-2 text-lg">You moved in with {usd(START)} in the bank.</p>
              <ol className="mt-4 divide-y-2 divide-[var(--line)] border-y-2 border-[var(--line)]">
                {lived.map((r, i) => (
                  <li key={i} className="py-4 text-lg">
                    <div className="flex items-baseline justify-between gap-4 font-extrabold">
                      {MONTHS[i].title}
                      <span className={cn("tabular-nums", r.end < 0 && "text-[#FF8A7D]")}>{usd(r.end)} in the bank</span>
                    </div>
                    <p className="mt-1">
                      {MONTHS[i].line}
                      {MONTHS[i].cost > 0 && ` ${usd(MONTHS[i].cost)}.`}
                    </p>
                  </li>
                ))}
              </ol>
              {broke ? (
                <p className="mt-5 text-lg font-bold">{home < 2 ? "Look at the biggest bar. What happens if you share it?" : "Close. Change one thing and live it again."}</p>
              ) : (
                <button type="button" className="lula-btn mt-6 text-lg" onClick={onDone}>
                  So can I move out?
                </button>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
