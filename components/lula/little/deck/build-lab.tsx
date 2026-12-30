"use client";

// One thing to build: the steps to tick off, then a test log that works out
// the averages and draws them.

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { build, BUILD_POINTS, type Build } from "@/lib/lula/little/deck/builds";
import { buildKey, DECK } from "@/lib/lula/little/deck/deck";
import { award, doneOnce, updateLula, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";
import { deviceList } from "./device";
import { Listen } from "./frame";
import { BuildArt } from "./icons";

interface Log { id: string; n: string[] }
const logs = deviceList<Log>("lula:deck:tests", (v): v is Log => { const l = v as Log; return !!l && typeof l.id === "string" && Array.isArray(l.n) && l.n.length === 6 && l.n.every((x) => typeof x === "string"); }, 20);
const EMPTY = ["", "", "", "", "", ""];
const num = (t: string, max: number) => (t.trim() !== "" && Number.isFinite(Number(t)) && Number(t) >= 0 && Number(t) <= max ? Number(t) : null);
const tidy = (n: number) => `${Math.round(n * 10) / 10}`;

export function BuildLab({ id }: { id: string }) {
  const b = build(id)!;
  const { done, steps } = useLula();
  const key = `sd-${b.id}`;
  const ticked = steps[key] ?? [];
  const all = useSyncExternalStore(logs.subscribe, logs.get, logs.none);
  const n = all.find((l) => l.id === b.id)?.n ?? EMPTY;
  const vals = n.map((t) => num(t, b.test.max));
  const avg = [0, 1].map((w) => {
    const v = vals.slice(w * 3, w * 3 + 3).filter((x): x is number => x !== null);
    return v.length ? v.reduce((p, q) => p + q, 0) / v.length : null;
  });
  const built = ticked.length === b.steps.length;
  const tested = avg[0] !== null && avg[1] !== null;
  const finished = done.includes(buildKey(b.id));
  const set = (i: number, t: string) => logs.set([{ id: b.id, n: n.map((o, k) => (k === i ? t.replace(/[^0-9.]/g, "").slice(0, 5) : o)) }, ...all.filter((l) => l.id !== b.id)]);
  return (
    <div className="deck" style={{ ["--c" as string]: b.color }}>
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-5 sm:px-6">
        <Link href={`${DECK}/games#builds`} className="deck-round" aria-label="All builds"><ArrowLeft className="h-5 w-5" aria-hidden /></Link>
        <div className="mt-4 grid items-center gap-6 rounded-[2rem] bg-[var(--c)] p-6 text-[#101d38] sm:grid-cols-[1fr_auto] sm:p-9">
          <div>
            <h1 className="text-4xl sm:text-6xl">{b.name}</h1>
            <p className="mt-2 text-xl font-medium">{b.line}</p>
            <p className="mt-3 text-lg"><strong>Time:</strong> {b.mins}</p>
          </div>
          <BuildArt icon={b.icon} className="h-36 w-36 sm:h-52 sm:w-52" />
        </div>
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.8fr]">
          <section aria-labelledby="need">
            <h2 id="need" className="text-3xl">What you need</h2>
            <ul className="mt-3 grid gap-1.5 text-lg">{b.need.map((x) => <li key={x} className="border-b border-[#2b3b70] py-1.5">{x}</li>)}</ul>
            {b.careful && <p className="mt-4 rounded-2xl bg-[#ffd9cb] p-4 text-lg font-semibold text-[#101d38]">{b.careful}</p>}
          </section>
          <section aria-labelledby="steps">
            <div className="flex items-center gap-3"><h2 id="steps" className="text-3xl">Build it</h2><Listen text={b.steps.join(" ")} label="Read the steps to me" /></div>
            <ol className="mt-3 grid gap-2">
              {b.steps.map((x, i) => {
                const on = ticked.includes(i);
                return (
                  <li key={x}>
                    <button type="button" aria-pressed={on} onClick={() => (sfx.tick(), updateLula((s) => ({ ...s, steps: { ...s.steps, [key]: on ? ticked.filter((k) => k !== i) : [...ticked, i] } })))} className={cn("flex w-full items-start gap-4 rounded-2xl p-4 text-left text-lg", on ? "bg-[#22316a]" : "bg-[#1a2752] hover:bg-[#22316a]")}>
                      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-bold", on ? "bg-[var(--c)] text-[#101d38]" : "ring-2 ring-[#8fa3e6]")}>{on ? <Check className="h-5 w-5" strokeWidth={3.5} aria-label="Done" /> : i + 1}</span>
                      <span className="flex-1 pt-1">{x}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>
        <section className="mt-12 rounded-[2rem] bg-[#1a2752] p-5 sm:p-8" aria-labelledby="test">
          <h2 id="test" className="text-3xl sm:text-4xl">Test it</h2>
          <p className="mt-2 max-w-2xl text-lg">{b.test.ask} Try three times each way and write down what you get, even the bad ones.</p>
          <div className="mt-5 grid gap-6 lg:grid-cols-2">
            <div className="grid gap-5">
              {b.test.ways.map((w, k) => (
                <fieldset key={w}>
                  <legend className="text-lg font-bold">{w}</legend>
                  <div className="mt-2 flex gap-2">
                    {[0, 1, 2].map((j) => (
                      <label key={j} className="flex-1 text-base text-[#cfd8f5]">
                        Try {j + 1}
                        <input inputMode="decimal" autoComplete="off" value={n[k * 3 + j]} onChange={(e) => set(k * 3 + j, e.target.value)} className="deck-input mt-1 block w-full min-w-0" aria-label={`${w}, try ${j + 1}, in ${b.test.unit}`} />
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
              {n.some((t, i) => t !== "" && vals[i] === null) && <p role="alert" className="font-semibold text-[#ffc542]">One of those numbers looks off. The most this can be is {b.test.max}.</p>}
            </div>
            <Chart b={b} vals={vals} avg={avg} />
          </div>
          {tested && <p className="lula-pop mt-5 max-w-3xl text-xl font-semibold" role="status">{verdict(b, avg[0]!, avg[1]!)}</p>}
        </section>
        <div className="mt-8 grid gap-5 text-lg md:grid-cols-2">
          <p><strong className="block text-xl text-[var(--c)]">Think about it</strong> {b.think}</p>
          <p><strong className="block text-xl text-[var(--c)]">Somebody&apos;s real job</strong> {b.job}</p>
        </div>
        <div className="mt-8" aria-live="polite">
          {finished ? (
            <p className="deck-won font-[family-name:var(--font-pop)] text-2xl font-bold">Built and tested. That&apos;s in your record now.</p>
          ) : (
            <>
              <button type="button" className="deck-btn" disabled={!built || !tested} onClick={() => { if (doneOnce(buildKey(b.id))) award(b.bucket, BUILD_POINTS); sfx.win(); }}>I built it and tested it</button>
              {(!built || !tested) && <p className="mt-3 text-lg text-[#cfd8f5]">Tick every step and test it both ways first.</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
function verdict(b: Build, x: number, y: number): string {
  const [p, q] = b.test.ways;
  if (tidy(x) === tidy(y)) return `They came out the same, about ${tidy(x)} ${b.test.unit}. That's a real answer too. What else could you change?`;
  const [hi, lo, d] = x > y ? [p, q, x - y] : [q, p, y - x];
  return `"${hi}" got ${tidy(d)} more ${b.test.unit} than "${lo}," on average.${b.test.better === "high" ? " Do you think it would win again tomorrow?" : ""}`;
}
/** Dots are the tries, the bar is the average. */
function Chart({ b, vals, avg }: { b: Build; vals: (number | null)[]; avg: (number | null)[] }) {
  const top = Math.max(1, ...vals.map((v) => v ?? 0)) * 1.12;
  const y = (v: number) => 170 - (v / top) * 140;
  return (
    <svg viewBox="0 0 320 224" className="h-auto w-full rounded-2xl bg-[#0a1230]" role="img" aria-label={avg.map((a, i) => `${b.test.ways[i]}: ${a === null ? "no tests yet" : `average ${tidy(a)} ${b.test.unit}`}`).join(". ")}>
      <path d="M24 170h272" stroke="#8fa3e6" strokeWidth="2" />
      {b.test.ways.map((w, k) => {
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
