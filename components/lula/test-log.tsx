"use client";

// Try it two ways, three times each. Works out the averages and draws them.
// The numbers stay on this device.

import { useSyncExternalStore } from "react";
import type { Test } from "@/lib/lula/catalog";
import { deviceList } from "./little/deck/device";

interface Log { id: string; n: string[] }
const logs = deviceList<Log>("lula:deck:tests", (v): v is Log => { const l = v as Log; return !!l && typeof l.id === "string" && Array.isArray(l.n) && l.n.length === 6 && l.n.every((x) => typeof x === "string"); }, 40);
const EMPTY = ["", "", "", "", "", ""];
const num = (t: string, max: number) => (t.trim() !== "" && Number.isFinite(Number(t)) && Number(t) >= 0 && Number(t) <= max ? Number(t) : null);
const tidy = (n: number) => `${Math.round(n * 10) / 10}`;

export function useTries(id: string, test: Test) {
  const all = useSyncExternalStore(logs.subscribe, logs.get, logs.none);
  const n = all.find((l) => l.id === id)?.n ?? EMPTY;
  const vals = n.map((t) => num(t, test.max));
  const avg = [0, 1].map((w) => {
    const v = vals.slice(w * 3, w * 3 + 3).filter((x): x is number => x !== null);
    return v.length ? v.reduce((p, q) => p + q, 0) / v.length : null;
  });
  const set = (i: number, t: string) => logs.set([{ id: id, n: n.map((o, k) => (k === i ? t.replace(/[^0-9.]/g, "").slice(0, 5) : o)) }, ...all.filter((l) => l.id !== id)]);
  return { n, vals, avg, set, tested: avg[0] !== null && avg[1] !== null };
}

/** Colors come from --c, set by whoever holds it. */
export function TestLog({ id, test }: { id: string; test: Test }) {
  const { n, vals, avg, set, tested } = useTries(id, test);
  return (
    <>
      <p className="mt-2 max-w-2xl text-lg">{test.ask} Try three times each way and write down what you get, even the bad ones.</p>
      <div className="mt-5 grid gap-6 lg:grid-cols-2">
        <div className="grid gap-5">
          {test.ways.map((w, k) => (
            <fieldset key={w}>
              <legend className="text-lg font-bold">{w}</legend>
              <div className="mt-2 flex gap-2">
                {[0, 1, 2].map((j) => (
                  <label key={j} className="flex-1 text-base text-[#cfd8f5]">
                    Try {j + 1}
                    <input inputMode="decimal" autoComplete="off" value={n[k * 3 + j]} onChange={(e) => set(k * 3 + j, e.target.value)} className="deck-input mt-1 block w-full min-w-0" aria-label={`${w}, try ${j + 1}, in ${test.unit}`} />
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          {n.some((t, i) => t !== "" && vals[i] === null) && <p role="alert" className="font-semibold text-[#ffc542]">One of those numbers looks off. The most this can be is {test.max}.</p>}
        </div>
        <Chart test={test} vals={vals} avg={avg} />
      </div>
      {tested && <p className="lula-pop mt-5 max-w-3xl text-xl font-semibold" role="status">{verdict(test, avg[0]!, avg[1]!)}</p>}
    </>
  );
}

function verdict(test: Test, x: number, y: number): string {
  const [p, q] = test.ways;
  if (tidy(x) === tidy(y)) return `They came out the same, about ${tidy(x)} ${test.unit}. That's a real answer too. What else could you change?`;
  const [hi, lo, d] = x > y ? [p, q, x - y] : [q, p, y - x];
  return `"${hi}" got ${tidy(d)} more ${test.unit} than "${lo}," on average.${test.better === "high" ? " Do you think it would win again tomorrow?" : ""}`;
}
/** Dots are the tries, the bar is the average. */
function Chart({ test, vals, avg }: { test: Test; vals: (number | null)[]; avg: (number | null)[] }) {
  const top = Math.max(1, ...vals.map((v) => v ?? 0)) * 1.12;
  const y = (v: number) => 170 - (v / top) * 140;
  return (
    <svg viewBox="0 0 320 224" className="h-auto w-full rounded-2xl bg-[#0a1230]" role="img" aria-label={avg.map((a, i) => `${test.ways[i]}: ${a === null ? "no tests yet" : `average ${tidy(a)} ${test.unit}`}`).join(". ")}>
      <path d="M24 170h272" stroke="#8fa3e6" strokeWidth="2" />
      {test.ways.map((w, k) => {
        const x = 92 + k * 136;
        const a = avg[k];
        return (
          <g key={w}>
            {a !== null && <rect x={x - 38} y={y(a)} width="76" height={170 - y(a)} rx="6" fill={k ? "var(--c)" : "#8fa3e6"} />}
            {a !== null && <text x={x} y={Math.min(y(a), ...vals.slice(k * 3, k * 3 + 3).map((v) => (v === null ? 170 : y(v)))) - 9} textAnchor="middle" fontSize="16" fontWeight="700" fill="#fff">{tidy(a)}</text>}
            {vals.slice(k * 3, k * 3 + 3).map((v, j) => v !== null && <circle key={j} cx={x - 20 + j * 20} cy={y(v)} r="5" fill="#fff" stroke="#101d38" strokeWidth="2" />)}
            <foreignObject x={x - 64} y="174" width="128" height="46"><div className="text-center text-[13px] font-semibold leading-tight text-[#fff]">{w}</div></foreignObject>
          </g>
        );
      })}
      {avg.every((a) => a === null) && <text x="160" y="96" textAnchor="middle" fontSize="16" fill="#cfd8f5">Your numbers show up here.</text>}
    </svg>
  );
}
