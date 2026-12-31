"use client";

// Run the car pool: get everybody to work without the bus, three mornings.

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { allThere, carried, MORNINGS, STOPS, waiting } from "@/lib/lula/car-pool";
import { sfx } from "@/lib/lula/sound";

export function CarPool({ onDone }: { onDone: () => void }) {
  const [at, setAt] = useState(0);
  const [cars, setCars] = useState([0, 0, 0]);
  const [sent, setSent] = useState(false);
  const m = MORNINGS[at];
  const free = m.cars - cars.reduce((a, b) => a + b, 0);
  const left = waiting(m, cars);
  const good = sent && allThere(m, cars);
  const move = (i: number, by: number) => {
    sfx.tick();
    setSent(false);
    setCars(cars.map((n, k) => (k === i ? n + by : n)));
  };
  const step = "flex h-12 w-12 shrink-0 items-center justify-center bg-[var(--panel)] hover:brightness-125 disabled:opacity-35";
  return (
    <div className="max-w-4xl">
      <p className="lula-shout text-4xl text-[var(--gold)] sm:text-5xl">{m.day}</p>
      <p className="mt-3 max-w-2xl text-xl font-bold leading-snug">{m.line}</p>
      <p className="mt-2 max-w-2xl text-lg text-[var(--soft)]">Each car holds 5. Close stops get more trips in before work. Two miles is a walk. Anybody farther needs a ride.</p>

      <ul className="mt-6 divide-y-2 divide-[var(--line)] border-y-2 border-[var(--line)]">
        {STOPS.map((s, i) => {
          const rides = Math.min(m.people[i], carried(i, cars[i]));
          return (
            <li key={s.miles} className="grid items-center gap-x-8 gap-y-3 py-5 sm:grid-cols-[1fr_auto]">
              <div>
                <p className="text-xl font-extrabold">
                  {s.miles} miles from work, {m.people[i]} people
                </p>
                <p className="text-[var(--soft)]">
                  Each car makes {s.trips} {s.trips === 1 ? "trip" : "trips"}: {carried(i, 1)} people.
                </p>
                <div className="mt-3 flex flex-wrap gap-1" role="img" aria-label={`${rides} have a ride, ${left[i]} don't`}>
                  {Array.from({ length: m.people[i] }, (_, k) => (
                    <span key={k} className="h-3.5 w-3.5 rounded-full" style={k < rides ? { background: "var(--gold)" } : { border: "2px solid var(--soft)" }} />
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-3" role="group" aria-label={`Cars for the ${s.miles}-mile stop`}>
                <button type="button" className={step} aria-label="One less car" disabled={!cars[i] || good} onClick={() => move(i, -1)}>
                  <Minus className="h-5 w-5" aria-hidden />
                </button>
                <span className="w-20 text-center text-lg font-bold tabular-nums" aria-live="polite">
                  <span className="lula-shout block text-4xl">{cars[i]}</span>
                  {cars[i] === 1 ? "car" : "cars"}
                </span>
                <button type="button" className={step} aria-label="One more car" disabled={!free || good} onClick={() => move(i, 1)}>
                  <Plus className="h-5 w-5" aria-hidden />
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {!good && (
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button
            type="button"
            className="lula-btn text-lg"
            onClick={() => {
              setSent(true);
              if (allThere(m, cars)) sfx.win();
              else sfx.wrong();
            }}
          >
            Send the cars
          </button>
          <p className="text-lg font-bold">
            {free} {free === 1 ? "car" : "cars"} left to send
          </p>
        </div>
      )}
      <div className="mt-6 max-w-2xl" aria-live="polite">
        {sent && !good && (
          <p className="text-lg font-bold">
            {[1, 2].filter((i) => left[i] > 0).map((i) => `${left[i]} people are still standing ${STOPS[i].miles} miles from work.`).join(" ")} Move some cars.
          </p>
        )}
        {good && (
          <>
            <p className="lula-shout text-3xl">Everybody made it{left[0] ? `, and ${left[0]} walked` : ""}</p>
            <p className="mt-3 text-lg leading-relaxed">{m.after}</p>
            <button
              type="button"
              className="lula-btn mt-6 text-lg"
              onClick={() => {
                if (at === MORNINGS.length - 1) return onDone();
                sfx.tick();
                setAt(at + 1);
                setCars([0, 0, 0]);
                setSent(false);
              }}
            >
              {at === MORNINGS.length - 1 ? "So did it work?" : "Keep going"}
            </button>
          </>
        )}
      </div>
      <p className="mt-8 text-[var(--soft)]">The stops and car counts in this puzzle are made up. What you read after each morning is real.</p>
    </div>
  );
}
