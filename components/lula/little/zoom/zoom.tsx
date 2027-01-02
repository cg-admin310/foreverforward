"use client";

// Zoom Crew: a kart race for kindergarten to 3rd grade. Pick a racer, then win
// three cups from Rook, the champion. Racing is the fun, and the work is what
// makes you fast: pick the answer lane, take the answer ramp, drive into tokens
// in order, read the pit pass out loud, and sprint past everybody at the end.
// Nobody crashes out, nothing counts down, and the car waits at every question.

import { ArrowLeft, ArrowRight, ArrowUp, Check, Flag, LifeBuoy, Lock, Maximize, Trophy, Volume2, VolumeX, Zap } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GRADES, levelName, type Grade } from "@/lib/lula/little/hop";
import { useWay } from "@/lib/lula/little/listen";
import { hush, say } from "@/lib/lula/little/say";
import { wordId } from "@/lib/lula/little/word-list";
import { build, CUPS, isOpen, PLACES, points, quiz, raceKey, RACERS, RACES, sizeOf, skillOf, ZOOM, type RacerId } from "@/lib/lula/little/zoom";
import { missedOf } from "@/lib/lula/learning";
import { award, countPlay, doneOnce, markStart, noteSkills, noteWords, saveBest, useLula } from "@/lib/lula/progress";
import type { SkillId } from "@/lib/lula/little/skills";
import { sfx, useMuted } from "@/lib/lula/sound";
import { useCalm, useCanDraw } from "@/components/lula/stage-box";
import { Password } from "../hop/hop";
import type { Tune } from "../hop/tune";
import { SayButton } from "../say-button";
import type { Game } from "./run";

const KEY = "lula:zoom";
type Pick = { racer: RacerId | null; grade: Grade | null };
const NO_3D = "This computer can't draw 3D. A phone or another computer will probably work.";
const goldKey = (g: Grade, id: string) => `${raceKey(g, id)}:1st`;

const BIG_HOME = "/lula/little/deck/games";

export function ZoomCrew({ mayListen, big = false }: { /** Their parent said yes to the browser's own speech service. */ mayListen: boolean; /** On the 3rd to 5th grade side: starts at 3rd grade, and Back goes to their games. */ big?: boolean }) {
  const home = big ? BIG_HOME : "/lula/little";
  const { done } = useLula();
  const [pick, setPick] = useState<Pick>({ racer: null, grade: null });
  const [changing, setChanging] = useState(false);
  const [run, setRun] = useState<{ race: number; key: number } | null>(null);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Pick | null;
      // Their last pick is only known in the browser, so it can't be the first render.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved && RACERS.some((r) => r.id === saved.racer) && GRADES.some((g) => g.id === saved.grade)) setPick(saved);
    } catch {}
    return hush;
  }, []);
  const keep = (p: Pick) => {
    setPick(p);
    try {
      localStorage.setItem(KEY, JSON.stringify(p));
    } catch {}
  };
  if (run && pick.racer && pick.grade !== null) {
    const next = run.race + 1 < RACES.length ? run.race + 1 : null;
    return <Race key={run.key} index={run.race} grade={pick.grade} racer={pick.racer} mayListen={mayListen} onLeave={() => (hush(), setRun(null))} onAgain={() => setRun({ race: run.race, key: run.key + 1 })} onNext={next === null ? null : () => setRun({ race: next, key: run.key + 1 })} />;
  }
  return (
    <div className="hop-board">
      {!pick.racer || pick.grade === null || changing ? (
        <Choose
          pick={pick}
          home={home}
          onPick={(picked) => {
            // A 3rd to 5th grader isn't asked. They can still change it on the map.
            const p = big && picked.racer && picked.grade === null ? { ...picked, grade: 3 as Grade } : picked;
            keep(p);
            if (p.racer && p.grade !== null) setChanging(false);
          }}
        />
      ) : (
        <CupMap pick={pick} done={done} home={home} onPlay={(race) => (sfx.beep(), setRun({ race, key: 1 }))} onChange={() => setChanging(true)} onGrade={(grade) => keep({ ...pick, grade })} />
      )}
      <p className="mx-auto max-w-3xl px-4 pb-14 pt-8 text-lg sm:px-6">
        <strong>For the grown-up next to them:</strong> this practices adding, taking away, counting in order, reading words and reading a short sentence out loud. 3rd grade adds multiplying, dividing and rounding. The car stops and waits at every question, so there is no rush. Stuck? The Help button stops everything and tells you how to coach the question. The pit crew listens with the speech tool already in the browser. Nothing is recorded or kept. With no microphone, kids hear the pit pass and tap its words in order.
      </p>
    </div>
  );
}

/* Pick a racer and a grade */

function Choose({ pick, home, onPick }: { pick: Pick; home: string; onPick: (p: Pick) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const room = useRef<{ stop: () => void; pick: (id: RacerId | null) => void } | null>(null);
  const [spots, setSpots] = useState([1 / 6, 1 / 2, 5 / 6]);
  const [ready, setReady] = useState(false);
  const can = useCanDraw();
  const racer = useRef(pick.racer);
  useEffect(() => {
    if (!can) return;
    let off = false;
    void import("./run").then(({ garage }) => {
      if (off || !canvas.current) return;
      room.current = garage(canvas.current, { onReady: () => setReady(true), onSpots: setSpots });
      room.current.pick(racer.current);
    });
    return () => {
      off = true;
      room.current?.stop();
      room.current = null;
    };
  }, [can]);
  const choose = (id: RacerId) => {
    racer.current = id;
    room.current?.pick(id);
    sfx.snap();
    onPick({ ...pick, racer: id });
  };
  return (
    <>
      <div className="hop-stage">
        {can && <canvas ref={canvas} className="absolute inset-0 h-full w-full" role="img" aria-label="Kit the cheetah, Pip the penguin and Bram the bear in their karts, side by side" />}
        {can === false && <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-xl font-bold text-white">{NO_3D}</p>}
        {can && !ready && <p className="hop-loading">Opening the garage…</p>}
        <div className="hop-title">
          <Link href={home} className="little-round" aria-label={home === BIG_HOME ? "Back to the games" : "Back to LULA Littles"}>
            <ArrowLeft className="h-7 w-7" aria-hidden />
          </Link>
          <h1>{ZOOM.name}</h1>
        </div>
        <div className="hop-names">
          {RACERS.map((r, i) => (
            <button key={r.id} type="button" style={{ left: `${spots[i] * 100}%` }} aria-pressed={pick.racer === r.id} onClick={() => choose(r.id)}>
              <strong>{r.name}</strong>
              <span>{r.what}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="mx-auto max-w-3xl px-4 pt-6 text-center sm:px-6">
        {!pick.racer ? (
          <h2 className="text-3xl sm:text-4xl">Pick your racer</h2>
        ) : (
          <>
            <h2 className="text-3xl sm:text-4xl">What grade are you in?</h2>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {GRADES.map((g) => (
                <button key={g.id} type="button" className="little-btn little-btn-gold" disabled={can === false} onClick={() => (sfx.beep(), onPick({ ...pick, grade: g.id }))}>
                  {g.name}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}

/* The map: three cups, nine races */

function CupMap({ pick, done, home, onPlay, onChange, onGrade }: { pick: Pick; done: readonly string[]; home: string; onPlay: (race: number) => void; onChange: () => void; onGrade: (g: Grade) => void }) {
  const grade = pick.grade!;
  const name = RACERS.find((r) => r.id === pick.racer)!.name;
  const raced = RACES.map((r) => done.includes(raceKey(grade, r.id)));
  const gold = RACES.map((r) => done.includes(goldKey(grade, r.id)));
  const wins = gold.filter(Boolean).length;
  const next = RACES.findIndex((_, i) => !raced[i] && isOpen(i, grade, done));
  return (
    <div className="mx-auto max-w-5xl px-4 pt-5 sm:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link href={home} className="little-round" aria-label={home === BIG_HOME ? "Back to the games" : "Back to LULA Littles"}>
          <ArrowLeft className="h-7 w-7" aria-hidden />
        </Link>
        <h1 className="text-4xl sm:text-5xl">{ZOOM.name}</h1>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button type="button" className="little-btn little-btn-plain" onClick={onChange}>
            {name}: change racer
          </button>
          <div className="hop-grade" role="group" aria-label="Grade">
            {GRADES.map((g) => (
              <button key={g.id} type="button" aria-pressed={grade === g.id} aria-label={g.name} onClick={() => onGrade(g.id)}>
                {g.short}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="hop-ship">
        <p>{wins === RACES.length ? "You won every race. You are the new champion!" : "Rook the raccoon has won every cup. Right answers make you fast. Go get those trophies!"}</p>
        <div className="zoom-wins" role="img" aria-label={`${wins} of ${RACES.length} races won`}>
          <Trophy className="h-7 w-7" aria-hidden />
          <strong>
            {wins} of {RACES.length} won
          </strong>
        </div>
      </div>
      {CUPS.map((c, n) => (
        <section key={c.id} className="hop-world" data-world={c.tune}>
          <h2>{c.name}</h2>
          <ul>
            {RACES.slice(n * 3, n * 3 + 3).map((r, j) => {
              const i = n * 3 + j;
              const open = isOpen(i, grade, done);
              return (
                <li key={r.id}>
                  <button type="button" disabled={!open} data-next={i === next} onClick={() => onPlay(i)} aria-label={`Race ${i + 1}, ${r.name}${gold[i] ? ", won" : raced[i] ? ", finished" : open ? "" : ", locked. Finish the race before it first."}`}>
                    <span className="hop-num">{open ? i + 1 : <Lock className="h-7 w-7" aria-hidden />}</span>
                    <span className="flex-1">
                      <strong>{r.name}</strong>
                      {j === 2 && <em>Cup final</em>}
                    </span>
                    {gold[i] ? <Trophy className="zoom-gold h-7 w-7" aria-hidden /> : raced[i] && <Check className="hop-won h-7 w-7" strokeWidth={4} aria-hidden />}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

/* One race */

interface Tally {
  right: number;
  missed: string[];
  hints: number;
  vocab: number;
  vocabMissed: string[];
  aloud: number;
  heard: number;
  heardOf: number;
  wordHelp: number;
  solved: number;
  /** Each thing they did, and whether it went right the first time with no help. */
  seen: [SkillId, boolean][];
  /** First tries in a row right now, and the most so far. */
  row: number;
  best: number;
}

function Race({ index, grade, racer, mayListen, onLeave, onAgain, onNext }: { index: number; grade: Grade; racer: RacerId; mayListen: boolean; onLeave: () => void; onAgain: () => void; onNext: (() => void) | null }) {
  const race = RACES[index];
  const cup = CUPS.find((c) => c.id === race.cup)!;
  const size = useMemo(() => sizeOf(race), [race]);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<Game | null>(null);
  const music = useRef<Tune | null>(null);
  const can = useCanDraw();
  const calm = useCalm();
  const way = useWay();
  const [muted, flipMute] = useMuted();
  // What this race asks. New numbers, words and pit passes every time.
  const [asks] = useState(() => quiz(race, grade, Math.random, typeof window !== "undefined" && "speechSynthesis" in window));
  const hows = useMemo(() => build(race).stops.map((s) => s.how), [race]);
  const [ready, setReady] = useState(false);
  const [started, setStarted] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  const [bolts, setBolts] = useState(0);
  const [total, setTotal] = useState(0);
  const [rank, setRank] = useState(4);
  const [at, setAt] = useState<{ stop: number; round: number } | null>(null);
  const [hint, setHint] = useState(false);
  const [answered, setAnswered] = useState(false);
  const [popped, setPopped] = useState(0);
  const [waiting, setWaiting] = useState(false);
  const [won, setWon] = useState<{ place: number; bolts: number; first: number; vocab: number; best: number } | null>(null);
  const [streak, setStreak] = useState(0);
  const [passed, setPassed] = useState<{ name: string; n: number } | null>(null);
  const [helping, setHelping] = useState(false);
  const tally = useRef<Tally>({ right: 0, missed: [], hints: 0, vocab: 0, vocabMissed: [], aloud: 0, heard: 0, heardOf: 0, wordHelp: 0, solved: 0, seen: [], row: 0, best: 0 });
  /** The question that last got a hint, so a hint counts once, and against the right subject. */
  const hinted = useRef("");
  const spot = useRef("");
  const told = useRef(false);
  const helped = useCallback(
    (i: number) => {
      if (hinted.current === spot.current) return;
      hinted.current = spot.current;
      const a = asks[i];
      if (a.type === "word" || (a.type === "pick" && a.pops.kind === "words")) tally.current.wordHelp++;
      else tally.current.hints++;
    },
    [asks],
  );

  useEffect(() => {
    if (!can) return;
    let off = false;
    void import("./run").then(({ play }) => {
      if (off || !canvas.current) return;
      const t = tally.current;
      const g = play(
        canvas.current,
        { race, grade, racer, asks, calm },
        {
          onReady: () => (setReady(true), say(race.story)),
          onCount: setCount,
          onBolts: setBolts,
          onPlace: setRank,
          onPass: (name) => (sfx.snap(), setPassed((p) => ({ name, n: (p?.n ?? 0) + 1 }))),
          onWait: (on) => {
            setWaiting(on);
            if (on && !told.current) {
              told.current = true;
              say("Pick a lane. Then press Go.");
            }
          },
          onPop: (_, n) => setPopped(n),
          onStop: (i, round) => {
            setAt(i === null ? null : { stop: i, round });
            spot.current = `${i}:${round}`;
            setHint(false);
            setAnswered(false);
            setPopped(0);
            const a = i === null ? null : asks[i];
            // Quiet in the pit, so the microphone hears the reader and not the tune.
            music.current?.hush(a?.type === "pit");
            music.current?.fast(a?.type === "sprint");
            if (!a) return;
            if (a.type === "pit") return say("Pit stop! Read the pit pass out loud.");
            // A sentence to build has to be heard, even when reading out loud is switched off.
            if (a.type === "pick") return say(a.pops.kind === "math" ? `${a.pops.ask}. Drive into the numbers in order.` : `${a.pops.yes}. Drive into the words in order.`, a.pops.kind === "words");
            const q = a.asks[round];
            say(a.type === "word" ? q.say : `${a.type === "sprint" && !round ? "Last sprint! " : ""}${q.say}. ${hows[i!] === "ramp" ? "Take the right ramp." : "Pick the right lane."}`, q.listen);
          },
          onMiss: (i) => {
            if (asks[i].type === "pit") return;
            helped(i);
            setHint(true);
          },
          onAnswer: (i, round, first) => {
            const a = asks[i];
            if (a.type === "pit") return;
            t.row = first ? t.row + 1 : 0;
            t.best = Math.max(t.best, t.row);
            setStreak(t.row);
            game.current?.hot(t.row >= 2);
            if (a.type === "pick") {
              t.seen.push([a.pops.kind === "math" ? "skip" : "sentence", first]);
              if (a.pops.kind === "math") {
                if (first) t.right++;
                else t.missed.push(a.pops.text);
              } else if (first) t.vocab++;
              else t.vocabMissed.push(a.pops.text);
              return say(a.pops.yes);
            }
            const q = a.asks[round];
            if (q.skill) t.seen.push([q.skill, first]);
            if (a.type === "word") {
              if (first) t.vocab++;
              else t.vocabMissed.push(q.note ?? q.ask);
              noteWords([[wordId("r", String(q.answer)), first ? "right" : "miss"]]);
            } else if (first) t.right++;
            else t.missed.push(q.ask.replace(" = ?", ""));
            setAnswered(true);
            say(q.yes);
          },
          onSolved: () => markStart(`g:${ZOOM.id}`, ++t.solved, asks.length),
          onWin: (place, got) => {
            const lv = levelName(grade, race);
            // Where they placed pays nothing and is not a grade. The first tries are.
            award(ZOOM.bucket, points(t.right), { title: ZOOM.name, skill: skillOf(race, grade), right: t.right, of: size.math, level: lv, mode: "First tries", ...(t.hints ? { hints: t.hints } : {}), ...missedOf(t.missed) });
            award("words", 5, {
              title: ZOOM.name,
              skill: `Reading words, what they mean, building a sentence, and ${t.aloud ? "reading a sentence out loud" : "finding the written words of a sentence they heard"}`,
              right: t.vocab,
              of: size.words,
              level: lv,
              mode: "Second subject",
              ...(t.heardOf ? { heard: t.heard, heardOf: t.heardOf } : {}),
              ...(t.wordHelp ? { hints: t.wordHelp } : {}),
              ...missedOf(t.vocabMissed),
            });
            markStart(`g:${ZOOM.id}`, 0, asks.length);
            noteSkills(t.seen);
            countPlay(ZOOM.id);
            doneOnce(raceKey(grade, race.id));
            if (place === 1) doneOnce(goldKey(grade, race.id));
            saveBest(ZOOM.id, got);
            music.current?.stop();
            say(place === 1 ? "First place! You won the race!" : `${PLACES[place - 1]} place. More right answers make you faster.`);
            setWon({ place, bolts: got, first: t.right, vocab: t.vocab, best: t.best });
          },
        },
      );
      game.current = g;
      setTotal(g.bolts);
    });
    return () => {
      off = true;
      game.current?.stop();
      game.current = null;
      music.current?.stop();
      music.current = null;
      hush();
    };
  }, [can, calm, race, racer, grade, asks, hows, size, helped]);

  // The page behind it stays put while they race.
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => void (document.body.style.overflow = before);
  }, []);

  const start = () => {
    if (started || !game.current) return;
    setStarted(true);
    hush();
    game.current.go();
    void import("../hop/tune").then(({ tune }) => game.current && !music.current && (music.current = tune(cup.tune)));
  };
  /** A grown-up steps in: everything stops until they're done. */
  const help = (on: boolean) => {
    setHelping(on);
    game.current?.pause(on);
    music.current?.hush(on || (at !== null && asks[at.stop].type === "pit"));
    if (on) hush();
  };
  const reveal = () => {
    if (at === null) return;
    helped(at.stop);
    setHint(true);
    game.current?.reveal(at.stop);
    help(false);
  };
  // While the pit pass is up, the game draws less and the computer gets to listen.
  const pit = started && !won && count === null && at !== null && asks[at.stop].type === "pit";
  useEffect(() => game.current?.rest(pit || helping), [pit, helping]);
  const opened = useCallback(
    (heard: number, of: number, helpedBy: number) => {
      if (at === null) return;
      const t = tally.current;
      if (of) t.aloud++;
      // Read out loud, or built from the words they heard.
      t.seen.push([of ? "aloud" : "sentence", !helpedBy]);
      t.heard += heard;
      t.heardOf += of;
      t.wordHelp += helpedBy;
      say("Tank full. Go, go, go!");
      game.current?.open(at.stop);
    },
    [at],
  );

  if (can === false)
    return (
      <div className="hop-play flex flex-col items-center justify-center gap-5 px-6 text-center text-white">
        <p className="text-xl font-bold">{NO_3D}</p>
        <button type="button" className="little-btn little-btn-plain" onClick={onLeave}>
          Back to the races
        </button>
      </div>
    );
  const ask = at === null ? null : asks[at.stop];
  const q = ask && "asks" in ask ? ask.asks[at!.round] : null;
  const ramp = at !== null && hows[at.stop] === "ramp";
  const racing = started && !won && count === null;
  return (
    <div ref={box} className="hop-play" onContextMenu={(e) => e.preventDefault()}>
      <canvas ref={canvas} className="h-full w-full" role="img" aria-label={`${race.name}: a road with three lanes, other racers, and a finish line`} />
      {!ready && <p className="hop-loading">Getting {race.name} ready…</p>}
      <div className="hop-top">
        <button type="button" className="little-round" aria-label="Back to the races" onClick={onLeave}>
          <ArrowLeft className="h-7 w-7" aria-hidden />
        </button>
        <p className="hop-stars" aria-label={`${bolts} of ${total} bolts`}>
          <Zap className="h-7 w-7" fill="currentColor" aria-hidden />
          {bolts}
        </p>
        {started && (
          <p className="zoom-place" data-first={rank === 1} aria-label={`You are in ${PLACES[rank - 1]} place`} aria-live="polite">
            <Flag className="h-6 w-6" aria-hidden />
            {PLACES[rank - 1]}
          </p>
        )}
        {racing && (
          <button type="button" className="hop-help ml-auto" onClick={() => help(true)}>
            <LifeBuoy className="h-6 w-6" aria-hidden />
            Help
          </button>
        )}
        <button type="button" className={racing ? "little-round" : "little-round ml-auto"} aria-label={muted ? "Sound on" : "Sound off"} aria-pressed={muted} onClick={flipMute}>
          {muted ? <VolumeX className="h-6 w-6" aria-hidden /> : <Volume2 className="h-6 w-6" aria-hidden />}
        </button>
        <button type="button" className="little-round zoom-full" aria-label="Full screen" onClick={() => (document.fullscreenElement ? void document.exitFullscreen() : void box.current?.requestFullscreen?.().catch(() => {}))}>
          <Maximize className="h-6 w-6" aria-hidden />
        </button>
      </div>

      {ready && !started && (
        <div className="hop-story" role="dialog" aria-label={race.name}>
          <div className="little-card p-5 text-center sm:p-7">
            <p className="hop-kicker">
              Race {index + 1} · {cup.name}
            </p>
            <h1 className="text-4xl sm:text-5xl">{race.name}</h1>
            <div className="mt-3 flex items-start justify-center gap-3 text-left">
              <p className="text-2xl leading-snug">{race.story}</p>
              <SayButton text={race.story} label="Hear the story" />
            </div>
            <p className="mt-3 text-xl">Right answers make you fast. The car waits for you.</p>
            <button type="button" className="little-btn little-btn-gold mt-5" autoFocus onClick={start}>
              Start your engine!
            </button>
          </div>
        </div>
      )}
      {racing && streak >= 2 && (
        <p key={`s${streak}`} className="hop-streak" role="status">
          <Zap className="h-7 w-7" fill="currentColor" aria-hidden />
          {streak} in a row!
        </p>
      )}
      {racing && passed && (
        <p key={`p${passed.n}`} className="hop-streak zoom-pass" role="status">
          You passed {passed.name}!
        </p>
      )}
      {started && count !== null && !won && (
        <p className="zoom-count" key={`count${count}`} role="status">
          {count || "GO!"}
        </p>
      )}

      {racing && ask && q && (
        <div className="hop-card" role="status">
          {ask.type === "sprint" && (
            <p className="hop-hearts" aria-label={`Sprint: question ${at!.round + 1} of 3`}>
              Last sprint
              {[0, 1, 2].map((n) => (
                <Flag key={n} className="h-6 w-6" fill={n < at!.round + (answered ? 1 : 0) ? "currentColor" : "none"} aria-hidden />
              ))}
            </p>
          )}
          <div className="flex items-center justify-center gap-3">
            <strong className={ask.type === "word" ? "hop-ask hop-ask-words" : "hop-ask"}>{q.ask}</strong>
            <SayButton text={q.say} label="Hear it" />
          </div>
          <p>{answered ? `Yes! ${q.yes}` : hint ? q.hint : ramp ? "Pick the ramp with the right answer." : "Pick the lane with the right answer."}</p>
          {waiting && !answered && (
            <button type="button" className="zoom-go" onClick={() => game.current?.action()}>
              Go!
            </button>
          )}
        </div>
      )}
      {racing && ask?.type === "pick" && (
        <div className="hop-card" role="status">
          <div className="flex items-center justify-center gap-3">
            <strong className="hop-ask hop-ask-words">{ask.pops.ask}</strong>
            <SayButton text={ask.pops.kind === "math" ? ask.pops.ask : ask.pops.yes} label="Hear it" />
          </div>
          <p className="hop-words" aria-live="polite">
            {ask.pops.items.map((it, n) => (
              <span key={n} className={n < popped ? "is-heard" : "is-blank"}>
                {n < popped ? it : "\u00a0"}
              </span>
            ))}
          </p>
          <p>{hint ? ask.pops.hint : ask.pops.kind === "math" ? "Drive into the numbers in order. Go is faster." : "Listen. Then drive into the words in order."}</p>
        </div>
      )}
      {racing && ask?.type === "pit" && <Password key={`pit${at!.stop}`} pit phrase={ask.phrase} way={way} mayListen={mayListen} onOpen={opened} />}

      {racing && (
        <>
          <p className="hop-keys">Arrows change lanes. Space is Go, and a hop.</p>
          <div className="hop-move">
            <button type="button" aria-label="Lane to the left" onPointerDown={() => game.current?.steer(-1)}>
              <ArrowLeft className="h-9 w-9" strokeWidth={3} aria-hidden />
            </button>
            <button type="button" aria-label="Lane to the right" onPointerDown={() => game.current?.steer(1)}>
              <ArrowRight className="h-9 w-9" strokeWidth={3} aria-hidden />
            </button>
          </div>
          <button type="button" className="hop-jump" aria-label={ask && ask.type !== "pit" ? "Go" : "Hop"} onPointerDown={() => game.current?.action()}>
            <ArrowUp className="h-9 w-9" strokeWidth={3} aria-hidden />
            {ask && ask.type !== "pit" ? "Go!" : "Hop"}
          </button>
        </>
      )}

      {helping && (
        <div className="hop-story" role="dialog" aria-label="Help for grown-ups">
          <div className="little-card p-5 text-left sm:p-7">
            <h2 className="text-3xl sm:text-4xl">Help for grown-ups</h2>
            {ask ? (
              <>
                <p className="mt-3 text-xl">
                  <strong>The question:</strong> {ask.type === "pit" ? `Read “${ask.phrase}” out loud.` : ask.type === "pick" ? (ask.pops.kind === "math" ? `${ask.pops.ask}.` : `Build “${ask.pops.yes}”.`) : (q!.note ?? q!.ask)}
                </p>
                <p className="mt-2 text-xl">
                  <strong>How to help:</strong>{" "}
                  {ask.type === "pit"
                    ? "Point to each word and sound it out together. The speaker button reads it. After two tries they can tap the words instead."
                    : ask.type === "pick"
                      ? `${ask.pops.hint} Say each one out loud before they steer to it.`
                      : ask.type === "word"
                        ? `${q!.hint} Read the three words together.`
                        : q!.hint}
                </p>
                {ask.type !== "pit" && (
                  <button type="button" className="little-btn little-btn-plain mt-4" onClick={reveal}>
                    Show the answer
                  </button>
                )}
                {ask.type !== "pit" && <p className="mt-2 text-base">The report will say this one had help.</p>}
              </>
            ) : (
              <p className="mt-3 text-xl">Nothing to solve right here. Just steer, grab bolts and miss the cones.</p>
            )}
            <p className="mt-4 text-lg">
              <strong>Driving:</strong> left and right arrows change lanes. At a question the car stops. Pick a lane, then press Go or Space. A wrong lane is a soft bump and they pick again. Hitting a cone only slows them down.
            </p>
            <p className="mt-2 text-lg">Too hard or too easy? Change the grade on the race list.</p>
            <button type="button" className="little-btn little-btn-gold mt-5" autoFocus onClick={() => help(false)}>
              Back to the race
            </button>
          </div>
        </div>
      )}

      {won && (
        <div className="hop-done" role="status">
          <div className="little-card p-6 text-center sm:p-8">
            <p className="hop-kicker">
              Race {index + 1} of {RACES.length} · {cup.name}
            </p>
            <h1 className="flex items-center justify-center gap-3 text-5xl sm:text-6xl">
              {won.place === 1 && <Trophy className="zoom-gold h-12 w-12" aria-hidden />}
              {PLACES[won.place - 1]} place{won.place === 1 ? "!" : ""}
            </h1>
            <p className="mt-3 text-2xl">{won.place === 1 ? (onNext ? "You beat Rook!" : "You beat Rook. You are the champion!") : "Right answers on the first try make you faster. Race again?"}</p>
            <ul className="mt-4 flex flex-wrap justify-center gap-3 text-xl font-bold">
              <li className="hop-chip">
                <Zap className="h-6 w-6 text-[#f2a30f]" fill="currentColor" aria-hidden /> {won.bolts} of {total} bolts
              </li>
              <li className="hop-chip">
                Math: {won.first} of {size.math} first try
              </li>
              <li className="hop-chip">
                Words: {won.vocab} of {size.words} first try
              </li>
              {won.best >= 2 && <li className="hop-chip">{won.best} in a row</li>}
            </ul>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {onNext && (
                <button type="button" className="little-btn little-btn-gold" onClick={onNext}>
                  Next race
                </button>
              )}
              <button type="button" className="little-btn little-btn-plain" onClick={onAgain}>
                Race again
              </button>
              <button type="button" className="little-btn little-btn-plain" onClick={onLeave}>
                All races
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
