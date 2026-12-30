"use client";

import { useState } from "react";
import { Check, FlaskConical, X } from "lucide-react";
import { CIRCUITS, firstGates, flow, GATES, ONE_IN, testAll, TWO, type Gate } from "@/lib/lula/little/deck/gates";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";
import { GameFrame, Listen, Oops, useLevel, Won, type Level } from "./frame";

export function LightBlock() {
  const l = useLevel("light-the-block");
  return (
    <GameFrame l={l} names={CIRCUITS.map((c) => c.name)}>
      <Puzzle l={l} />
    </GameFrame>
  );
}

const [GW, GH, GAP, ROW] = [104, 58, 158, 92];
function Puzzle({ l }: { l: Level }) {
  const c = CIRCUITS[l.at];
  const [gates, setGates] = useState<Gate[]>(() => firstGates(c));
  const [on, setOn] = useState<boolean[]>(() => c.inputs.map(() => false));
  const [rows, setRows] = useState<ReturnType<typeof testAll> | null>(null);
  const [hint, setHint] = useState(false);
  const live = flow(c, gates, on);
  const lit = live.at(-1)!;
  const deep = Math.max(...c.gates.map((g) => g.x));
  const W = 190 + deep * GAP + 100;
  const H = Math.max(c.inputs.length, ...c.gates.map((g) => g.y + 1)) * ROW;
  const inAt = (i: number) => ({ x: 172, y: i * ROW + ROW / 2 });
  const gateAt = (i: number) => ({ x: 60 + c.gates[i].x * GAP, y: c.gates[i].y * ROW + ROW / 2 });
  const swap = (i: number) => {
    const list = c.gates[i].in.length === 1 ? ONE_IN : TWO;
    setGates(gates.map((g, k) => (k === i ? list[(list.indexOf(g) + 1) % list.length] : g)));
    setRows(null);
    sfx.tick();
  };
  const last = gateAt(c.gates.length - 1);
  const end = { x: W - 62, y: last.y };
  const wire = (x1: number, y1: number, x2: number, y2: number) => `M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`;
  const bad = rows?.filter((r) => !r.ok).length ?? 0;
  return (
    <>
      <div className="flex max-w-4xl items-start gap-3 rounded-2xl bg-[var(--c)] p-4 text-[#101d38] sm:p-5">
        <p className="flex-1 text-xl font-semibold leading-snug sm:text-2xl">{c.rule}</p>
        <Listen text={c.rule} />
      </div>
      <div className="mt-5 grid items-start gap-6 lg:grid-cols-[1.45fr_1fr]">
        <div className="overflow-x-auto rounded-3xl bg-[#0a1230] p-3 ring-2 ring-[#2b3b70] sm:p-5">
          <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" style={{ minWidth: deep > 1 ? 480 : undefined }} role="group" aria-label="The circuit">
            {c.gates.map((g, i) => {
              const at = gateAt(i);
              return g.in.map((k, n) => {
                const from = k[0] === "g" ? { ...gateAt(Number(k.slice(1))), on: live[Number(k.slice(1))], w: GW } : { ...inAt(Number(k)), on: on[Number(k)], w: 0 };
                const y = at.y + (g.in.length === 1 ? 0 : n === 0 ? -14 : 14);
                return <path key={`${i}${n}`} d={wire(from.x + from.w, from.y, at.x, y)} fill="none" stroke={from.on ? "#ffc542" : "#34457f"} strokeWidth="6" strokeLinecap="round" />;
              });
            })}
            <path d={wire(last.x + GW, last.y, end.x - 34, end.y)} fill="none" stroke={lit ? "#ffc542" : "#34457f"} strokeWidth="6" />
            {c.inputs.map((name, i) => {
              const { y } = inAt(i);
              return (
                <g key={name} role="switch" tabIndex={0} aria-checked={on[i]} aria-label={name} className="cursor-pointer" onClick={() => (sfx.tick(), setOn(on.map((v, k) => (k === i ? !v : v))))} onKeyDown={(e) => (e.key === " " || e.key === "Enter") && (e.preventDefault(), setOn(on.map((v, k) => (k === i ? !v : v))))}>
                  <rect x="4" y={y - 34} width="172" height="68" rx="16" fill="#22316a" />
                  <rect x="118" y={y - 14} width="48" height="28" rx="14" fill={on[i] ? "#ffc542" : "#0a1230"} />
                  <circle cx={on[i] ? 152 : 132} cy={y} r="10" fill={on[i] ? "#101d38" : "#8c9bcf"} />
                  <foreignObject x="12" y={y - 32} width="104" height="64">
                    <div className="flex h-full items-center text-[15px] font-semibold leading-tight text-[#fff]">{name}</div>
                  </foreignObject>
                </g>
              );
            })}
            {c.gates.map((_, i) => {
              const { x, y } = gateAt(i);
              return (
                <g key={i} role="button" tabIndex={0} aria-label={`Gate ${i + 1}: ${GATES[gates[i]].name}. Tap to change it.`} className="cursor-pointer" onClick={() => swap(i)} onKeyDown={(e) => (e.key === " " || e.key === "Enter") && (e.preventDefault(), swap(i))}>
                  <rect x={x} y={y - GH / 2} width={GW} height={GH} rx="14" fill={live[i] ? "#ffc542" : "#d9e2ff"} />
                  <text x={x + GW / 2} y={y - 1} textAnchor="middle" fontSize={gates[i] === "ONE" ? 16 : 20} fontWeight="700" fill="#101d38">{GATES[gates[i]].name}</text>
                  <text x={x + GW / 2} y={y + 18} textAnchor="middle" fontSize="12" fontWeight="600" fill="#101d38">tap to change</text>
                </g>
              );
            })}
            <circle cx={end.x} cy={end.y} r="34" fill={lit ? "#ffe9a8" : "#22316a"} stroke={lit ? "#ffc542" : "#34457f"} strokeWidth="6" />
            <path d={`M${end.x - 11} ${end.y - 5}a11 11 0 1 1 22 0c0 6-5 8-5 14h-12c0-6-5-8-5-14zM${end.x - 5} ${end.y + 15}h10`} fill={lit ? "#ffb92e" : "none"} stroke={lit ? "#101d38" : "#8c9bcf"} strokeWidth="3" strokeLinecap="round" />
            <text x={end.x} y={end.y + 56} textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff">{c.out}</text>
          </svg>
        </div>
        <div>
          <p className="mb-3 inline-flex rounded-xl bg-[#1a2752] px-4 py-2.5 text-lg font-bold" aria-live="polite">{c.out} right now:&nbsp;<span className={lit ? "text-[#ffc542]" : "text-[#cfd8f5]"}>{lit ? "on" : "off"}</span></p>
          <p className="text-lg">Flip the switches to try it out. When you think it&apos;s right, test every way at once.</p>
          <button
            type="button"
            className="deck-btn mt-4"
            onClick={() => {
              const r = testAll(c, gates);
              setRows(r);
              if (r.every((x) => x.ok)) l.win();
              else sfx.wrong();
            }}
          >
            <FlaskConical className="h-5 w-5" aria-hidden /> Test all {2 ** c.inputs.length} ways
          </button>
          <details className="mt-4 rounded-2xl bg-[#1a2752] p-4 text-lg">
            <summary className="cursor-pointer font-bold">What each gate does</summary>
            <ul className="mt-2 grid gap-1">
              {(Object.keys(GATES) as Gate[]).map((g) => <li key={g}><strong className="text-[var(--c)]">{GATES[g].name}</strong> {GATES[g].says}</li>)}
            </ul>
          </details>
          {!l.won && <p className="mt-3 text-lg">{hint ? <><strong className="text-[var(--c)]">Hint:</strong> {c.hint}</> : <button type="button" className="min-h-11 font-bold underline underline-offset-4" onClick={() => setHint(true)}>I need a hint</button>}</p>}
        </div>
      </div>
      <div className="mt-5" aria-live="polite">
        {rows && (l.won ? <Won l={l} title={`All ${rows.length} tests passed!`}>Your circuit follows the rule every single time. That&apos;s how chips get checked before anybody builds one.</Won> : <Oops>{bad === 1 ? "One way" : `${bad} ways`} didn&apos;t follow the rule. Look at the rows with an X, then set the switches that way and watch the wires.</Oops>)}
      </div>
      {rows && (
        <div className="mt-5 overflow-x-auto">
          <table className="deck-table">
            <caption className="sr-only">Every way the switches could be set</caption>
            <thead><tr>{c.inputs.map((n) => <th key={n} scope="col">{n}</th>)}<th scope="col">{c.out} should be</th><th scope="col">Yours is</th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className={cn(!r.ok && "is-bad")}>
                  {r.s.map((v, k) => <td key={k}>{v ? "yes" : "no"}</td>)}
                  <td>{r.want ? "on" : "off"}</td>
                  <td className="font-bold"><span className="inline-flex items-center gap-1.5">{r.got ? "on" : "off"} {r.ok ? <Check className="h-5 w-5" strokeWidth={3.5} aria-label="right" /> : <X className="h-5 w-5" strokeWidth={3.5} aria-label="wrong" />}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
