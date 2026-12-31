"use client";

// Fly with Bessie. Learn four French words, take the flying lesson in French,
// open one gate for everybody, then fly the show.

import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Eye, Volume2 } from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BESSIE, flightKey, learned, lesson, meaning, showsPicture, sounds, spoken, STEP, TRICKS, word, WORDS, type Band, type Call, type Trick, type Way } from "@/lib/lula/little/bessie";
import { hush, say, sayFrench, useReading } from "@/lib/lula/little/say";
import { award, countPlay, doneOnce, noteSkills, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { useToy } from "@/components/lula/little/sync/toy-kit";
import type { Cue, View } from "./stage";

const Stage = dynamic(() => import("./stage"), { ssr: false });
const ICON: Record<Way, typeof ArrowUp> = { up: ArrowUp, right: ArrowRight, down: ArrowDown, left: ArrowLeft };
const KEYS: Record<string, Way> = { ArrowUp: "up", ArrowRight: "right", ArrowDown: "down", ArrowLeft: "left" };
const TELL: Record<Way, string> = { up: "go up", down: "go down", left: "go left", right: "go right" };
const HELLO = "I'm Zai. Bessie Coleman wanted to fly. No flying school in America would teach her, because she was Black and a woman. A school in France would. So first, she learned French.";
const GATES = "Her show in Texas had two gates. White people used one, Black people the other. Bessie wouldn't fly until everybody used the same one.";
const AFTER: [string, string][] = [
  ["Her next dream", "Bessie wanted to open a flying school, so other Black people could learn. She died in a plane crash in 1926, before she got to."],
  ["Then other people flew", "Pilots started a flying club and named it after her. They put on air shows too."],
  ["All the way up", "Mae Jemison was the first Black woman in space. She brought a picture of Bessie with her."],
];

export function FlyWithBessie() {
  const { done } = useLula();
  const [play, setPlay] = useState<{ band: Band; key: number } | null>(null);
  const { can, calm, awake, boxRef, onReady } = useToy();
  const steer = useRef<[number, number] | null>(null);
  useEffect(() => {
    // Some browsers only load their voices once they've been asked.
    if ("speechSynthesis" in window) window.speechSynthesis.getVoices();
    return hush;
  }, []);
  if (play)
    return <Flight key={play.key} band={play.band} onLeave={() => (hush(), setPlay(null))} onOther={() => setPlay({ band: play.band === "k2" ? "35" : "k2", key: play.key + 1 })} />;
  const begin = (band: Band) => {
    sfx.beep();
    setPlay({ band, key: 1 });
    say("Tap each word to hear it. Watch what the plane does.");
  };
  return (
    <div className="fac-board">
      <div ref={boxRef} className="fac-parade bes-parade">
        {can && <Stage view={HOVER} steer={steer} still={calm} awake={awake} onReady={onReady} />}
        <div className="fac-title">
          <Link href="/lula/little" className="little-round fac-back" aria-label="Back to LULA Littles">
            <ArrowLeft className="h-7 w-7" aria-hidden />
          </Link>
          <h1>{BESSIE.name}</h1>
        </div>
      </div>
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-5 sm:px-6">
        <Zai text={HELLO} />
        <h2 className="mt-7 text-3xl sm:text-4xl">What grade are you in?</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {([["k2", "Kindergarten to 2nd", "One word at a time"], ["35", "3rd to 5th", "Two words in a row, by ear"]] as const).map(([b, name, about]) => (
            <li key={b}>
              <button type="button" className="fac-job" onClick={() => begin(b)}>
                <span className="fac-num">{done.includes(flightKey(b)) ? <Check className="h-8 w-8" strokeWidth={4} aria-label="Flown" /> : <ArrowRight className="h-8 w-8" strokeWidth={3.5} aria-hidden />}</span>
                <span className="flex-1">
                  <strong>{name}</strong>
                  <span>{about}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-8 max-w-3xl text-lg">
          <strong>For the grown-up next to them:</strong> this practices listening, learning words in a new language and following directions. It&apos;s also a true story, and it says plainly why Bessie Coleman had to leave to learn. The show with two gates was in Waxahachie, Texas, where she grew up. She won the one gate, but the seats inside were still kept apart. The teacher&apos;s calls and the rings are ours. Read more at the{" "}
          <a className="underline" href="https://airandspace.si.edu/explore/stories/bessie-coleman" target="_blank" rel="noreferrer">Air and Space Museum</a> and the{" "}
          <a className="underline" href="https://www.womenshistory.org/education-resources/biographies/bessie-coleman" target="_blank" rel="noreferrer">National Women&apos;s History Museum</a>.
        </p>
      </div>
    </div>
  );
}
const HOVER: View = { kind: "lesson", place: "france", cue: null, from: [0, 0], onCue: () => {} };

function Zai({ text, small }: { text: string; small?: boolean }) {
  return (
    <div className={small ? "fac-omarian is-small" : "fac-omarian"}>
      <span className="fac-face res-face">
        <Image src="/images/lula/players/zai-front.webp" alt="Zai" width={356} height={1000} unoptimized />
      </span>
      <p aria-live="polite">{text}</p>
      <button type="button" className="little-round" aria-label="Hear it" onClick={() => say(text, true)}>
        <Volume2 className="h-7 w-7" aria-hidden />
      </button>
    </div>
  );
}
function TrickMark({ id }: { id: Trick }) {
  const d = { loop: "M4 34H20a13 13 0 1 0 -9 -4C15 34 28 34 44 34", eight: "M24 24C17 14 5 14 5 24s12 10 19 0 19-10 19 0-12 10-19 0", dive: "M5 10C16 10 17 37 25 37S34 12 43 10", roll: "M4 24c4-14 9-14 11 0s7 14 9 0 7-14 9 0 7 12 11 0" }[id];
  return (
    <svg viewBox="0 0 48 48" className="h-10 w-10 shrink-0" fill="none" stroke="currentColor" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

type Part = "words" | "lesson" | "license" | "gate" | "show" | "won";

function Flight({ band, onLeave, onOther }: { band: Band; onLeave: () => void; onOther: () => void }) {
  const { can, calm, awake, ready, boxRef, onReady, later } = useToy();
  const [reading] = useReading();
  const [part, setPart] = useState<Part>("words");
  const [line, setLine] = useState("Tap each word to hear it. Watch what the plane does.");
  const [heard, setHeard] = useState<Way[]>([]);
  const [french, setFrench] = useState(true);
  const [calls] = useState<Call[]>(() => lesson(band));
  const [turn, setTurn] = useState(0);
  const [step, setStep] = useState(0);
  const [peek, setPeek] = useState(false);
  const [slips, setSlips] = useState<number[]>([]);
  const [cue, setCue] = useState<Cue | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [inside, setInside] = useState(false);
  const [trick, setTrick] = useState<{ n: number; id: Trick } | null>(null);
  const [stunt, setStunt] = useState(false);
  const [did, setDid] = useState<Trick[]>([]);
  /** Which card of the ending they're on. */
  const [page, setPage] = useState(0);
  const steer = useRef<[number, number] | null>(null);
  const swipe = useRef<[number, number] | null>(null);
  const speak = useCallback((t: string) => (setLine(t), say(t)), []);
  const teach = useCallback((c: Call, ask = false) => setFrench(sayFrench(spoken(c), ask)), []);

  const call = calls[Math.min(turn, calls.length - 1)];
  const so = part === "lesson" ? call.slice(0, step) : [];
  const from: [number, number] = [so.reduce((n, w) => n + STEP[w][0], 0), so.reduce((n, w) => n + STEP[w][1], 0)];
  /** Somebody who can't read yet and can't hear it needs the picture. */
  const picture = peek || (band === "k2" && (showsPicture(band, turn) || !reading || !french));

  function onCue(c: Cue) {
    setBusy(false);
    if (part !== "lesson" || !c.ok) return;
    if (step + 1 < call.length) return setStep(step + 1);
    if (turn + 1 >= calls.length) {
      sfx.win();
      noteSkills(learned(band, calls.length, calls.length - slips.length));
      award(BESSIE.bucket, 10, { title: BESSIE.name, skill: BESSIE.skill, level:band==="k2"?"K–2":"3–5", mode:"First tries", right:calls.length-slips.length, of:calls.length });
      setStep(0);
      setPart("license");
      return speak("You flew the whole lesson in French. Bessie passed her test too!");
    }
    setBusy(true);
    setStep(0);
    setPeek(false);
    setTurn(turn + 1);
    setLine("Listen to the teacher. Which way?");
    later(450, () => {
      setBusy(false);
      teach(calls[turn + 1]);
    });
  }
  function move(way: Way, ok: boolean) {
    const next = { n: (cue?.n ?? 0) + 1, way, ok };
    setCue(next);
    setBusy(true);
    // No picture to wait for: go straight on.
    if (can === false || !ready) later(250, () => onCue(next));
  }
  function tapWord(w: Way) {
    if (busy) return;
    teach([w], true);
    setLine(`${word(w).fr}. That means ${TELL[w]}.`);
    if (!heard.includes(w)) setHeard([...heard, w]);
    move(w, true);
  }
  function steerTo(w: Way) {
    if (busy || part !== "lesson") return;
    if (w === call[step]) return move(w, true);
    sfx.wrong();
    setPeek(true);
    if (!slips.includes(turn)) setSlips([...slips, turn]);
    speak(`That was ${w}. ${step ? "Now" : "The teacher"} ${step ? "" : "said "}${TELL[call[step]]}.`.replace("  ", " "));
    move(w, false);
  }
  const press = useRef(steerTo);
  useEffect(() => void (press.current = steerTo));
  useEffect(() => {
    if (part !== "lesson") return;
    const down = (e: KeyboardEvent) => {
      const w = KEYS[e.key];
      if (!w || e.repeat) return;
      e.preventDefault();
      press.current(w);
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [part]);

  function toFrance() {
    setPart("lesson");
    setLine("We're in France! The teacher only speaks French. Which way?");
    teach(calls[0]);
  }
  function toShow() {
    setCue(null);
    setPart("gate");
    speak(GATES);
  }
  function fly() {
    setPart("show");
    setInside(true);
    speak("You're flying! Drag in the sky to steer. Then show them all four tricks.");
  }
  function stuntTo(id: Trick) {
    if (stunt) return;
    setStunt(true);
    setTrick({ n: (trick?.n ?? 0) + 1, id });
    if (can === false || !ready) later(250, () => onTrick(id));
  }
  const onTrick = (id: Trick) => {
    setStunt(false);
    const all = did.includes(id) ? did : [...did, id];
    setDid(all);
    const t = TRICKS.find((x) => x.id === id)!;
    speak(all.length === TRICKS.length && did.length < all.length ? `${t.cheer} That's all four!` : t.cheer);
  };
  function finish() {
    setPart("won");
    sfx.win();
    if (doneOnce(flightKey(band))) award(BESSIE.bucket, 20, { title: BESSIE.name, skill: BESSIE.skill, level:String(band) });
    else award(BESSIE.bucket, 10, { title: BESSIE.name, skill: BESSIE.skill, level:String(band) });
    countPlay(BESSIE.id);
    setPage(0);
    setLine("What a show! Here's what happened next.");
    say(AFTER[0].join(". "));
  }

  const inShow = part === "gate" || part === "show" || part === "won";
  const view: View = inShow
    ? { kind: "show", open, flying: part !== "gate", trick, onIn: () => setInside(true), onTrick }
    : { kind: "lesson", place: part === "words" ? "home" : "france", cue, from, onCue };
  const at = (e: React.PointerEvent<HTMLDivElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2];
  };
  const up = () => ((steer.current = null), (swipe.current = null));

  return (
    <div className="fac bes">
      <div className="fac-head">
        <button type="button" className="little-round" aria-label="Back to the start" onClick={onLeave}>
          <ArrowLeft className="h-7 w-7" aria-hidden />
        </button>
        <Zai text={line} small />
      </div>
      <div
        ref={boxRef}
        className="fac-stage bes-stage"
        data-place={inShow ? "show" : view.kind === "lesson" ? view.place : undefined}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          swipe.current = [e.clientX, e.clientY];
          if (part === "show") steer.current = at(e);
        }}
        onPointerMove={(e) => {
          if (steer.current) steer.current = at(e);
          const s = swipe.current;
          if (!s || part !== "lesson") return;
          const [dx, dy] = [e.clientX - s[0], e.clientY - s[1]];
          if (Math.hypot(dx, dy) < 42) return;
          swipe.current = null;
          steerTo(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
        }}
        onPointerUp={up}
        onPointerCancel={up}
      >
        {can && <Stage view={view} steer={steer} still={calm} awake={awake} onReady={onReady} />}
        {can === false && <p className="fac-wait">This computer can&apos;t draw the plane, but you can still play with the buttons.</p>}
        {can && !ready && <p className="fac-wait">Starting the engine…</p>}
        {part === "lesson" && (
          <div className="bes-call">
            <button type="button" className="little-round" aria-label="Hear the teacher again" onClick={() => teach(call, true)}>
              <Volume2 className="h-7 w-7" aria-hidden />
            </button>
            <p aria-live="polite">
              <strong lang="fr">{spoken(call)}</strong>
              <span>{peek ? meaning(call) : sounds(call)}</span>
            </p>
            {picture && (
              <span className="flex gap-1.5">
                {call.map((w, i) => {
                  const I = ICON[w];
                  return <I key={i} className="bes-pic" data-done={i < step} strokeWidth={3.6} aria-hidden />;
                })}
              </span>
            )}
          </div>
        )}
        {part === "lesson" && (
          <ol className="bes-dots" aria-label={`Call ${turn + 1} of ${calls.length}`}>
            {calls.map((_, i) => (
              <li key={i} data-is={i < turn ? "done" : i === turn ? "now" : "next"} />
            ))}
          </ol>
        )}
        {part === "won" && (
          <div className="bes-card" key={page} aria-live="polite">
            <p className="bes-date">{AFTER[page][0]}</p>
            <p>{AFTER[page][1]}</p>
          </div>
        )}
        {part === "license" && (
          <div className="bes-card">
            <p className="bes-date">June 15, 1921</p>
            <p>Bessie Coleman earned her pilot&apos;s license in France. She was the first African American woman to do it.</p>
          </div>
        )}
      </div>

      <div className="fac-tray bes-tray">
        {part === "words" && (
          <>
            <div className="bes-words">
              {WORDS.map((w) => {
                const I = ICON[w.way];
                return (
                  <button key={w.way} type="button" className="bes-word" data-heard={heard.includes(w.way)} disabled={busy} onClick={() => tapWord(w.way)}>
                    <I className="bes-pic" strokeWidth={3.6} aria-hidden />
                    <span>
                      <strong lang="fr">{w.fr}</strong>
                      <span>{heard.includes(w.way) ? w.en : w.sounds}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <button type="button" className="little-btn little-btn-gold bes-next" disabled={heard.length < WORDS.length || busy} onClick={toFrance}>
              Go to France
            </button>
          </>
        )}
        {part === "lesson" && (
          <div className="bes-pad" role="group" aria-label="Steer the plane">
            {(["left", "up", "down", "right"] as const).map((w) => {
              const I = ICON[w];
              return (
                <button key={w} type="button" aria-label={word(w).en} data-busy={busy} onClick={() => steerTo(w)}>
                  <I className="h-11 w-11" strokeWidth={3.4} aria-hidden />
                </button>
              );
            })}
            {!picture && (
              <button
                type="button"
                className="little-btn little-btn-plain"
                onClick={() => {
                  setPeek(true);
                  if (!slips.includes(turn)) setSlips([...slips, turn]);
                }}
              >
                <Eye className="h-6 w-6" aria-hidden /> Show me
              </button>
            )}
          </div>
        )}
        {part === "license" && (
          <div className="fac-load">
            <button type="button" className="little-btn little-btn-gold" autoFocus onClick={toShow}>
              Go to the air show
            </button>
          </div>
        )}
        {part === "gate" && (
          <div className="fac-load">
            {!open ? (
              <button
                type="button"
                className="little-btn little-btn-gold"
                autoFocus
                onClick={() => {
                  sfx.snap();
                  setOpen(true);
                  speak("One gate for everybody! At our show, you sit anywhere you like.");
                  if (can === false || !ready) setInside(true);
                }}
              >
                Take one gate down
              </button>
            ) : inside ? (
              <button type="button" className="little-btn little-btn-gold" autoFocus onClick={fly}>
                Start the engine
              </button>
            ) : (
              <p className="fac-watch">Here they come…</p>
            )}
          </div>
        )}
        {part === "show" && (
          <>
            <div className="bes-words bes-tricks">
              {TRICKS.map((t) => (
                <button key={t.id} type="button" className="bes-word" data-heard={did.includes(t.id)} data-now={stunt && trick?.id === t.id} aria-disabled={stunt} onClick={() => stuntTo(t.id)}>
                  <TrickMark id={t.id} />
                  <strong>{t.name}</strong>
                  {did.includes(t.id) && <Check className="h-6 w-6" strokeWidth={4} aria-label="Done" />}
                </button>
              ))}
            </div>
            <button type="button" className="little-btn little-btn-gold bes-next" disabled={did.length < TRICKS.length || stunt} onClick={finish}>
              Take a bow
            </button>
          </>
        )}
        {part === "won" && page < AFTER.length - 1 && (
          <div className="fac-load">
            <button
              type="button"
              className="little-btn little-btn-gold"
              autoFocus
              onClick={() => {
                sfx.tick();
                setPage(page + 1);
                say(AFTER[page + 1].join(". "));
              }}
            >
              What happened next?
            </button>
          </div>
        )}
        {part === "won" && page === AFTER.length - 1 && (
          <div className="fac-load">
            <button
              type="button"
              className="little-btn little-btn-gold"
              autoFocus
              onClick={() => {
                setPart("show");
                speak("Keep flying as long as you like.");
              }}
            >
              Keep flying
            </button>
            <button type="button" className="little-btn little-btn-plain" onClick={() => (hush(), onOther())}>
              {band === "k2" ? "Try two words at once" : "Try one word at a time"}
            </button>
            <Link href="/lula/little" className="little-btn little-btn-plain">
              Back to Littles
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
