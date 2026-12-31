// Quick-answer math for Grid Race. Seeded, so two friends race the same gates.

export interface Question {
  ask: string;
  options: [string, string, string];
  right: 0 | 1 | 2;
  /** How you'd work it out, for going over it after. */
  how: string;
}

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function questions(seed: number, count: number): Question[] {
  const r = rng(seed);
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
  const minus = (n: number) => String(n).replace("-", "−");

  const make: (() => { ask: string; right: string; wrong: string[]; how: string })[] = [
    () => {
      const [n, d, p] = pick([[1, 2, 50], [1, 4, 25], [3, 4, 75], [1, 5, 20], [2, 5, 40], [3, 5, 60], [4, 5, 80], [1, 10, 10], [3, 10, 30], [7, 10, 70]] as const);
      return { ask: `${n}/${d} as a percent`, right: `${p}%`, wrong: [`${n}${d}%`, `${100 - p}%`, `${p + 10}%`, `${Math.max(5, p - 15)}%`], how: `1/${d} is ${100 / d}%, so ${n}/${d} is ${n === 1 ? "that" : `${n} times that`}: ${p}%.` };
    },
    () => {
      const p = pick([10, 20, 25, 50, 75] as const);
      const base = int(1, 6) * 20;
      const a = (p * base) / 100;
      return { ask: `${p}% of ${base}`, right: `${a}`, wrong: [`${base - a}`, `${a * 2}`, `${a + 5}`, `${p}`], how: `${p}% is ${{ 10: "1/10", 20: "1/5", 25: "1/4", 50: "half", 75: "3/4" }[p]}, and ${{ 10: "1/10", 20: "1/5", 25: "1/4", 50: "half", 75: "3/4" }[p]} of ${base} is ${a}.` };
    },
    () => {
      const a = int(-12, 9);
      const b = int(2, 14);
      const plus = r() < 0.5;
      const v = plus ? a + b : a - b;
      return { ask: `${minus(a)} ${plus ? "+" : "−"} ${b}`, right: minus(v), wrong: [minus(-v), minus(plus ? a - b : a + b), minus(v + 2), minus(v - 1)], how: `Start at ${minus(a)} on a number line and go ${plus ? "right" : "left"} ${b}. You land on ${minus(v)}.` };
    },
    () => {
      const x = int(2, 12);
      const m = int(2, 9);
      return { ask: `${m}x = ${m * x}. x is`, right: `${x}`, wrong: [`${x + 1}`, `${m * x - m}`, `${x - 1}`, `${m}`], how: `${m} times something is ${m * x}. Undo it: ${m * x} ÷ ${m} = ${x}.` };
    },
    () => {
      const x = int(-6, 12);
      const b = int(3, 11);
      return { ask: `x + ${b} = ${minus(x + b)}. x is`, right: minus(x), wrong: [minus(x + 2 * b), minus(-x), minus(x + 1), minus(x - 2)], how: `Take ${b} away from both sides: ${minus(x + b)} − ${b} = ${minus(x)}.` };
    },
    () => {
      const [a, b] = pick([[2, 3], [3, 4], [1, 4], [2, 5], [3, 5], [4, 7]] as const);
      const k = int(2, 5);
      return { ask: `${a}:${b} = ${a * k}:?`, right: `${b * k}`, wrong: [`${b + a * k - a}`, `${b * (k + 1)}`, `${a * k + b}`, `${b * k - 1}`], how: `${a} times ${k} is ${a * k}, so do the same to ${b}: ${b} × ${k} = ${b * k}.` };
    },
    () => {
      const [a, b, c] = [int(2, 9), int(2, 6), int(2, 6)];
      return { ask: `${a} + ${b} × ${c}`, right: `${a + b * c}`, wrong: [`${(a + b) * c}`, `${a + b + c}`, `${a * b + c}`, `${a + b * c + 2}`], how: `Multiply first: ${b} × ${c} = ${b * c}. Then add ${a} to get ${a + b * c}.` };
    },
  ];

  return Array.from({ length: count }, () => {
    const q = pick(make)();
    const wrong = [...new Set(q.wrong)].filter((w) => w !== q.right).slice(0, 2);
    // A spare wrong answer has to look like it could be right, so it stays close to the real one.
    const [pct, near] = [q.right.endsWith("%"), Number(q.right.replace("−", "-").replace("%", ""))];
    for (let n = 1; wrong.length < 2; n++) {
      const w = `${minus(near + n * (pct ? 5 : 2))}${pct ? "%" : ""}`;
      if (w !== q.right && !wrong.includes(w)) wrong.push(w);
    }
    const right = int(0, 2) as 0 | 1 | 2;
    const options = [...wrong];
    options.splice(right, 0, q.right);
    return { ask: q.ask, options: options as Question["options"], right, how: q.how };
  });
}

export function shuffle<T>(list: readonly T[], r: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
