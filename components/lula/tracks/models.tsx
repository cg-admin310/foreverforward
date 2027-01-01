"use client";

// Pictures for the math: ten frames, number lines, clocks, coins and graphs.
// Each has a line of words that says what's in it, without giving the answer.

import type { Model } from "@/lib/lula/tracks/math-kit";

const A = "#3c8fd9", B = "#e0793a", LINE = "currentColor";
const SHAPE: Record<number, number> = { 3: -90, 4: -45, 5: -90, 6: 0 };
const ring = (n: number, r: number, turn = -90) => Array.from({ length: n }, (_, i) => { const a = ((turn + (360 * i) / n) * Math.PI) / 180; return [100 + r * Math.cos(a), 100 + r * Math.sin(a)]; });
const COIN: Record<number, [string, number, string]> = { 1: ["#c98352", 25, "penny"], 5: ["#b9c0c9", 29, "nickel"], 10: ["#d3d9e0", 23, "dime"], 25: ["#c3cad3", 34, "quarter"] };

function Frame({ from, a, b, cross, total }: { from: number; a: number; b: number; cross: number; total: number }) {
  return (
    <g transform={`translate(${from ? 235 : 5} 5)`}>
      {Array.from({ length: 10 }, (_, i) => {
        const n = from + i, x = (i % 5) * 44, y = Math.floor(i / 5) * 44, on = n < total;
        return (
          <g key={i}>
            <rect x={x} y={y} width={44} height={44} fill="none" stroke={LINE} strokeWidth={2.5} />
            {on && <circle cx={x + 22} cy={y + 22} r={15} fill={n < a ? A : B} />}
            {on && n >= a + b - cross && <path d={`M${x + 8} ${y + 8}l28 28M${x + 36} ${y + 8}l-28 28`} stroke="#c0392b" strokeWidth={5} strokeLinecap="round" />}
          </g>
        );
      })}
    </g>
  );
}

export function MathModel({ m }: { m: Model }) {
  const svg = "mx-auto block h-auto max-h-56 w-full max-w-md";
  const text = { fill: LINE, fontWeight: 800, textAnchor: "middle" as const };
  switch (m.t) {
    case "dots": {
      const total = m.a + (m.b ?? 0), two = total > 10;
      return (
        <svg viewBox={`0 0 ${two ? 460 : 230} 98`} className={svg} role="img" aria-label={m.b ? `${m.a} blue dots and ${m.b} orange dots` : m.cross ? `${m.a} dots, with ${m.cross} crossed out` : `${m.a} dots in a ten frame`}>
          <Frame from={0} a={m.a} b={m.b ?? 0} cross={m.cross ?? 0} total={total} />
          {two && <Frame from={10} a={m.a} b={m.b ?? 0} cross={m.cross ?? 0} total={total} />}
        </svg>
      );
    }
    case "line": {
      const n = (m.to - m.from) / m.step, x = (v: number) => 20 + ((v - m.from) * 420) / (m.to - m.from);
      return (
        <svg viewBox="0 0 460 110" className={svg} role="img" aria-label={`A number line from ${m.from} to ${m.to}, starting at ${m.start}`}>
          <path d="M8 78H452" stroke={LINE} strokeWidth={3} />
          {Array.from({ length: n + 1 }, (_, i) => m.from + i * m.step).map((v) => (
            <g key={v}>
              <path d={`M${x(v)} 70v16`} stroke={LINE} strokeWidth={3} />
              {(n <= 12 || v % (m.step * 5) === 0) && <text x={x(v)} y={105} fontSize={16} {...text}>{v < 0 ? `−${-v}` : v}</text>}
            </g>
          ))}
          {Array.from({ length: m.hops }, (_, i) => {
            const a = x(m.start + i * m.by), b = x(m.start + (i + 1) * m.by);
            return <path key={i} d={`M${a} 70Q${(a + b) / 2} ${m.hops === 1 ? 10 : 32} ${b} 70`} fill="none" stroke={B} strokeWidth={4} />;
          })}
          <circle cx={x(m.start)} cy={78} r={8} fill={A} />
        </svg>
      );
    }
    case "blocks": {
      const w = m.h * 66 + m.t10 * 15 + Math.ceil(m.o / 5) * 15 + 30;
      return (
        <svg viewBox={`0 0 ${Math.max(w, 180)} 74`} className={svg} role="img" aria-label={[m.h && `${m.h} hundreds`, m.t10 && `${m.t10} tens`, m.o && `${m.o} ones`].filter(Boolean).join(", ")}>
          {Array.from({ length: m.h }, (_, i) => (
            <g key={`h${i}`} transform={`translate(${4 + i * 66} 6)`}>
              <rect width={60} height={60} fill="#7fb069" stroke="#2f5d3a" strokeWidth={2} />
              <path d={Array.from({ length: 9 }, (_, k) => `M${(k + 1) * 6} 0v60M0 ${(k + 1) * 6}h60`).join("")} stroke="#2f5d3a" strokeWidth={0.7} />
            </g>
          ))}
          {Array.from({ length: m.t10 }, (_, i) => (
            <g key={`t${i}`} transform={`translate(${10 + m.h * 66 + i * 15} 6)`}>
              <rect width={10} height={60} fill={A} stroke="#1d4e7a" strokeWidth={1.5} />
              <path d={Array.from({ length: 9 }, (_, k) => `M0 ${(k + 1) * 6}h10`).join("")} stroke="#1d4e7a" strokeWidth={0.8} />
            </g>
          ))}
          {Array.from({ length: m.o }, (_, i) => (
            <rect key={`o${i}`} x={18 + m.h * 66 + m.t10 * 15 + Math.floor(i / 5) * 15} y={54 - (i % 5) * 12} width={10} height={10} fill={B} stroke="#7d3d15" strokeWidth={1.5} />
          ))}
        </svg>
      );
    }
    case "clock": {
      const hand = (turn: number, len: number, w: number, color: string) => { const a = ((turn - 90) * Math.PI) / 180; return <path d={`M100 100L${100 + len * Math.cos(a)} ${100 + len * Math.sin(a)}`} stroke={color} strokeWidth={w} strokeLinecap="round" />; };
      return (
        <svg viewBox="0 0 200 200" className={svg} role="img" aria-label={`A clock. The short hand is ${m.m ? "past" : "on"} ${m.h} and the long hand is on ${m.m / 5 || 12}`}>
          <circle cx={100} cy={100} r={94} fill="#fff" stroke="#101d38" strokeWidth={7} />
          {ring(12, 74, -60).map(([x, y], i) => <text key={i} x={x} y={y + 7} fontSize={20} fontWeight={800} textAnchor="middle" fill="#101d38">{i + 1}</text>)}
          {hand((m.h % 12) * 30 + m.m / 2, 42, 9, "#c0392b")}
          {hand(m.m * 6, 64, 6, "#1d4e7a")}
          <circle cx={100} cy={100} r={7} fill="#101d38" />
        </svg>
      );
    }
    case "coins":
      return (
        <svg viewBox={`0 0 ${m.list.length * 76} 80`} className={svg} role="img" aria-label={m.list.map((c) => COIN[c][2]).join(", ")}>
          {m.list.map((c, i) => (
            <g key={i}>
              <circle cx={38 + i * 76} cy={38} r={COIN[c][1]} fill={COIN[c][0]} stroke="#4b5563" strokeWidth={3} />
              <text x={38 + i * 76} y={44} fontSize={17} fontWeight={800} textAnchor="middle" fill="#101d38">{c}¢</text>
            </g>
          ))}
        </svg>
      );
    case "bars": {
      const top = Math.max(...m.rows.map((r) => r[1])), step = m.rows.every((r) => r[1] % 2 === 0) && top > 8 ? 2 : 1, u = 300 / Math.max(top, step * 4);
      return (
        <svg viewBox="0 0 400 150" className={svg} role="img" aria-label={`A graph. ${m.rows.map(([n, v]) => `${n}: ${v}`).join(". ")}`}>
          {m.rows.map(([name, v], i) => (
            <g key={name}>
              <text x={66} y={30 + i * 40} fontSize={17} fill={LINE} fontWeight={800} textAnchor="end">{name}</text>
              <rect x={76} y={8 + i * 40} width={v * u} height={30} fill={[A, B, "#7fb069"][i]} />
              {Array.from({ length: Math.floor(v / step) }, (_, k) => <path key={k} d={`M${76 + (k + 1) * step * u} ${8 + i * 40}v30`} stroke="#fff" strokeWidth={2} />)}
            </g>
          ))}
          {Array.from({ length: Math.floor(top / step) + 1 }, (_, k) => <text key={k} x={76 + k * step * u} y={146} fontSize={14} {...text}>{k * step}</text>)}
        </svg>
      );
    }
    case "shape":
      return (
        <svg viewBox="0 0 200 200" className={svg} role="img" aria-label="A shape with straight sides">
          <polygon points={ring(m.sides, 84, SHAPE[m.sides] ?? -90).map((p) => p.join(",")).join(" ")} fill={A} stroke="#101d38" strokeWidth={6} strokeLinejoin="round" />
        </svg>
      );
    case "parts": {
      const pts = ring(m.of, 88);
      return (
        <svg viewBox="0 0 200 200" className={svg} role="img" aria-label={`A circle cut into ${m.of} equal parts`}>
          <circle cx={100} cy={100} r={88} fill="#fff" />
          {pts.map(([x, y], i) => { const [x2, y2] = pts[(i + 1) % m.of]; return <path key={i} d={m.of === 1 ? "" : `M100 100L${x} ${y}A88 88 0 ${m.of === 2 ? "0" : "0"} 1 ${x2} ${y2}Z`} fill={i < m.on ? B : "#fff"} stroke="#101d38" strokeWidth={5} strokeLinejoin="round" />; })}
        </svg>
      );
    }
    case "array":
      return (
        <svg viewBox={`0 0 ${m.cols * 42} ${m.rows * 42}`} className={svg} role="img" aria-label={`${m.rows} rows with ${m.cols} dots in each`}>
          {Array.from({ length: m.rows * m.cols }, (_, i) => <circle key={i} cx={21 + (i % m.cols) * 42} cy={21 + Math.floor(i / m.cols) * 42} r={15} fill={Math.floor(i / m.cols) % 2 ? B : A} />)}
        </svg>
      );
    case "rods": {
      const top = Math.max(m.a[1], m.b[1]), u = Math.min(28, 330 / top);
      return (
        <svg viewBox={`0 0 ${90 + top * u} 86`} className={svg} role="img" aria-label={`${m.a[0]}: ${m.a[1]} blocks. ${m.b[0]}: ${m.b[1]} blocks`}>
          {[m.a, m.b].map(([name, n], r) => (
            <g key={r}>
              <text x={76} y={28 + r * 42} fontSize={16} fill={LINE} fontWeight={800} textAnchor="end">{name}</text>
              {Array.from({ length: n }, (_, i) => <rect key={i} x={84 + i * u} y={6 + r * 42} width={u - 2} height={30} rx={3} fill={r ? B : A} />)}
            </g>
          ))}
        </svg>
      );
    }
    case "graph": {
      const x = (v: number) => 110 + v * 20, y = (v: number) => 110 - v * 20;
      // Only the part of the line that fits on the grid.
      const ends = [-5, 5].map((v) => [v, m.m * v + m.b]).map(([vx, vy]) => (Math.abs(vy) <= 5 ? [vx, vy] : [(Math.sign(vy) * 5 - m.b) / m.m, Math.sign(vy) * 5]));
      return (
        <svg viewBox="0 0 220 220" className="mx-auto block h-auto w-full max-w-xs" role="img" aria-label="A straight line on a grid">
          <rect width={220} height={220} rx={8} fill="#fff" />
          {Array.from({ length: 11 }, (_, i) => i - 5).map((v) => <path key={v} d={`M${x(v)} 10V210M10 ${y(v)}H210`} stroke={v ? "#cfd6e4" : "#101d38"} strokeWidth={v ? 1 : 2.5} />)}
          {[-4, -2, 2, 4].map((v) => <g key={v} fontSize={10} fontWeight={700} fill="#101d38"><text x={x(v)} y={122} textAnchor="middle">{v}</text><text x={106} y={y(v) + 4} textAnchor="end">{v}</text></g>)}
          <path d={`M${x(ends[0][0])} ${y(ends[0][1])}L${x(ends[1][0])} ${y(ends[1][1])}`} stroke="#c0392b" strokeWidth={4} strokeLinecap="round" />
        </svg>
      );
    }
    case "triangle":
      return (
        <svg viewBox="0 0 260 180" className={svg} role="img" aria-label={`A right triangle. Short sides ${m.a} and ${m.b}. Longest side ${m.c}`}>
          <path d="M50 20V150H230Z" fill={A} fillOpacity={0.35} stroke={LINE} strokeWidth={4} strokeLinejoin="round" />
          <path d="M50 132h18v18" fill="none" stroke={LINE} strokeWidth={3} />
          <text x={28} y={92} fontSize={22} {...text}>{m.a}</text>
          <text x={138} y={174} fontSize={22} {...text}>{m.b}</text>
          <text x={156} y={74} fontSize={22} {...text}>{m.c}</text>
        </svg>
      );
  }
}
