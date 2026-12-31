"use client";

// Know Before You Go: six things to try before middle school.

import { useRef, useState } from "react";
import Link from "next/link";
import { Check, ClipboardList, RotateCcw, RotateCw } from "lucide-react";
import { at, CHAT_Q, DAY_A, DAY_B, DIAL, EMAIL_Q, KNOW, knowHref, knowKey, PROJECT, QUESTIONS, SCHEDULE_Q, TIMES, tryLock, type KnowId, type KnowQ, type Turn } from "@/lib/lula/little/deck/know";
import { award, doneOnce, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";
import { Oops } from "./frame";

const know = (id: KnowId, result?:{right:number;of:number;mode:string}) => {
  const task = KNOW.find(k=>k.id===id)!;
  const subject = { locker:"mind", schedule:"math", email:"words", project:"mind", chat:"talk", ask:"talk" } as const;
  award(subject[id], doneOnce(knowKey(id)) ? 15 : 0, { title: task.name, skill: task.done, ...result });
  sfx.win();
};
const mix = (list: string[]) => list.map((t, i) => ({ t, right: i === 0 })).sort((a, b) => ((a.t.length * 7) % 11) - ((b.t.length * 7) % 11));

/** The list, with a check by everything they've tried. */
export function KnowList() {
  const { done } = useLula();
  const n = KNOW.filter((k) => done.includes(knowKey(k.id))).length;
  return (
    <div className="know-list">
      <div className="flex items-center gap-4 border-b-2 border-dashed border-[#101d38]/40 p-5 sm:px-8">
        <ClipboardList className="h-9 w-9 shrink-0" aria-hidden />
        <p className="flex-1 font-[family-name:var(--font-pop)] text-2xl font-bold leading-tight sm:text-3xl">{n === KNOW.length ? "You know all six" : "Try all six"}</p>
        <p className="text-xl font-bold tabular-nums">{n} of {KNOW.length}</p>
      </div>
      <ul className="grid gap-x-6 gap-y-1 p-3 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
        {KNOW.map((k) => {
          const on = done.includes(knowKey(k.id));
          return <li key={k.id}><Link href={knowHref(k.id)} className="flex min-h-14 items-center gap-3 rounded-xl px-2 text-lg font-bold hover:bg-black/5 sm:text-xl"><span className={cn("know-check", on && "is-on")}>{on && <Check className="h-6 w-6" strokeWidth={4} aria-label="Done" />}</span>{k.name}</Link></li>;
        })}
      </ul>
    </div>
  );
}

export function KnowAll() {
  const { done } = useLula();
  const body: Record<KnowId, React.ReactNode> = {
    locker: <Locker />,
    schedule: <Schedule />,
    email: <Email />,
    project: <Project />,
    chat: <Quiz id="chat" list={CHAT_Q} />,
    ask: <Bring />,
  };
  return KNOW.map((k, i) => (
    <section key={k.id} id={k.id} aria-labelledby={`${k.id}-t`} className={cn("scroll-mt-16 py-14 sm:py-20", i % 2 === 1 && "bg-[#22316a]")} style={{ ["--c" as string]: k.color }}>
      <div className="mx-auto grid max-w-7xl items-start gap-8 px-4 sm:px-6 lg:grid-cols-[1fr_1.7fr] lg:gap-14">
        <div className="lg:sticky lg:top-24">
          <h2 id={`${k.id}-t`} className="text-4xl sm:text-5xl">{k.name}</h2>
          <p className="mt-3 text-xl leading-snug text-[#dbe3ff]">{k.line}</p>
          {done.includes(knowKey(k.id)) && <p className="mt-4 flex items-center gap-2 text-lg font-bold text-[var(--c)]"><Check className="h-6 w-6" strokeWidth={4} aria-hidden /> {k.done}</p>}
        </div>
        <div>{body[k.id]}</div>
      </div>
    </section>
  ));
}

function Quiz({ id, list, onRight }: { id: KnowId; list: KnowQ[]; onRight?: (n: number) => void }) {
  const [i, setI] = useState(0);
  const [firsts,setFirsts] = useState(0);
  const [out, setOut] = useState<string[]>([]);
  const [got, setGot] = useState(false);
  const [over, setOver] = useState(false);
  const q = list[i];
  const again = () => (setI(0), setOut([]), setGot(false), setOver(false), onRight?.(0));
  if (over) return <div className="deck-won lula-pop" role="status"><p className="font-[family-name:var(--font-pop)] text-3xl font-bold">You&apos;ve got it</p><button type="button" className="deck-btn deck-btn-navy mt-4" onClick={again}>Do it again</button></div>;
  return (
    <div className="case-page p-5 sm:p-8" aria-live="polite">
      <p className="text-lg font-semibold">{i + 1} of {list.length}</p>
      <h3 className="mt-1 text-2xl leading-snug sm:text-3xl">{q.q}</h3>
      <ul className="mt-4 grid gap-2.5">
        {mix(q.options).map((o) => <li key={o.t}><button type="button" disabled={got || out.includes(o.t)} onClick={() => (o.right ? (sfx.right(), setFirsts(n=>n+Number(!out.length)), setGot(true), onRight?.(i + 1)) : (sfx.wrong(), setOut([...out, o.t])))} className={cn("case-pick", got && o.right && "is-right")}>{o.t}</button></li>)}
      </ul>
      {got ? <><p className="lula-pop mt-4 text-xl">{q.right}</p><button type="button" className="deck-btn deck-btn-navy mt-5" onClick={() => { if (i + 1 < list.length) { setI(i + 1); setOut([]); setGot(false); } else { know(id,{right:firsts, of:list.length,mode:"First tries"}); setFirsts(0); setOver(true); } }}>{i + 1 < list.length ? "Next" : "Done"}</button></> : out.length > 0 && <p className="mt-4 text-lg font-semibold">{q.nudge}</p>}
    </div>
  );
}

function Schedule() {
  return (
    <>
      <div className="mb-5 overflow-x-auto rounded-3xl bg-[#fffdf5] p-3 text-[#101d38] sm:p-5" tabIndex={0} role="region" aria-label="A 6th grade schedule">
        <table className="know-table"><thead><tr><th>Time</th><th>A day</th><th>B day</th></tr></thead><tbody>{TIMES.map((t, i) => <tr key={t}><th scope="row">{t}</th><td>{DAY_A[i]}</td><td className={DAY_A[i] === DAY_B[i] ? undefined : "is-new"}>{DAY_B[i]}</td></tr>)}</tbody></table>
      </div>
      <Quiz id="schedule" list={SCHEDULE_Q} />
    </>
  );
}
function Email() {
  const [n, setN] = useState(0);
  return (
    <>
      <div className="mb-5 rounded-3xl bg-[#fffdf5] p-5 text-lg text-[#101d38] sm:p-7" aria-label="Your email">
        <p className="border-b-2 border-[#e6d8b4] pb-2"><strong>To:</strong> Ms. Rivera</p>
        <p className="border-b-2 border-[#e6d8b4] py-2"><strong>Subject:</strong> {n > 0 && <span className="lula-pop inline-block">{EMAIL_Q[0].options[0]}</span>}</p>
        <div className="grid min-h-36 content-start gap-3 pt-3">{EMAIL_Q.slice(1, Math.max(1, n)).map((q) => <p key={q.put} className="lula-pop">{q.options[0]}</p>)}{n === EMAIL_Q.length && <p className="lula-pop">Thank you,<br />Jordan</p>}</div>
      </div>
      <Quiz id="email" list={EMAIL_Q} onRight={setN} />
    </>
  );
}
function Project() {
  const [got, setGot] = useState<number[]>([]);
  const [no, setNo] = useState("");
  // A fixed jumble, so it looks the same on the server and the phone.
  const jumble = [3, 0, 5, 2, 4, 1];
  const over = got.length === PROJECT.length;
  return (
    <div className="case-page p-5 sm:p-8" aria-live="polite">
      <h3 className="text-2xl sm:text-3xl">{over ? "That's a plan" : "Tap them in the order you'd do them"}</h3>
      <ol className="mt-4 grid gap-2">{got.map((k) => <li key={k} className="lula-pop flex items-center gap-3 rounded-2xl bg-[#a8ecd9] px-4 py-3 text-lg font-semibold"><span className="w-6 text-xl font-bold tabular-nums">{k + 1}</span>{PROJECT[k]}</li>)}</ol>
      <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">{jumble.filter((k) => !got.includes(k)).map((k) => <li key={k}><button type="button" className="case-pick h-full" onClick={() => { if (k !== got.length) return sfx.wrong(), setNo(PROJECT[k]); sfx.right(); setNo(""); setGot([...got, k]); if (k === PROJECT.length - 1) know("project"); }}>{PROJECT[k]}</button></li>)}</ul>
      {no && <div className="mt-4"><Oops>&quot;{no}&quot; comes later. What has to happen before that?</Oops></div>}
      {over && <><p className="mt-4 text-xl">Finishing a day early leaves room for the printer to run out of ink. It will.</p><button type="button" className="deck-btn deck-btn-navy mt-5" onClick={() => setGot([])}>Do it again</button></>}
    </div>
  );
}
function Bring() {
  const { done } = useLula();
  const [picks, setPicks] = useState<string[]>([]);
  const flip = (q: string) => {
    sfx.tick();
    const now = picks.includes(q) ? picks.filter((x) => x !== q) : [...picks, q];
    setPicks(now);
    if (now.length === 3 && !done.includes(knowKey("ask"))) know("ask");
  };
  return (
    <div className="case-page p-5 sm:p-8">
      <ul className="grid gap-2.5 sm:grid-cols-2">{QUESTIONS.map((q) => <li key={q}><button type="button" aria-pressed={picks.includes(q)} onClick={() => flip(q)} className={cn("case-pick h-full", picks.includes(q) && "is-right")}>{q}</button></li>)}</ul>
      <p className="mt-5 text-xl" role="status">{picks.length < 3 ? `${picks.length} picked. Choose at least three.` : "Copy these onto paper or take a picture of the screen. Ask them on your visit, and write down what you hear."}</p>
    </div>
  );
}

const COMBOS = [[24, 8, 31], [12, 36, 5], [30, 15, 22]];
function Locker() {
  const [n, setN] = useState(0);
  const combo = COMBOS[n % COMBOS.length];
  /** How far it's turned altogether. Right is up. */
  const [turned, setTurned] = useState(0);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [said, setSaid] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const live = useRef({ turned: 0, turns: [] as Turn[], sent: 0 });
  const dial = useRef<SVGSVGElement>(null);
  const grab = useRef<number | null>(null);
  const turn = (by: number) => {
    if (open || !by) return;
    const l = live.current;
    l.turned += by;
    const whole = Math.round(l.turned);
    const steps = whole - l.sent;
    if (steps) {
      const dir = steps > 0 ? 1 : -1;
      const size = Math.abs(steps);
      const last = l.turns.at(-1);
      const list = l.turns.slice(0, -1);
      if (last && last.dir === dir) l.turns = [...list, { dir, steps: last.steps + size, end: at(whole) }];
      // A shaky finger isn't a new move.
      else if (last && last.steps > 1 && size === 1 && grab.current !== null) l.turns = [...l.turns, { dir, steps: 1, end: at(whole) }];
      else l.turns = [...l.turns, { dir, steps: size, end: at(whole) }];
      const t = l.turns;
      if (t.length > 2 && t[t.length - 2].steps === 1 && t[t.length - 3].dir === dir) l.turns = [...t.slice(0, -3), { dir, steps: t[t.length - 3].steps + t[t.length - 1].steps - 1, end: at(whole) }];
      l.sent = whole;
      setTurns(l.turns);
      setSaid(null);
    }
    setTurned(l.turned);
  };
  const clear = () => {
    live.current = { turned: 0, turns: [], sent: 0 };
    setTurned(0);
    setTurns([]);
    setSaid(null);
    setOpen(false);
  };
  const angle = (e: React.PointerEvent) => {
    const r = dial.current!.getBoundingClientRect();
    return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * DIAL) / (2 * Math.PI);
  };
  const pull = () => {
    // One stray notch at the end doesn't count as a turn.
    const wrong = tryLock(turns.filter((t, i) => t.steps > 1 || i === turns.length - 1), combo);
    setSaid(wrong);
    if (wrong) return sfx.wrong();
    setOpen(true);
    know("locker");
  };
  const now = at(turned);
  return (
    <div className="case-page grid items-center gap-6 p-5 sm:grid-cols-[17rem_1fr] sm:gap-9 sm:p-8">
      <div className="mx-auto w-full max-w-72">
        <svg viewBox="0 -44 240 340" className="w-full overflow-visible" aria-hidden>
          <path d="M66 92V52a54 54 0 0 1 108 0v40" fill="none" stroke="#8c97bd" strokeWidth="19" style={{ transform: open ? "translateY(-22px) rotate(-12deg)" : undefined, transformOrigin: "66px 92px", transition: "transform .35s" }} />
          <circle cx="120" cy="182" r="110" fill="#c9d2ee" stroke="#101d38" strokeWidth="5" /><path d="M120 92 109 72h22z" fill="#d9322c" stroke="#101d38" strokeWidth="3" />
        </svg>
        <svg ref={dial} viewBox="-100 -100 200 200" className="know-dial" role="img" aria-label={`The dial is at ${now}`} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); grab.current = angle(e); }} onPointerMove={(e) => { if (grab.current === null) return; const a = angle(e); let d = a - grab.current; if (d > DIAL / 2) d -= DIAL; if (d < -DIAL / 2) d += DIAL; grab.current = a; turn(d); }} onPointerUp={() => (grab.current = null)} onPointerCancel={() => (grab.current = null)}>
          <g transform={`rotate(${(turned * 360) / DIAL})`}>
            <circle r="98" fill="#101d38" />
            {Array.from({ length: DIAL }, (_, i) => <g key={i} transform={`rotate(${(i * 360) / DIAL})`}><path d={i % 5 ? "M0-96v9" : "M0-96v15"} stroke="#fff" strokeWidth={i % 5 ? 2 : 4} />{i % 5 === 0 && <text y="-62" textAnchor="middle" fontSize="19" fontWeight="700" fill="#fff">{i}</text>}</g>)}
            <circle r="40" fill="#c9d2ee" /><path d="M0-34V34M-34 0h68" stroke="#8c97bd" strokeWidth="7" strokeLinecap="round" />
          </g>
        </svg>
      </div>
      <div>
        {open ? (
          <div role="status"><p className="font-[family-name:var(--font-pop)] text-4xl font-bold">Click. It&apos;s open!</p><p className="mt-2 text-xl">Most people need a few days to get fast at it. You&apos;ve had practice.</p><button type="button" className="deck-btn deck-btn-navy mt-5" onClick={() => (setN(n + 1), clear())}>Try a new lock</button></div>
        ) : (
          <>
            <ol className="grid gap-1.5 text-lg leading-snug">
              <li><strong>1. Right.</strong> Go around two full times. Then stop on <strong className="text-2xl">{combo[0]}</strong>.</li>
              <li><strong>2. Left.</strong> Go past {combo[0]} once. Then stop on <strong className="text-2xl">{combo[1]}</strong>.</li>
              <li><strong>3. Right.</strong> Go straight to <strong className="text-2xl">{combo[2]}</strong>. Then pull.</li>
            </ol>
            <p className="mt-4 text-xl font-bold tabular-nums" aria-live="polite">You&apos;re at {now}. {turns.length > 0 && `Turned ${turns.at(-1)!.dir > 0 ? "right" : "left"} ${turns.at(-1)!.steps >= DIAL ? `${Math.floor(turns.at(-1)!.steps / DIAL)} full ${turns.at(-1)!.steps >= DIAL * 2 ? "times" : "time"}` : `${turns.at(-1)!.steps} ${turns.at(-1)!.steps === 1 ? "number" : "numbers"}`}.`}</p>
            <p className="mt-1 text-lg">Drag the dial, or use these.</p>
            <div className="mt-3 grid gap-2">
              {([[-1, "Left", RotateCcw], [1, "Right", RotateCw]] as const).map(([d, name, Icon]) => (
                <div key={name} className="flex items-center gap-2" role="group" aria-label={`Turn ${name.toLowerCase()}`}>
                  <span className="flex w-24 items-center gap-2 text-lg font-bold"><Icon className="h-6 w-6" aria-hidden /> {name}</span>
                  {[1, 5, DIAL].map((k) => <button key={k} type="button" className="know-turn" aria-label={`${name} ${k === DIAL ? "one full turn" : k}`} onClick={() => (sfx.tick(), turn(d * k))}>{k === DIAL ? "Full" : k}</button>)}
                </div>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-3"><button type="button" className="deck-btn deck-btn-navy" onClick={pull}>Pull</button><button type="button" className="deck-btn deck-btn-line !text-[#101d38]" onClick={clear}>Clear it</button></div>
            {said && <div className="mt-4"><Oops>{said}</Oops></div>}
          </>
        )}
      </div>
    </div>
  );
}
