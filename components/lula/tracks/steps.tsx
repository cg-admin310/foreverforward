"use client";

// One step of a day: learn it, pick it, type it, spell it, read it out loud,
// or race the clock. In practice a miss shows the answer and how to get there,
// and it comes back at the end. In a check, nothing is given away until it's over.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Delete, Eye, Mic, Square, Volume2 } from "lucide-react";
import { bare, isName, namesIn, wordsOn } from "@/lib/lula/little/heard";
import { useLetters, useListen, type Way } from "@/lib/lula/little/listen";
import { say } from "@/lib/lula/little/say";
import type { WordNote } from "@/lib/lula/little/word-list";
import { saveBest, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { aloud, rng } from "@/lib/lula/tracks/math-kit";
import { fact, same, type Step } from "@/lib/lula/tracks/plan";
import type { TrackId } from "@/lib/lula/tracks/track";
import { cn } from "@/lib/utils";
import { MathModel } from "./models";

/** `first`: right the first time, without help. */
export interface Answer { first: boolean; help: boolean }
export interface StepProps<K extends Step["k"]> {
  s: Extract<Step, { k: K }>;
  little: boolean;
  /** No feedback until the end. */
  test: boolean;
  /** How they can use the mic, or null. */
  way: Way | null;
  onNext: (a?: Answer) => void;
}
export const btn = (little: boolean, plain = false) => (little ? cn("little-btn", plain && "little-btn-plain") : cn("lula-btn !min-h-14 text-lg", plain && "lula-btn-quiet"));
const head = "text-balance text-3xl font-bold leading-tight sm:text-4xl";

function Speak({ text, big, label = "Hear it again" }: { text: string; big?: boolean; label?: string }) {
  return (
    <button type="button" aria-label={label} onClick={() => say(text, true)} className={cn("little-round", big && "!h-24 !w-24")}>
      <Volume2 className={big ? "h-12 w-12" : "h-7 w-7"} aria-hidden />
    </button>
  );
}
function Ask({ text, voice, little }: { text: string; voice: string; little: boolean }) {
  useEffect(() => { if (little) say(voice); }, [voice, little]);
  return (
    <div className="flex items-center justify-center gap-4 text-center">
      <h1 className={head}>{text}</h1>
      <Speak text={voice} />
    </div>
  );
}
function Next({ good, why, answer, little, onNext }: { good: boolean; why: string[]; answer?: string; little: boolean; onNext: () => void }) {
  const text = [good ? "Yes!" : answer ? `It's ${answer}.` : "Not yet.", ...(good ? [] : why)].join(" ");
  useEffect(() => { if (little) say(text); }, [little, text]);
  return (
    <div className="mt-6 rounded-2xl bg-[var(--well)] p-5" aria-live="polite">
      <p className="text-2xl font-extrabold">{good ? "Yes!" : answer ? `It's ${answer}.` : "Not yet."}</p>
      {!good && <ul className="mt-2 space-y-1 text-lg leading-snug sm:text-xl">{why.map((w) => <li key={w}>{w}</li>)}</ul>}
      {!good && <p className="mt-2 font-semibold text-[var(--soft)]">You&apos;ll get another try at the end.</p>}
      <button type="button" autoFocus className={cn(btn(little), "mt-4")} onClick={onNext}>Next</button>
    </div>
  );
}

/* Learn it */

export function Teach({ s, little, onNext }: StepProps<"teach">) {
  const [shown, setShown] = useState(0);
  const voice = `${s.title}. ${s.text}`;
  const steps = s.worked?.why ?? [];
  return (
    <div>
      <Ask text={s.title} voice={voice} little={little} />
      <p className="mx-auto mt-4 max-w-2xl text-center text-xl leading-relaxed sm:text-2xl sm:leading-relaxed">{s.text}</p>
      {s.words && (
        <ul className="mt-7 flex flex-wrap justify-center gap-3">
          {s.words.map((w) => (
            <li key={w}>
              <button type="button" className="trk-pick !text-3xl" onClick={() => say(w, true)}>{w}</button>
            </li>
          ))}
        </ul>
      )}
      {s.list && (
        <dl className="mx-auto mt-7 max-w-2xl space-y-3">
          {s.list.map(([w, m]) => (
            <div key={w} className="rounded-2xl bg-[var(--well)] p-4">
              <dt className="flex items-center gap-3 text-2xl font-extrabold">
                <span className="flex-1">{w}</span>
                <Speak text={`${w.replaceAll("·", "")}. ${m}`} label={`Hear ${w.replaceAll("·", "")}`} />
              </dt>
              <dd className="mt-1 text-lg">{m}</dd>
            </div>
          ))}
        </dl>
      )}
      {s.worked && (
        <div className="mx-auto mt-7 max-w-2xl rounded-2xl bg-[var(--well)] p-5">
          <p className="text-xl font-bold sm:text-2xl">{s.worked.ask.replace("_", "?")}</p>
          {s.worked.model && <div className="mt-4"><MathModel m={s.worked.model} /></div>}
          <ol className="mt-4 space-y-2 text-xl" aria-live="polite">
            {steps.slice(0, shown).map((w) => <li key={w} className="font-semibold">{w}</li>)}
          </ol>
          {shown < steps.length && (
            <button type="button" className={cn(btn(little, true), "mt-4")} onClick={() => { setShown(shown + 1); if (little) say(steps[shown]); }}>
              {shown ? "Then what?" : "Show me the first step"}
            </button>
          )}
        </div>
      )}
      <p className="mt-8 text-center">
        <button type="button" className={btn(little)} disabled={!!s.worked && shown < steps.length} onClick={() => onNext()}>{s.worked ? "My turn" : "Got it"}</button>
      </p>
    </div>
  );
}

/* Pick it */

export function Pick({ s, little, test, onNext }: StepProps<"pick">) {
  const [mine, setMine] = useState<string | null>(null);
  const [helped, setHelped] = useState(false);
  const voice = s.hear ? `${s.ask} ${s.hear}. ${s.hear}.` : (s.say ?? s.ask);
  const short = s.choices.every((c) => c.length <= 9);
  const shown = helped && s.hear && !s.line;
  return (
    <div>
      {s.passage && (
        <details open className="trk-card mb-6 p-5">
          <summary className="cursor-pointer text-lg font-bold">{s.passage[0]}</summary>
          <div className="mt-3 max-h-[40svh] overflow-y-auto pr-2 text-xl leading-relaxed" tabIndex={0} role="region" aria-label={s.passage[0]}>
            {s.passage[1].split("\n\n").map((p) => <p key={p} className="mb-4 max-w-prose">{p}</p>)}
          </div>
        </details>
      )}
      <Ask text={s.ask} voice={voice} little={little || !!s.hear} />
      {s.hear && !s.line && <p className="mt-5 flex justify-center"><Speak text={s.hear} big label="Hear the word" /></p>}
      {s.say && s.hear && <p className="mt-3 text-center text-xl">{s.say}</p>}
      {s.line && <p className="mt-6 text-center text-3xl font-bold leading-snug sm:text-4xl">{s.line.split("_").map((part, i) => <span key={i}>{i > 0 && <span className="mx-1 inline-block min-w-14 border-b-4 border-current align-baseline"><span className="sr-only">blank</span>&nbsp;</span>}{part}</span>)}</p>}
      {s.model && <div className="mt-6"><MathModel m={s.model} /></div>}
      {shown && <p className="mt-4 text-center text-4xl font-extrabold">{s.hear}</p>}
      <div className={cn("mx-auto mt-7 grid max-w-3xl gap-3", short ? "grid-cols-2" : "", short && s.choices.length === 3 && "sm:grid-cols-3")}>
        {s.choices.map((c) => (
          <button
            key={c}
            type="button"
            className="trk-pick"
            data-short={short}
            disabled={mine !== null}
            data-s={mine === null ? undefined : test ? (c === mine ? "mine" : "off") : c === s.answer ? "right" : c === mine ? "wrong" : "off"}
            onClick={() => {
              const right = c === s.answer;
              setMine(c);
              if (test) sfx.tick();
              else if (right) sfx.right();
              else sfx.tick();
            }}
          >
            {c}
          </button>
        ))}
      </div>
      {s.hear && !s.line && mine === null && !shown && (
        <p className="mt-5 text-center">
          <button type="button" className="min-h-12 px-3 font-bold underline underline-offset-4" onClick={() => setHelped(true)}>I can&apos;t hear it</button>
        </p>
      )}
      {mine !== null && (test
        ? <p className="mt-6 text-center"><button type="button" autoFocus className={btn(little)} onClick={() => onNext({ first: mine === s.answer, help: helped })}>Next</button></p>
        : <Next good={mine === s.answer} why={s.why} answer={short ? s.answer : undefined} little={little} onNext={() => onNext({ first: mine === s.answer && !helped, help: helped })} />)}
    </div>
  );
}

/* Type it */

export function Num({ s, little, test, onNext }: StepProps<"type">) {
  const { p } = s;
  const [text, setText] = useState("");
  const [sent, setSent] = useState<boolean | null>(null);
  const below = !little;
  const put = (k: string) => setText((t) => (sent !== null ? t : k === "−" ? (t.startsWith("−") ? t.slice(1) : `−${t}`) : t.length < 8 ? t + k : t));
  const check = () => {
    if (!/\d/.test(text) || sent !== null) return;
    const right = same(text, p.answer);
    if (test) return onNext({ first: right, help: false });
    if (right) sfx.right();
    else sfx.tick();
    setSent(right);
  };
  const keys = useRef({ put, check });
  useEffect(() => void (keys.current = { put, check }));
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^\d$/.test(e.key)) keys.current.put(e.key);
      else if (e.key === "-" && below) keys.current.put("−");
      else if (e.key === "Backspace") setText((t) => t.slice(0, -1));
      else if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) keys.current.check();
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [below]);
  return (
    <div>
      <Ask text={p.ask.replace("_", "?")} voice={aloud(p)} little={little} />
      {p.model && <div className="mt-6"><MathModel m={p.model} /></div>}
      <p className="mt-6 text-center">
        <output aria-label="Your answer" className="inline-flex h-16 min-w-32 items-center justify-center rounded-2xl bg-[var(--well)] px-6 text-4xl font-extrabold">{text || <span className="opacity-40">?</span>}</output>
      </p>
      {sent === null ? (
        <>
          <div className="trk-pad mt-5">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", ...(below ? ["−"] : [""]), "0"].map((k) => (k ? <button key={k} type="button" className="trk-key" aria-label={k === "−" ? "Negative" : k} onClick={() => put(k)}>{k}</button> : <span key="gap" />))}
            <button type="button" className="trk-key" aria-label="Erase" onClick={() => setText(text.slice(0, -1))}><Delete className="h-7 w-7" aria-hidden /></button>
          </div>
          <p className="mt-5 text-center"><button type="button" className={btn(little)} disabled={!/\d/.test(text)} onClick={check}>{test ? "Next" : "Check it"}</button></p>
        </>
      ) : <Next good={sent} why={p.why} answer={p.answer} little={little} onNext={() => onNext({ first: sent, help: false })} />}
    </div>
  );
}

/* Spell it */

const ABC = [..."abcdefghijklmnopqrstuvwxyz"];
export function Spell({ s, little, test, way, onNext }: StepProps<"spell">) {
  const [covered, setCovered] = useState(!s.look || test);
  const [text, setText] = useState("");
  /** The mic filled it in, so a wrong one might be our ears, not their spelling. */
  const [byVoice, setByVoice] = useState(false);
  const [asked, setAsked] = useState(false);
  const [recheck, setRecheck] = useState(false);
  const [helped, setHelped] = useState(false);
  const [sent, setSent] = useState<boolean | null>(null);
  const [all, setAll] = useState(false);
  const heard = useCallback((letters: string) => { setText(letters); setByVoice(true); }, []);
  const ears = useLetters(s.word, way, heard);
  const blank = s.hint?.replace(new RegExp(`\\b${s.word}\\b`, "i"), "_____");
  const sentence = s.hint && blank !== s.hint ? s.hint : null;
  const voice = [`${s.word}.`, sentence ?? s.hint ?? "", sentence ? `${s.word}.` : ""].filter(Boolean).join(" ");
  const title = covered ? "Spell the word you hear" : "Look at it. Say the letters.";
  useEffect(() => { if (covered) say(voice); else if (little) say(`Look at this word. ${s.word}. ${[...s.word].join(", ")}.`); }, [covered, voice, little, s.word]);
  const put = (c: string) => { if (sent === null) { setText((t) => (t.length < 24 ? t + c : t)); setByVoice(false); setRecheck(false); } };
  const check = () => {
    if (!text || sent !== null) return;
    ears.stop();
    const right = same(text, s.word);
    if (!right && byVoice && !asked) {
      // A free look: fix what we heard, and it still counts as the first try.
      setAsked(true);
      setRecheck(true);
      if (little) say("Did I hear that right? Fix any letter I got wrong.");
      return;
    }
    if (test) return onNext({ first: right && !helped, help: helped });
    if (right) sfx.right();
    else sfx.tick();
    setSent(right);
  };
  if (!covered)
    return (
      <div className="text-center">
        <h1 className={head}>{title}</h1>
        <p className="mt-6 text-6xl font-extrabold tracking-wide sm:text-7xl">{s.word}</p>
        {s.hint && <p className="mt-4 text-xl">{s.hint}</p>}
        <p className="mt-5 flex justify-center"><Speak text={voice} label="Hear the word" /></p>
        <button type="button" className={cn(btn(little), "mt-7")} onClick={() => setCovered(true)}>Cover it and spell it</button>
      </div>
    );
  return (
    <div>
      <h1 className={cn(head, "text-center")}>{title}</h1>
      <div className="mt-5 flex items-center justify-center gap-5">
        <Speak text={voice} big label="Hear the word" />
        {blank && <p className="max-w-sm text-xl leading-snug">{blank}</p>}
      </div>
      {helped && sent === null && <p className="mt-4 text-center text-4xl font-extrabold">{s.word}</p>}
      {little || ears.state === "on" ? (
        <div className="trk-slots mt-6" role="status" aria-label={text ? `You have ${[...text].join(" ")}` : "Nothing yet"}>
          {Array.from({ length: Math.max(text.length + (sent === null ? 1 : 0), 3) }, (_, i) => <span key={i} data-on={i === text.length}>{text[i] ?? ""}</span>)}
        </div>
      ) : (
        <form className="mx-auto mt-6 max-w-md" onSubmit={(e) => { e.preventDefault(); check(); }}>
          <input aria-label="Your spelling" value={text} disabled={sent !== null} autoFocus autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} maxLength={24} onChange={(e) => { setText(e.target.value.replace(/[^a-zA-Z'’-]/g, "")); setByVoice(false); setRecheck(false); }} className="h-16 w-full rounded-2xl border-[3px] border-[var(--dash)] bg-[var(--well)] px-5 text-center text-3xl font-bold outline-none focus:border-[var(--now)]" />
        </form>
      )}
      {recheck && <p className="mt-4 text-center text-xl font-bold" role="status">Did I hear that right? Fix any letter I got wrong, then check it.</p>}
      {sent === null ? (
        <>
          {little && (s.tiles && !all ? (
            <div className="mx-auto mt-6 flex max-w-xl flex-wrap justify-center gap-2">
              {s.tiles.map((c, i) => {
                const used = [...text].filter((x) => x === c).length, before = s.tiles!.slice(0, i).filter((x) => x === c).length;
                return <button key={i} type="button" className="trk-key" disabled={before < used} onClick={() => put(c)}>{c}</button>;
              })}
            </div>
          ) : (
            <div className="trk-abc mx-auto mt-6 max-w-xl">{ABC.map((c) => <button key={c} type="button" className="trk-key" onClick={() => put(c)}>{c}</button>)}</div>
          ))}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {way && (ears.state === "on"
              ? <button type="button" className={cn(btn(little), "ears-on gap-2")} onClick={ears.stop}><Square className="h-5 w-5 fill-current" aria-hidden /> I&apos;m done</button>
              : <button type="button" className={cn(btn(little, true), "gap-2")} disabled={ears.state === "getting"} onClick={() => { setText(""); setRecheck(false); void ears.start(); }}><Mic className="h-6 w-6" aria-hidden /> {ears.state === "getting" ? "Getting ready…" : "Spell it out loud"}</button>)}
            <button type="button" className={btn(little, true)} disabled={!text} onClick={() => { setText(text.slice(0, -1)); setByVoice(false); }}><Delete className="mr-2 h-6 w-6" aria-hidden /> Erase</button>
            <button type="button" className={btn(little)} disabled={!text || ears.state === "on"} onClick={check}>{test ? "Next" : "Check it"}</button>
          </div>
          <p className="mt-3 min-h-7 text-center text-lg font-semibold" role="status">{ears.trouble ?? (ears.state === "on" ? "Say one letter at a time." : "")}</p>
          <p className="flex justify-center gap-4">
            {!helped && <button type="button" className="inline-flex min-h-12 items-center gap-2 px-3 font-bold underline underline-offset-4" onClick={() => setHelped(true)}><Eye className="h-5 w-5" aria-hidden /> Show me the word</button>}
            {little && s.tiles && !all && <button type="button" className="min-h-12 px-3 font-bold underline underline-offset-4" onClick={() => setAll(true)}>All the letters</button>}
          </p>
        </>
      ) : <Next good={sent} why={[`${[...s.word].join(", ")}`, ...(s.hint && !sentence ? [`It means ${s.hint}.`] : [])]} answer={s.word} little={little} onNext={() => onNext({ first: sent && !helped, help: helped })} />}
    </div>
  );
}

/* Read it out loud */

export function Aloud({ s, little, way, onNext, onWords, onHeard }: StepProps<"aloud"> & { onWords: (list: [string, WordNote][]) => void; onHeard: (heard: number, of: number) => void }) {
  const words = useMemo(() => wordsOn(s.text), [s.text]);
  const names = useMemo(() => namesIn([s.text]), [s.text]);
  const list = s.title === "Read these words";
  const told = useCallback((got: boolean[], upTo: number) => {
    const real = words.filter((w) => w.sound).length, n = words.filter((w, i) => w.sound && got[i]).length;
    if (!n) return;
    onHeard(n, real);
    onWords(words.flatMap((w, i): [string, WordNote][] => (!w.sound || isName(w.text, names) ? [] : got[i] ? [[bare(w.text), "right"]] : i < upTo ? [[bare(w.text), "miss"]] : [])));
  }, [words, names, onHeard, onWords]);
  const ears = useListen(words, names, way, told);
  const missing = ears.got.filter((x, i) => !x && i < ears.upTo).length;
  const voice = s.again ? "Read it again. It gets smoother every time." : list ? "Read these words out loud." : `Read ${little ? "the story" : "this"} out loud.`;
  useEffect(() => { if (little) say(voice); }, [voice, little]);
  // Where each paragraph starts, so a long passage doesn't run together.
  const breaks = new Set<number>();
  for (let i = s.text.indexOf("\n\n"); i >= 0; i = s.text.indexOf("\n\n", i + 2)) breaks.add(i + 2);
  return (
    <div>
      <div className="text-center">
        <h1 className={head}>{s.title}</h1>
        <p className="mt-2 text-xl">{voice}{little && " Tap a word to hear it."}</p>
      </div>
      <p className={cn("trk-card mt-6 p-5 sm:p-8", list ? "text-center text-4xl leading-[1.9] sm:text-5xl sm:leading-[1.8]" : little ? "text-[1.7rem] leading-relaxed sm:text-4xl sm:leading-relaxed" : "mx-auto max-w-3xl text-xl leading-relaxed")}>
        {words.map((w, i) => {
          const mark = ears.state === "off" || ears.state === "getting" ? null : ears.got[i] ? "is-heard" : ears.state === "done" && i < ears.upTo ? "is-missed" : null;
          return (
            <span key={w.at}>
              {breaks.has(w.at) && <span className="block h-5" />}
              <button type="button" className={cn("story-word", mark)} aria-label={mark === "is-missed" ? `${w.text} (try this one)` : undefined} onClick={() => { if (mark !== "is-heard") onWords([[bare(w.text), "help"]]); ears.stop(); say(bare(w.text), true); }}>{w.text}</button>{list ? <span className="inline-block w-5" /> : " "}
            </span>
          );
        })}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {way && (ears.state === "on"
          ? <button type="button" className={cn(btn(little), "ears-on gap-2")} onClick={ears.finish}><Square className="h-5 w-5 fill-current" aria-hidden /> I&apos;m done</button>
          : <button type="button" className={cn(btn(little, ears.state === "done"), "gap-2")} disabled={ears.state === "getting"} onClick={() => void ears.start()}><Mic className="h-6 w-6" aria-hidden /> {ears.state === "getting" ? "Getting ready…" : ears.state === "done" ? (missing ? "Try again" : "Keep reading") : little ? "Read it to Sprig" : "Read it out loud"}</button>)}
        <button type="button" className={btn(little, !!way && ears.state !== "done")} disabled={ears.state === "on"} onClick={() => onNext()}>{way && ears.state === "done" ? "Next" : "I read it"}</button>
      </div>
      <p className="mt-3 min-h-7 text-center text-lg font-semibold" role="status">{ears.trouble ?? (ears.state === "on" ? "I'm listening." : ears.state === "done" ? (missing ? `Good reading! Tap ${missing === 1 ? "the word" : "the words"} with dots to hear ${missing === 1 ? "it" : "them"}.` : "Good reading!") : "")}</p>
    </div>
  );
}

/* One minute, as many as you can. It's only ever against their own best. */

const ROUND = 60, NO_CLOCK = 10;
export function Rush({ id, week, seed, little, onNext }: { id: TrackId; week: number; seed: number; little: boolean; onNext: () => void }) {
  const best = useLula().best[`rush:${id}`] ?? 0;
  const [was] = useState(best);
  const [mode, setMode] = useState<"" | "clock" | "calm">("");
  const [left, setLeft] = useState(ROUND);
  const [i, setI] = useState(0);
  const [right, setRight] = useState(0);
  const [text, setText] = useState("");
  const [show, setShow] = useState<string | null>(null);
  const facts = useMemo(() => { const r = rng(seed); return Array.from({ length: 80 }, () => fact(id, week, r)); }, [id, week, seed]);
  const p = facts[i % facts.length];
  const over = mode === "clock" ? left <= 0 : mode === "calm" && i >= NO_CLOCK;
  useEffect(() => {
    if (mode !== "clock" || over) return;
    const t = setInterval(() => setLeft((n) => n - 1), 1000);
    return () => clearInterval(t);
  }, [mode, over]);
  useEffect(() => { if (over && mode === "clock") saveBest(`rush:${id}`, right); if (over) sfx.win(); }, [over, mode, id, right]);
  const go = () => {
    if (!/\d/.test(text) || over) return;
    if (show) { setShow(null); setText(""); return setI(i + 1); }
    if (!same(text, p.answer)) { sfx.tick(); return setShow(p.answer); }
    sfx.right();
    setRight(right + 1);
    setText("");
    setI(i + 1);
  };
  const put = (k: string) => !show && setText((t) => (k === "−" ? (t.startsWith("−") ? t.slice(1) : `−${t}`) : t.length < 6 ? t + k : t));
  const keys = useRef({ put, go });
  useEffect(() => void (keys.current = { put, go }));
  useEffect(() => {
    if (!mode || over) return;
    const down = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) keys.current.put(e.key);
      else if (e.key === "-" && !little) keys.current.put("−");
      else if (e.key === "Backspace") setText((t) => t.slice(0, -1));
      else if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) keys.current.go();
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [mode, over, little]);
  if (!mode) {
    const line = was ? `Your best is ${was}. Can you beat it?` : "How many can you get in one minute?";
    return (
      <div className="text-center">
        <Ask text="One-minute round" voice={`One minute round! ${line}`} little={little} />
        <p className="mt-4 text-2xl">{line}</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button type="button" className={btn(little)} onClick={() => setMode("clock")}>Start the clock</button>
          <button type="button" className={btn(little, true)} onClick={() => setMode("calm")}>Ten, with no clock</button>
        </div>
      </div>
    );
  }
  if (over)
    return (
      <div className="text-center">
        <h1 className={head}>{right} right!</h1>
        <p className="mt-3 text-2xl">{mode === "calm" ? "Nice and steady." : right > was ? (was ? "That's your new best." : "That's the one to beat.") : `Your best is ${was}. You'll get another shot next week.`}</p>
        <button type="button" autoFocus className={cn(btn(little), "mt-7")} onClick={onNext}>Next</button>
      </div>
    );
  return (
    <div>
      <p className="flex justify-between text-xl font-bold"><span>{right} right</span><span role="timer">{mode === "clock" ? `${left} seconds` : `${i + 1} of ${NO_CLOCK}`}</span></p>
      <p className="mt-4 text-center text-5xl font-extrabold sm:text-6xl">{p.ask.replace("_", "").replace(/= $/, "=")}</p>
      <p className="mt-4 text-center"><output aria-label="Your answer" className="inline-flex h-16 min-w-32 items-center justify-center rounded-2xl bg-[var(--well)] px-6 text-4xl font-extrabold">{show ?? text}</output></p>
      <p className="mt-1 min-h-7 text-center text-lg font-bold" role="status">{show ? "That's the one. Keep going." : ""}</p>
      <div className="trk-pad mt-2">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", ...(little ? [""] : ["−"]), "0"].map((k) => (k ? <button key={k} type="button" className="trk-key" aria-label={k === "−" ? "Negative" : k} onClick={() => put(k)}>{k}</button> : <span key="gap" />))}
        <button type="button" className="trk-key" aria-label="Erase" onClick={() => setText(text.slice(0, -1))}><Delete className="h-7 w-7" aria-hidden /></button>
      </div>
      <p className="mt-4 text-center"><button type="button" className={btn(little)} disabled={!text} onClick={go}>{show ? "Next one" : "Enter"}</button></p>
    </div>
  );
}
