"use client";

// Mango's Rescue Mission. A robot is lost. A kid lays out the steps, Mango flies
// them one at a time, and everybody can see which step went wrong. Then they
// change that one card and send Mango again.

import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, CornerUpLeft, CornerUpRight, Minus, Plus, Redo, Trash2, Volume2 } from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { call, callKey, CALLS, fewest, fly, learned, makeMission, MOST_LAPS, OPS, RESCUE, saved, told, type Flight, type Grade, type Miss, type Mission, type Op } from "@/lib/lula/little/rescue";
import { hush, say } from "@/lib/lula/little/say";
import { award, countPlay, doneOnce, noteSkills, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { useToy } from "@/components/lula/little/sync/toy-kit";

const Stage = dynamic(() => import("./stage"), { ssr: false });
const Lineup = dynamic(() => import("./lineup"), { ssr: false });
const GRADE = "lula:factory-grade";
const ICON: Record<Op, typeof ArrowUp> = { up: ArrowUp, right: ArrowRight, down: ArrowDown, left: ArrowLeft, go: ArrowUp, tl: CornerUpLeft, tr: CornerUpRight, hop: Redo };

export function Rescue() {
  const save = useLula();
  const [grade, setGrade] = useState<Grade>(1);
  const [play, setPlay] = useState<{ mission: Mission; key: number } | null>(null);
  // They picked this mission from down the page. Start back at the top, so they see who's talking.
  const run = play?.key;
  useEffect(() => {
    if (run) scrollTo(0, 0);
  }, [run]);
  useEffect(() => {
    // Remembered on this device only. The server can't know it, so it's read after the page is up.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (localStorage.getItem(GRADE) === "2") setGrade(2);
    return hush;
  }, []);
  const begin = (mission: Mission) => {
    sfx.beep();
    setPlay({ mission, key: Date.now() });
    say(mission.ask);
  };
  if (play) {
    const list = CALLS.filter((c) => c.grade === play.mission.grade);
    const next = list[(list.findIndex((c) => c.id === play.mission.id) + 1) % list.length];
    return <Fly key={play.key} mission={play.mission} next={next.robot} onLeave={() => (hush(), setPlay(null))} onNext={() => begin(makeMission(next))} onAgain={() => begin({ ...play.mission, plan: undefined })} />;
  }
  return (
    <Board
      grade={grade}
      found={saved(save.done).map((c) => c.id)}
      onGrade={(g) => {
        setGrade(g);
        sfx.tick();
        try {
          localStorage.setItem(GRADE, String(g));
        } catch {}
      }}
      onStart={(id) => begin(makeMission(call(id)!))}
    />
  );
}

/* ---------- who's lost ---------- */

function Board({ grade, found, onGrade, onStart }: { grade: Grade; found: string[]; onGrade: (g: Grade) => void; onStart: (id: string) => void }) {
  const { can, calm, awake, boxRef, onReady } = useToy();
  const calls = CALLS.filter((c) => c.grade === grade);
  const next = calls.find((c) => !found.includes(c.id))?.id;
  const left = CALLS.length - found.length;
  const hello = !found.length ? "I'm Zai, and this is Mango. Ten robots got lost, and Mango can fly anywhere you tell it to. Will you plan the way?" : left ? `You brought ${found.length} home! ${left} still lost. Who's next?` : "You found all ten! Fly any rescue again. The paths can change.";
  return (
    <div className="fac-board">
      <div ref={boxRef} className="fac-parade res-parade">
        {can && <Lineup found={found} still={calm} awake={awake} onReady={onReady} />}
        <div className="fac-title">
          <Link href="/lula/little" className="little-round fac-back" aria-label="Back to LULA Littles">
            <ArrowLeft className="h-7 w-7" aria-hidden />
          </Link>
          <h1>{RESCUE.name}</h1>
        </div>
      </div>
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-5 sm:px-6">
        <Zai text={hello} />
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <h2 className="mr-auto text-3xl sm:text-4xl">Who&apos;s lost?</h2>
          <div className="fac-grades" role="group" aria-label="Your grade">
            {([1, 2] as const).map((g) => (
              <button key={g} type="button" aria-pressed={grade === g} onClick={() => onGrade(g)}>
                {g === 1 ? "1st grade" : "2nd grade"}
              </button>
            ))}
          </div>
        </div>
        <ol className="mt-5 grid gap-3">
          {calls.map((c, i) => (
            <li key={c.id}>
              <button type="button" className="fac-job" data-next={c.id === next} onClick={() => onStart(c.id)}>
                <span className="fac-num">{found.includes(c.id) ? <Check className="h-8 w-8" strokeWidth={4} aria-label="Home safe" /> : i + 1}</span>
                <span className="flex-1">
                  <strong>{c.title}</strong>
                  <span>{c.about}</span>
                </span>
                <span className="res-hand" aria-hidden>
                  {c.cards.map((op) => (
                    <Card key={op} op={op} />
                  ))}
                </span>
              </button>
            </li>
          ))}
        </ol>
        <p className="mt-8 max-w-3xl text-lg">
          <strong>For the grown-up next to them:</strong> this is the start of coding. The first set practices putting steps in order, up, down, left and right, and finding one mistake in a plan. The second set turns left and right from Mango&apos;s side, repeats a pattern, and fixes a bug. A plan that doesn&apos;t work shows which card to look at, and there&apos;s no limit on tries.
        </p>
      </div>
    </div>
  );
}

function Zai({ text, small }: { text: string; small?: boolean }) {
  return (
    <div className={cn("fac-omarian", small && "is-small")}>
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
function Card({ op }: { op: Op }) {
  const I = ICON[op];
  return (
    <span className="res-card" data-op={op}>
      <I strokeWidth={3.4} aria-hidden />
    </span>
  );
}

/* ---------- one rescue ---------- */

type Drag = { op: Op; x: number; y: number; /** The card it came from, if it was already in the plan. */ was?: number; /** Where it would land. */ to: number | null };

function Fly({ mission, next, onLeave, onNext, onAgain }: { mission: Mission; next: string; onLeave: () => void; onNext: () => void; onAgain: () => void }) {
  const { can, calm, awake, ready: up, boxRef, onReady } = useToy();
  const [ops, setOps] = useState<Op[]>(mission.plan ?? []);
  const [times, setTimes] = useState(1);
  /** The card they tapped. A new card swaps with it, or goes in just before it, which is where a missing one belongs. */
  const [pick, setPick] = useState<{ at: number; before?: boolean } | null>(null);
  const [flight, setFlight] = useState<Flight | null>(null);
  const [trail, setTrail] = useState<Flight | null>(null);
  const [upTo, setUpTo] = useState(0);
  const [beat, setBeat] = useState(-1);
  const [bad, setBad] = useState<number | null>(null);
  const [misses, setMisses] = useState<Miss[]>([]);
  const [won, setWon] = useState(false);
  const [line, setLine] = useState(mission.ask);
  const [drag, setDrag] = useState<Drag | null>(null);
  const turn = useRef(0);
  const lean = useRef<number | null>(null);
  const grab = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const skipClick = useRef(false);
  const strip = useRef<HTMLOListElement>(null);
  const speak = useCallback((t: string) => (setLine(t), say(t)), []);

  const change = (list: Op[], sound: () => void = sfx.snap) => {
    setOps(list);
    setBad(null);
    sound();
  };
  const full = ops.length >= mission.max;
  const tooMany = () => (sfx.wrong(), speak(`That's all ${mission.max} cards. Take one out, or swap one.`));
  function put(op: Op) {
    if (pick && !pick.before) {
      change(ops.with(pick.at, op));
      return setPick(null);
    }
    if (full) return tooMany();
    const to = pick ? pick.at : ops.length;
    change(ops.toSpliced(to, 0, op));
    setPick(pick ? { at: to + 1, before: true } : null);
  }
  function takeOut(i: number) {
    change(ops.toSpliced(i, 1), sfx.off);
    setPick(null);
  }
  /** Which gap between the cards is closest to a finger. */
  function gapAt(x: number, y: number): number | null {
    const box = strip.current!.getBoundingClientRect();
    if (y < box.top - 46 || y > box.bottom + 30 || x < box.left - 30 || x > box.right + 30) return null;
    let [best, far] = [ops.length, Infinity];
    strip.current!.querySelectorAll<HTMLElement>("[data-card]").forEach((el, i) => {
      const r = el.getBoundingClientRect();
      const d = Math.hypot(x - (r.left + r.width / 2), (y - (r.top + r.height / 2)) * 2);
      if (d < far) [best, far] = [i + Number(x > r.left + r.width / 2), d];
    });
    return best;
  }
  const holds = (op: Op, was?: number) => ({
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      grab.current = { x: e.clientX, y: e.clientY, moved: false };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      const g = grab.current;
      if (!g || (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 9)) return;
      g.moved = true;
      setDrag({ op, was, x: e.clientX, y: e.clientY, to: gapAt(e.clientX, e.clientY) });
    },
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
      const g = grab.current;
      grab.current = null;
      setDrag(null);
      if (!g?.moved) return;
      skipClick.current = true;
      setTimeout(() => (skipClick.current = false), 60);
      setPick(null);
      const to = gapAt(e.clientX, e.clientY);
      if (was !== undefined) {
        // Moved along the plan, or pulled right out of it.
        if (to === null) return takeOut(was);
        return change(ops.toSpliced(was, 1).toSpliced(to > was ? to - 1 : to, 0, op));
      }
      if (to === null) return sfx.off();
      if (full) return tooMany();
      change(ops.toSpliced(to, 0, op));
    },
    onPointerCancel: () => ((grab.current = null), setDrag(null)),
  });

  function send(one: boolean) {
    if (!ops.length) return;
    if (flight) return setUpTo(one ? Math.max(upTo, beat + 1) + 1 : Infinity);
    hush();
    setPick(null);
    setBad(null);
    setTrail(null);
    setBeat(-1);
    setLine(one ? "One step at a time. Watch what each card does." : "Here goes Mango!");
    setFlight(fly(mission.map, { ops, times }));
    setUpTo(one ? 1 : Infinity);
  }
  const onBeat = useCallback((i: number) => setBeat(i), []);
  function onEnd() {
    if (!flight) return;
    if (flight.ok) {
      setWon(true);
      noteSkills(learned(mission, misses));
      countPlay(RESCUE.id);
      doneOnce(callKey(mission));
      award("science", 10, { title: RESCUE.name, skill: RESCUE.skill, level:"Grade "+mission.grade });
      sfx.win();
      return speak(mission.thanks);
    }
    // Zai's plan is supposed to go wrong the first time.
    const his = !!mission.plan && !misses.length && ops.join() === mission.plan.join();
    if (!his) setMisses([...misses, flight.why]);
    speak(told(flight.why, mission, flight.card, misses.includes(flight.why)));
    const crash = !!flight.beats.at(-1)?.hit;
    setBad(crash ? flight.card : null);
    setPick(crash ? { at: flight.card } : null);
    setTrail(flight);
    setFlight(null);
  }

  const now = flight && beat >= 0 ? flight.beats[beat] : null;
  const least = won ? fewest(mission) : 0;
  const extra = won && ops.length > least;
  const waiting = !!flight && upTo !== Infinity;
  const picked = pick && ops[pick.at];

  return (
    <div className="fac res">
      <div className="fac-head">
        <button type="button" className="little-round" aria-label="Back to all the rescues" onClick={onLeave}>
          <ArrowLeft className="h-7 w-7" aria-hidden />
        </button>
        <Zai text={line} small />
      </div>
      <div
        ref={boxRef}
        className="fac-stage res-stage"
        data-theme={mission.theme}
        onPointerDown={(e) => {
          lean.current = e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (lean.current === null) return;
          turn.current = Math.max(-0.6, Math.min(0.6, turn.current - (e.clientX - lean.current) * 0.006));
          lean.current = e.clientX;
        }}
        onPointerUp={() => (lean.current = null)}
        onPointerCancel={() => (lean.current = null)}
      >
        {can && <Stage mission={mission} flight={flight} upTo={upTo} trail={trail} turn={turn} onBeat={onBeat} onEnd={onEnd} still={calm} awake={awake} onReady={onReady} />}
        {can === false && <p className="fac-wait">This one needs 3D, and this computer can&apos;t draw it. A phone or tablet probably can.</p>}
        {can && !up && <p className="fac-wait">Mango&apos;s getting ready…</p>}
        {now && !won && (
          <p className="res-now" aria-live="polite">
            <Card op={now.op} /> {OPS[now.op]}
          </p>
        )}
      </div>

      <div className="fac-tray res-tray">
        {won ? (
          <div className="fac-load">
            {extra && (
              <p className="w-full text-center text-xl font-bold">
                You used {ops.length} cards. It can be done with {least}.
              </p>
            )}
            <button type="button" className="little-btn little-btn-gold" autoFocus onClick={onNext}>
              Find {next}
            </button>
            {extra && (
              <button type="button" className="little-btn little-btn-plain" onClick={onAgain}>
                Try it with {least}
              </button>
            )}
            <button type="button" className="little-btn little-btn-plain" onClick={onLeave}>
              All the rescues
            </button>
            <Link href="/lula/little/planet" className="little-btn little-btn-plain">
              See {mission.robot} on my planet
            </Link>
          </div>
        ) : (
          <>
            <div className="res-plan">
              <ol ref={strip} className="res-strip" aria-label="Your plan" data-open={!!drag}>
                {ops.map((op, i) => (
                  <li key={i} data-card data-gap={drag ? drag.to === i : !!pick?.before && pick.at === i} data-end={drag?.to === ops.length && i === ops.length - 1}>
                    <button
                      type="button"
                      disabled={!!flight}
                      data-now={now?.card === i}
                      data-bad={bad === i}
                      data-gone={drag?.was === i}
                      aria-pressed={pick?.at === i}
                      aria-label={`Card ${i + 1}: ${OPS[op]}${bad === i ? ". This is where it went wrong" : ""}`}
                      onClick={() => {
                        if (skipClick.current) return;
                        sfx.tick();
                        setPick(pick?.at === i ? null : { at: i });
                      }}
                      onKeyDown={(e) => (e.key === "Delete" || e.key === "Backspace") && takeOut(i)}
                      {...holds(op, i)}
                    >
                      <Card op={op} />
                      <span className="res-n">{i + 1}</span>
                    </button>
                  </li>
                ))}
                {ops.length < mission.max && <li className="res-next" data-gap={drag?.to === ops.length && !ops.length} aria-hidden>{ops.length ? "" : "Put your cards here"}</li>}
              </ol>
              {mission.loop && (
                <div className="res-laps">
                  <button type="button" className="little-round" aria-label="One less time" disabled={times < 2 || !!flight} onClick={() => (setTimes(times - 1), sfx.tick())}>
                    <Minus className="h-7 w-7" strokeWidth={3.5} aria-hidden />
                  </button>
                  <p aria-live="polite">
                    Do it <strong>{times}</strong> {times === 1 ? "time" : "times"}
                  </p>
                  <button type="button" className="little-round" aria-label="One more time" disabled={times >= MOST_LAPS || !!flight} onClick={() => (setTimes(times + 1), sfx.tick())}>
                    <Plus className="h-7 w-7" strokeWidth={3.5} aria-hidden />
                  </button>
                </div>
              )}
            </div>
            {!flight && (
              <div className="res-cards" role="group" aria-label={picked ? `Swap card ${pick.at + 1} for` : "Cards"}>
                {mission.cards.map((op) => (
                  <button
                    key={op}
                    type="button"
                    className="res-big"
                    onClick={() => {
                      if (!skipClick.current) put(op);
                    }}
                    {...holds(op)}
                  >
                    <Card op={op} />
                    <span>{OPS[op]}</span>
                  </button>
                ))}
              </div>
            )}
            {flight && !waiting ? <p className="fac-watch col-span-full self-center">Watch closely…</p> : (
            <div className="res-go">
              {picked && !flight ? (
                <>
                  <button type="button" className="little-btn little-btn-plain" onClick={() => takeOut(pick.at)}>
                    <Trash2 className="h-6 w-6" aria-hidden /> Take out
                  </button>
                  <button type="button" className="little-btn little-btn-plain" aria-pressed={!!pick.before} data-on={!!pick.before} onClick={() => (sfx.tick(), setPick({ at: pick.at, before: !pick.before }))}>
                    <Plus className="h-6 w-6" strokeWidth={3} aria-hidden /> Add before
                  </button>
                </>
              ) : (
                <button type="button" className="little-btn little-btn-plain" disabled={!ops.length} onClick={() => send(true)}>
                  {waiting ? "Next step" : "One step"}
                </button>
              )}
              <button type="button" className="little-btn little-btn-gold" disabled={!ops.length} onClick={() => send(false)}>
                {flight ? "All the way" : "Go, Mango!"}
              </button>
            </div>
            )}
          </>
        )}
      </div>
      {drag && (
        <span className="res-ghost" style={{ left: drag.x, top: drag.y }}>
          <Card op={drag.op} />
        </span>
      )}
    </div>
  );
}
