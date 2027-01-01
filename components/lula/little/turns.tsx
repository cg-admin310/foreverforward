"use client";

// One turn of each game. A wrong tap says so kindly and lets them try again.

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { frogRound, pickRound, pizzaRound, shuffle, wordRound, type Step } from "@/lib/lula/little/games";
import { say } from "@/lib/lula/little/say";
import { sfx } from "@/lib/lula/sound";
import { ClassArt } from "./class-art";
import { Face, Pic } from "./pics";
import { SayButton } from "./say-button";

export interface TurnProps {
  id: string;
  step: Step;
  used: string[];
  last: boolean;
  /** `first`: right on the first try. `what`: so the same one doesn't come back. */
  /** `help`: how many times they asked to hear the words. */
  onNext: (first: boolean, what: string, help?: number) => void;
}

/** The question, with a speaker. Read out loud once when it shows up. */
export function Ask({ text, also = "" }: { text: string; /** Said after it. */ also?: string }) {
  const all = also ? `${text} ${also}` : text;
  useEffect(() => say(all), [all]);
  return (
    <div className="flex items-center justify-center gap-4">
      <h1 className="max-w-2xl text-2xl font-bold leading-snug sm:text-4xl sm:leading-tight">{text}</h1>
      <SayButton text={all} />
    </div>
  );
}
export function After({ good, text, last, onNext }: { good: boolean | null; text: string; last: boolean; onNext: () => void }) {
  return (
    <div className="mt-6 flex min-h-28 flex-col items-center gap-4 text-center" aria-live="polite">
      {good !== null && <p className="max-w-2xl text-xl font-bold sm:text-2xl">{text}</p>}
      {good && (
        <button type="button" className="little-btn" onClick={onNext} autoFocus>
          {last ? "Finish" : "Next"}
        </button>
      )}
    </div>
  );
}
/** Right or wrong: the sound, the words, and whether the first try did it. */
export function useTries() {
  const [missed, setMissed] = useState(false);
  const [good, setGood] = useState<boolean | null>(null);
  const [text, setText] = useState("");
  const answer = (right: boolean, words: string) => {
    if (right) sfx.right();
    else {
      sfx.tick();
      setMissed(true);
    }
    setGood(right);
    setText(words);
    say(words);
  };
  return { first: !missed, good, text, answer };
}

export function Frog({ step, last, onNext }: TurnProps) {
  const [r] = useState(() => frogRound(step));
  const [at, setAt] = useState(r.from);
  const [wet, setWet] = useState<number[]>([]);
  const [hopping, setHopping] = useState(false);
  const waits = useRef<number[]>([]);
  const t = useTries();
  useEffect(() => {
    const list = waits.current;
    return () => list.forEach((w) => window.clearTimeout(w));
  }, []);
  /** The frog makes every hop on the way, so they see the counting happen. */
  function hopTo(n: number) {
    const [a, b] = [r.pads.indexOf(r.from), r.pads.indexOf(n)];
    const path = a < 0 || b < 0 || a === b ? [n] : Array.from({ length: Math.abs(b - a) }, (_, k) => r.pads[a + (k + 1) * Math.sign(b - a)]);
    setHopping(true);
    path.forEach((pad, k) =>
      waits.current.push(
        window.setTimeout(() => {
          setAt(pad);
          if (k < path.length - 1) return sfx.tick();
          setHopping(false);
          t.answer(true, `Splash! ${r.why}`);
        }, 300 * (k + 1))
      )
    );
  }
  function miss(n: number) {
    const [want, got] = [r.to - r.from, n - r.from];
    setWet([...wet, n]);
    t.answer(false, `Not ${n}. ${Math.sign(got) !== Math.sign(want) ? "The frog hops the other way." : Math.abs(got) < Math.abs(want) ? "That's not far enough. Count every hop." : "That's too far. Count every hop."}`);
  }
  return (
    <div>
      <Ask text={r.say} />
      <div className="little-pond mx-auto mt-7 grid max-w-3xl grid-cols-4 justify-items-center gap-3 rounded-[2rem] p-5 pt-12 sm:grid-cols-6 sm:gap-4 sm:p-8 sm:pt-14">
        {r.pads.map((n) => (
          <button
            key={n}
            type="button"
            disabled={!!t.good || hopping || wet.includes(n)}
            aria-label={`Lily pad ${n}${n === at ? ", the frog is here" : ""}`}
            onClick={() => (n === r.to ? hopTo(n) : miss(n))}
            className={cn("little-pad relative h-16 w-16 text-2xl font-bold sm:h-20 sm:w-20 sm:text-3xl", wet.includes(n) && "opacity-40", t.good && n === r.to && "[--pad:#F2B93B]")}
          >
            {n === at && <Pic key={at} id="frog" className="little-hop absolute -top-9 left-1/2 h-12 w-12 -translate-x-1/2 sm:-top-11 sm:h-16 sm:w-16" />}
            <span className="pt-2">{n}</span>
          </button>
        ))}
      </div>
      <After good={t.good} text={t.text} last={last} onNext={() => onNext(t.first, r.say)} />
    </div>
  );
}

export function Words({ step, used, last, onNext }: TurnProps) {
  const [r] = useState(() => wordRound(step, used));
  /** Which cookie is in each gap. */
  const [put, setPut] = useState<number[]>([]);
  const t = useTries();
  const letters = r.word.split("");
  function tap(c: number) {
    const want = r.word[r.gaps[put.length]];
    if (r.cookies[c] !== want) return t.answer(false, "Hmm, not that one. Say the word slowly and listen.");
    const now = [...put, c];
    setPut(now);
    if (now.length === r.gaps.length) t.answer(true, `${letters.join(", ")}. ${r.word}!`);
    else sfx.tick();
  }
  return (
    <div className="text-center">
      <Ask text={r.say} />
      {r.pic && <Pic id={r.pic} className="mx-auto mt-4 h-28 w-28 sm:h-40 sm:w-40" />}
      {r.clue && <p className="mx-auto mt-4 max-w-xl text-xl sm:text-2xl">{r.clue.replace("___", "_____")}</p>}
      <div className="mt-5 flex justify-center gap-1.5 sm:gap-3" role="img" aria-label={`The word so far: ${letters.map((l, i) => (!r.gaps.includes(i) || r.gaps.indexOf(i) < put.length ? l : "blank")).join(" ")}`}>
        {letters.map((l, i) => {
          const k = r.gaps.indexOf(i);
          const shown = k === -1 || k < put.length;
          return (
            <span key={i} className={cn("flex h-14 w-10 items-center justify-center rounded-xl border-b-4 text-4xl font-bold sm:h-20 sm:w-16 sm:text-5xl", shown ? "border-[#8A5A3B] bg-[#FFFDF5]" : k === put.length ? "border-[#D9503F] bg-[#FBE3C8]" : "border-[#D9B382] bg-[#FBF0DA]")}>
              {shown ? l : ""}
            </span>
          );
        })}
      </div>
      <div className="mt-7 flex flex-wrap justify-center gap-3 sm:gap-4">
        {r.cookies.map((c, i) => (
          <button key={i} type="button" disabled={put.includes(i) || !!t.good} onClick={() => tap(i)} className="little-cookie h-16 w-16 text-3xl font-bold sm:h-20 sm:w-20 sm:text-4xl">
            {c}
          </button>
        ))}
      </div>
      <After good={t.good} text={t.good ? r.word : t.text} last={last} onNext={() => onNext(t.first, r.word)} />
    </div>
  );
}

const slice = (i: number, n: number, r: number) => {
  const a = (i / n) * Math.PI * 2 - Math.PI / 2;
  const b = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
  const p = (t: number) => `${(100 + r * Math.cos(t)).toFixed(2)} ${(100 + r * Math.sin(t)).toFixed(2)}`;
  return `M100 100L${p(a)}A${r} ${r} 0 ${n === 1 ? 1 : 0} 1 ${p(b)}Z`;
};
export function Pizza({ step, last, onNext }: TurnProps) {
  const [r] = useState(() => pizzaRound(step));
  const [on, setOn] = useState<number[]>([]);
  const t = useTries();
  const flip = (i: number) => {
    if (t.good) return;
    sfx.tick();
    setOn(on.includes(i) ? on.filter((x) => x !== i) : [...on, i]);
  };
  return (
    <div>
      <Ask text={r.say} />
      <svg viewBox="0 0 200 200" className="paper mx-auto mt-5 h-72 w-72 sm:h-96 sm:w-96" role="group" aria-label={`A pizza with ${r.slices} slices, ${on.length} with mushrooms`}>
        <circle cx="100" cy="100" r="98" fill="#B9773C" />
        <circle cx="100" cy="100" r="96" fill="#D99A55" />
        <circle cx="100" cy="100" r="88" fill="#C8442F" />
        {Array.from({ length: r.slices }, (_, i) => {
          const mid = ((i + 0.5) / r.slices) * Math.PI * 2 - Math.PI / 2;
          const has = on.includes(i);
          return (
            <g key={i} role="button" tabIndex={0} aria-pressed={has} aria-label={`Slice ${i + 1}`} className="cursor-pointer" onClick={() => flip(i)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), flip(i))}>
              <path d={slice(i, r.slices, 84)} fill={has ? "#F5C453" : "#F9E3A0"} stroke="#C8442F" strokeWidth="2.5" strokeLinejoin="round" />
              {/* Melted spots, in the same places every time. */}
              {[[30, -0.5, 5], [58, 0.55, 6], [70, -0.35, 4]].map(([d, off, size]) => (
                <circle key={d} cx={100 + d * Math.cos(mid + (off * Math.PI) / r.slices)} cy={100 + d * Math.sin(mid + (off * Math.PI) / r.slices)} r={size} fill={has ? "#F9D97A" : "#FCEFC4"} />
              ))}
              {has && (r.slices <= 6 ? [[34, 0], [62, -0.42], [62, 0.42]] : [[38, 0], [64, 0.1]]).map(([d, off]) => <Mushroom key={`${d}${off}`} x={100 + d * Math.cos(mid + (off * Math.PI) / r.slices)} y={100 + d * Math.sin(mid + (off * Math.PI) / r.slices)} big={r.slices <= 8} />)}
            </g>
          );
        })}
      </svg>
      {!t.good && (
        <div className="mt-5 text-center">
          <button
            type="button"
            className="little-btn"
            disabled={!on.length}
            onClick={() => (on.length === r.want ? t.answer(true, `Yum! ${r.why}`) : t.answer(false, `${on.length > r.want ? "That's too many." : "It needs more."} ${r.hint ?? (on.length > r.want ? "Take some off." : "Keep going.")}`))}
          >
            Bake it
          </button>
        </div>
      )}
      <After good={t.good} text={t.text} last={last} onNext={() => onNext(t.first, r.say)} />
    </div>
  );
}
const Mushroom = ({ x, y, big }: { x: number; y: number; big?: boolean }) => (
  <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${big ? 1.45 : 1.1})`}>
    <path d="M-3 0h6v8a3 3 0 0 1-6 0z" fill="#FFFDF5" />
    <path d="M-9 1a9 8 0 0 1 18 0z" fill="#8A5A3B" />
    <path d="M-5-3a5 4 0 0 1 5-3" stroke="#B98A63" strokeWidth="1.6" fill="none" strokeLinecap="round" />
  </g>
);

export function Picks({ id, step, used, last, onNext }: TurnProps) {
  const [r] = useState(() => {
    const q = pickRound(id as "bug-garden" | "feelings-tree", step, used);
    return { ...q, shown: shuffle(Math.random, q.options.map((o, i) => ({ ...o, right: i === 0 }))) };
  });
  const [out, setOut] = useState<string[]>([]);
  const t = useTries();
  const plain = !r.options.some((o) => o.pic || o.face || o.show);
  return (
    <div>
      {r.show && (
        <div className="mb-4 flex justify-center">
          <ClassArt art={r.show} className="h-36 max-w-full sm:h-48" />
        </div>
      )}
      {!r.show && (r.pic || r.face) && <div className="mb-4 flex justify-center">{r.pic ? <Pic id={r.pic} className="h-28 w-28 sm:h-36 sm:w-36" /> : <Face mood={r.face!} className="h-28 w-28 sm:h-36 sm:w-36" />}</div>}
      <Ask text={r.say} />
      <ul className={cn("mx-auto mt-7 grid gap-3 sm:gap-5", plain ? "max-w-2xl" : "grid-cols-3")}>
        {r.shown.map((o) => (
          <li key={o.text} className="relative">
            <button
              type="button"
              disabled={!!t.good || out.includes(o.text)}
              onClick={() => {
                if (o.right) return t.answer(true, r.why);
                setOut([...out, o.text]);
                t.answer(false, "Not quite. Look again.");
              }}
              className={cn("little-card flex h-full w-full items-center p-3 text-lg font-bold leading-tight sm:p-5 sm:text-2xl", plain ? "min-h-16 pr-20 text-left sm:pr-24" : "flex-col justify-between gap-3 pb-16 text-center sm:pb-20", out.includes(o.text) && "opacity-40", t.good && o.right && "bg-[#F9E0A0]")}
            >
              {o.show && <ClassArt art={o.show} className="h-24 max-w-full sm:h-32" />}
              {o.pic && <Pic id={o.pic} className="h-20 w-20 sm:h-32 sm:w-32" />}
              {o.face && <Face mood={o.face} className="h-20 w-20 sm:h-32 sm:w-32" />}
              <span>{o.text}</span>
            </button>
            {/* So kids who can't read yet can hear each choice before they pick. */}
            <span className={cn("absolute", plain ? "right-2 top-1/2 -translate-y-1/2" : "bottom-2 left-1/2 -translate-x-1/2")}>
              <SayButton text={o.text} label={`Hear: ${o.text}`} />
            </span>
          </li>
        ))}
      </ul>
      <After good={t.good} text={t.text} last={last} onNext={() => onNext(t.first, r.say)} />
    </div>
  );
}
