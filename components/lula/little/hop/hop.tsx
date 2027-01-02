"use client";

// Hop Squad: the Grump King zapped the squad's ship, and its nine star cells
// fell over three worlds. Pick a hero, then run and jump to win them back.
// Math and reading stop the way, and they're answered in different ways: bump
// a block, stomp the grump with the answer, pop bubbles in order, walk the
// counting stones, read the password out loud, and beat the King.
// Nobody runs out of tries, nothing is timed, and a fall only puts you back.

import { ArrowLeft, ArrowRight, ArrowUp, Check, Heart, LifeBuoy, Lock, Maximize, Mic, Star, Volume2, VolumeX, Zap } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { shuffle } from "@/lib/lula/little/games";
import { build, gentle, GRADES, HEROES, HOP, isOpen, levelKey, levelName, LEVELS, points, quiz, sizeOf, SMALL, STORY, WORLDS, type Grade, type HeroId } from "@/lib/lula/little/hop";
import { bare, wordsOn } from "@/lib/lula/little/heard";
import { useListen, useWay, type Way } from "@/lib/lula/little/listen";
import { hush, say } from "@/lib/lula/little/say";
import { wordId, type WordId, type WordNote } from "@/lib/lula/little/word-list";
import { missedOf } from "@/lib/lula/learning";
import { award, countPlay, doneOnce, markStart, noteSkills, noteWords, saveBest, useLula } from "@/lib/lula/progress";
import type { SkillId } from "@/lib/lula/little/skills";
import { sfx, useMuted } from "@/lib/lula/sound";
import { useCalm, useCanDraw } from "@/components/lula/stage-box";
import { SayButton } from "../say-button";
import type { Game } from "./run";
import type { Tune } from "./tune";

const KEY = "lula:hop";
type Pick = { hero: HeroId | null; grade: Grade | null };
const NO_3D = "This computer can't draw 3D. A phone or another computer will probably work.";
const NO_NAMES = new Set<string>();
const BIG_HOME = "/lula/little/deck/games";

export function HopSquad({ mayListen, big = false }: { /** Their parent said yes to the browser's own speech service. */ mayListen: boolean; /** On the 3rd to 5th grade side: starts at 3rd grade, and Back goes to their games. */ big?: boolean }) {
  const home = big ? BIG_HOME : "/lula/little";
  const { done } = useLula();
  const [pick, setPick] = useState<Pick>({ hero: null, grade: null });
  const [changing, setChanging] = useState(false);
  const [run, setRun] = useState<{ level: number; key: number } | null>(null);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Pick | null;
      // Their last pick is only known in the browser, so it can't be the first render.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved && HEROES.some((h) => h.id === saved.hero) && GRADES.some((g) => g.id === saved.grade)) setPick(saved);
    } catch {}
    return hush;
  }, []);
  const keep = (p: Pick) => {
    setPick(p);
    try {
      localStorage.setItem(KEY, JSON.stringify(p));
    } catch {}
  };
  if (run && pick.hero && pick.grade !== null) {
    const next = run.level + 1 < LEVELS.length ? run.level + 1 : null;
    return <Play key={run.key} index={run.level} grade={pick.grade} hero={pick.hero} mayListen={mayListen} onLeave={() => (hush(), setRun(null))} onAgain={() => setRun({ level: run.level, key: run.key + 1 })} onNext={next === null ? null : () => setRun({ level: next, key: run.key + 1 })} />;
  }
  return (
    <div className="hop-board">
      {!pick.hero || pick.grade === null || changing ? (
        <Choose
          pick={pick}
          home={home}
          onPick={(picked) => {
            // A 3rd to 5th grader isn't asked. They can still change it on the map.
            const p = big && picked.hero && picked.grade === null ? { ...picked, grade: 3 as Grade } : picked;
            keep(p);
            if (p.hero && p.grade !== null) setChanging(false);
          }}
        />
      ) : (
        <LevelMap pick={pick} done={done} home={home} onPlay={(level) => (sfx.beep(), setRun({ level, key: 1 }))} onChange={() => setChanging(true)} onGrade={(grade) => keep({ ...pick, grade })} />
      )}
      <p className="mx-auto max-w-3xl px-4 pb-14 pt-8 text-lg sm:px-6">
        <strong>For the grown-up next to them:</strong> this practices counting, adding and taking away, what words mean, and reading a short sentence out loud. 3rd grade adds multiplying, dividing and rounding. Stuck? The Help button in the game stops everything and tells you how to coach the question. Two falls in the same spot and a cloud carries them over. The doors listen with the speech tool already in the browser. Nothing is recorded or kept. With no microphone, kids hear the password and tap its words in order.
      </p>
    </div>
  );
}

/* Pick a hero and a grade */

function Choose({ pick, home, onPick }: { pick: Pick; home: string; onPick: (p: Pick) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const room = useRef<{ stop: () => void; pick: (id: HeroId | null) => void } | null>(null);
  const [spots, setSpots] = useState([1 / 6, 1 / 2, 5 / 6]);
  const [ready, setReady] = useState(false);
  const can = useCanDraw();
  const hero = useRef(pick.hero);
  useEffect(() => {
    if (!can) return;
    let off = false;
    void import("./run").then(({ lobby }) => {
      if (off || !canvas.current) return;
      room.current = lobby(canvas.current, { onReady: () => setReady(true), onSpots: setSpots });
      room.current.pick(hero.current);
    });
    return () => {
      off = true;
      room.current?.stop();
      room.current = null;
    };
  }, [can]);
  const choose = (id: HeroId) => {
    hero.current = id;
    room.current?.pick(id);
    sfx.hop();
    onPick({ ...pick, hero: id });
  };
  return (
    <>
      <div className="hop-stage">
        {can && <canvas ref={canvas} className="absolute inset-0 h-full w-full" role="img" aria-label="Bolt the robot, Rex the dino and Zig from space, standing side by side" />}
        {can === false && <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-xl font-bold text-white">{NO_3D}</p>}
        {can && !ready && <p className="hop-loading">Getting the squad…</p>}
        <div className="hop-title">
          <Link href={home} className="little-round" aria-label={home === BIG_HOME ? "Back to the games" : "Back to LULA Littles"}>
            <ArrowLeft className="h-7 w-7" aria-hidden />
          </Link>
          <h1>{HOP.name}</h1>
        </div>
        <div className="hop-names">
          {HEROES.map((h, i) => (
            <button key={h.id} type="button" style={{ left: `${spots[i] * 100}%` }} aria-pressed={pick.hero === h.id} onClick={() => choose(h.id)}>
              <strong>{h.name}</strong>
              <span>{h.about}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="mx-auto max-w-3xl px-4 pt-6 text-center sm:px-6">
        {!pick.hero ? (
          <h2 className="text-3xl sm:text-4xl">Pick your hero</h2>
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

/* The map: three worlds, nine star cells */

function LevelMap({ pick, done, home, onPlay, onChange, onGrade }: { pick: Pick; done: readonly string[]; home: string; onPlay: (level: number) => void; onChange: () => void; onGrade: (g: Grade) => void }) {
  const grade = pick.grade!;
  const name = HEROES.find((h) => h.id === pick.hero)!.name;
  const won = LEVELS.map((l) => done.includes(levelKey(grade, l.id)));
  const cells = won.filter(Boolean).length;
  const next = LEVELS.findIndex((_, i) => !won[i] && isOpen(i, grade, done));
  return (
    <div className="mx-auto max-w-5xl px-4 pt-5 sm:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link href={home} className="little-round" aria-label={home === BIG_HOME ? "Back to the games" : "Back to LULA Littles"}>
          <ArrowLeft className="h-7 w-7" aria-hidden />
        </Link>
        <h1 className="text-4xl sm:text-5xl">{HOP.name}</h1>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button type="button" className="little-btn little-btn-plain" onClick={onChange}>
            {name}: change hero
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
        <p>{cells === LEVELS.length ? STORY.end : STORY.start}</p>
        <div className="hop-cells" role="img" aria-label={`${cells} of ${LEVELS.length} star cells`}>
          {won.map((w, i) => (
            <span key={i} data-on={w} />
          ))}
          <strong>
            {cells} of {LEVELS.length}
          </strong>
        </div>
      </div>
      {WORLDS.map((w, n) => (
        <section key={w.id} className="hop-world" data-world={w.id}>
          <h2>{w.name}</h2>
          <ul>
            {LEVELS.slice(n * 3, n * 3 + 3).map((l, k) => {
              const i = n * 3 + k;
              const open = isOpen(i, grade, done);
              return (
                <li key={l.id}>
                  <button type="button" disabled={!open} data-next={i === next} onClick={() => onPlay(i)} aria-label={`Level ${i + 1}, ${l.name}${won[i] ? ", star cell found" : open ? "" : ", locked. Finish the level before it first."}`}>
                    <span className="hop-num">{open ? i + 1 : <Lock className="h-7 w-7" aria-hidden />}</span>
                    <span className="flex-1">
                      <strong>{l.name}</strong>
                      {k === 2 && <em>The Grump King</em>}
                    </span>
                    {won[i] && <Check className="hop-won h-7 w-7" strokeWidth={4} aria-hidden />}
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

/* One level */

interface Tally {
  /** Number questions right on the first try, and the ones that weren't. */
  right: number;
  missed: string[];
  hints: number;
  /** The same for what words mean. */
  vocab: number;
  vocabMissed: string[];
  /** Doors opened, and how many of those by reading out loud. */
  doors: number;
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

function Play({ index, grade, hero, mayListen, onLeave, onAgain, onNext }: { index: number; grade: Grade; hero: HeroId; mayListen: boolean; onLeave: () => void; onAgain: () => void; onNext: (() => void) | null }) {
  const level = LEVELS[index];
  const [word, means] = level.word[grade];
  const size = useMemo(() => sizeOf(level), [level]);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<Game | null>(null);
  const music = useRef<Tune | null>(null);
  const can = useCanDraw();
  const calm = useCalm();
  const way = useWay();
  const [muted, flipMute] = useMuted();
  // What this run asks. New numbers, words and passwords every time.
  const [asks] = useState(() => quiz(level, grade, Math.random, typeof window !== "undefined" && "speechSynthesis" in window));
  /** How each gate is answered. */
  const hows = useMemo(() => build(level, grade).gates.map((g) => g.how), [level, grade]);
  const [popped, setPopped] = useState(0);
  /** The question that last got a hint, so a hint counts once, and against the right subject. */
  const hinted = useRef("");
  const spot = useRef("");
  const [ready, setReady] = useState(false);
  const [started, setStarted] = useState(false);
  const [stars, setStars] = useState(0);
  const [total, setTotal] = useState(0);
  const [at, setAt] = useState<{ gate: number; round: number } | null>(null);
  const [hint, setHint] = useState(false);
  /** The question on the card was just answered: show what it made until the next one comes. */
  const [answered, setAnswered] = useState(false);
  const [letters, setLetters] = useState<boolean[]>(() => [...word].map(() => false));
  const [power, setPower] = useState(false);
  const [won, setWon] = useState<{ stars: number; first: number; vocab: number; best: number } | null>(null);
  const [streak, setStreak] = useState(0);
  const [helping, setHelping] = useState(false);
  const [ride, setRide] = useState(false);
  const tally = useRef<Tally>({ right: 0, missed: [], hints: 0, vocab: 0, vocabMissed: [], doors: 0, aloud: 0, heard: 0, heardOf: 0, wordHelp: 0, solved: 0, seen: [], row: 0, best: 0 });
  const helped = useCallback(
    (i: number) => {
      if (hinted.current === spot.current) return;
      hinted.current = spot.current;
      const a = asks[i];
      if (a.type === "words" || (a.type === "pops" && a.pops.kind === "words")) tally.current.wordHelp++;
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
        { level, grade, hero, asks, calm },
        {
          onReady: () => (setReady(true), say(`${index ? "" : `${STORY.start} `}${level.story}`)),
          onStars: setStars,
          onLetters: setLetters,
          onPower: setPower,
          onPop: (_, n) => setPopped(n),
          onRide: () => {
            say("Hop on! Here is a ride.");
            setRide(true);
            setTimeout(() => setRide(false), 2600);
          },
          onGate: (i, round) => {
            setAt(i === null ? null : { gate: i, round });
            spot.current = `${i}:${round}`;
            setHint(false);
            setAnswered(false);
            setPopped(0);
            const a = i === null ? null : asks[i];
            // Quiet at a door, so the microphone hears only the reader.
            music.current?.hush(a?.type === "door");
            music.current?.fast(a?.type === "boss");
            if (!a) return;
            if (a.type === "stones") return say(a.stones.say);
            // A sentence to build has to be heard, even when reading out loud is switched off.
            if (a.type === "pops") return say(a.pops.say, a.pops.kind === "words");
            if (a.type === "door") return say("Read the password out loud.");
            const q = a.asks[round];
            const stomp = hows[i!] === "stomp" || (hows[i!] === "mix" && round % 2 === 1);
            say(a.type === "words" ? q.say : `${a.type === "boss" && !round ? "Knock the Grump King out of his pod! " : ""}${q.say}. ${stomp ? "Jump on the right grump." : "Bump the right block."}`, q.listen);
          },
          onMiss: (i) => {
            if (asks[i].type === "door") return;
            helped(i);
            setHint(true);
          },
          onAnswer: (i, round, first) => {
            const a = asks[i];
            if (a.type === "door") return;
            t.row = first ? t.row + 1 : 0;
            t.best = Math.max(t.best, t.row);
            setStreak(t.row);
            game.current?.hot(t.row >= 2);
            if (a.type === "stones") {
              t.seen.push(["skip", first]);
              if (first) t.right++;
              else t.missed.push(a.stones.text);
              return say(a.stones.yes);
            }
            if (a.type === "pops") {
              t.seen.push([a.pops.kind === "math" ? "skip" : "sentence", first]);
              if (a.pops.kind === "math") {
                if (first) t.right++;
                else t.missed.push(a.pops.text);
              } else if (first) t.vocab++;
              else t.vocabMissed.push(a.pops.text);
              return say(a.pops.yes);
            }
            const p = a.asks[round];
            if (p.skill) t.seen.push([p.skill, first]);
            if (a.type === "words") {
              if (first) t.vocab++;
              else t.vocabMissed.push(p.note ?? p.ask);
              noteWords([[wordId("r", String(p.answer)), first ? "right" : "miss"]]);
            } else if (first) t.right++;
            else t.missed.push(p.ask.replace(" = ?", ""));
            setAnswered(true);
            say(p.yes);
          },
          onSolved: () => markStart(`g:${HOP.id}`, ++t.solved, asks.length),
          onWin: (got) => {
            const lv = levelName(grade, level);
            award(HOP.bucket, points(t.right), { title: HOP.name, skill: level.skill[grade], right: t.right, of: size.math, level: lv, mode: "First tries", ...(t.hints ? { hints: t.hints } : {}), ...missedOf(t.missed) });
            // Words are a second subject: what a word means is checked, and reading the passwords is practice with no score.
            award("words", 5, {
              title: HOP.name,
              skill: `Reading words, what they mean, building a sentence, and ${t.aloud ? "reading a sentence out loud" : "finding the written words of a sentence they heard"}`,
              right: t.vocab,
              of: size.words,
              level: lv,
              mode: "Second subject",
              ...(t.heardOf ? { heard: t.heard, heardOf: t.heardOf } : {}),
              ...(t.wordHelp ? { hints: t.wordHelp } : {}),
              ...missedOf(t.vocabMissed),
            });
            markStart(`g:${HOP.id}`, 0, asks.length);
            noteSkills(t.seen);
            countPlay(HOP.id);
            doneOnce(levelKey(grade, level.id));
            saveBest(HOP.id, got);
            music.current?.stop();
            say(onNext ? "You got the star cell!" : STORY.end);
            setWon({ stars: got, first: t.right, vocab: t.vocab, best: t.best });
          },
        },
      );
      game.current = g;
      setTotal(g.stars);
    });
    return () => {
      off = true;
      game.current?.stop();
      game.current = null;
      music.current?.stop();
      music.current = null;
      hush();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onNext only says whether this is the last level
  }, [can, calm, level, hero, grade, asks, hows, size, index, helped]);

  // The page behind it stays put while they play.
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => void (document.body.style.overflow = before);
  }, []);

  const start = () => {
    if (started || !game.current) return;
    setStarted(true);
    hush();
    sfx.beep();
    game.current.go();
    void import("./tune").then(({ tune }) => game.current && !music.current && (music.current = tune(level.world)));
  };
  /** A grown-up steps in: everything stops until they're done. */
  const help = (on: boolean) => {
    setHelping(on);
    game.current?.pause(on);
    music.current?.hush(on || (at !== null && asks[at.gate].type === "door"));
    if (on) hush();
  };
  const reveal = () => {
    if (at === null) return;
    helped(at.gate);
    setHint(true);
    game.current?.reveal(at.gate);
    help(false);
  };
  const hold = useCallback((dir: "left" | "right", on: boolean) => game.current?.hold(dir, on), []);
  // While the password card is up, the game draws less and the computer gets to listen.
  const door = started && !won && at !== null && asks[at.gate].type === "door";
  useEffect(() => game.current?.rest(door || helping), [door, helping]);
  const opened = useCallback(
    (heard: number, of: number, help: number) => {
      if (at === null) return;
      const t = tally.current;
      t.doors++;
      if (of) t.aloud++;
      // Read out loud, or built from the words they heard.
      t.seen.push([of ? "aloud" : "sentence", !help]);
      t.heard += heard;
      t.heardOf += of;
      t.wordHelp += help;
      game.current?.open(at.gate);
      // The card goes the moment the password is right. It never waits for the game to say they walked on.
      setAt(null);
    },
    [at],
  );

  if (can === false)
    return (
      <div className="hop-play flex flex-col items-center justify-center gap-5 px-6 text-center text-white">
        <p className="text-xl font-bold">{NO_3D}</p>
        <button type="button" className="little-btn little-btn-plain" onClick={onLeave}>
          Back to the levels
        </button>
      </div>
    );
  const ask = at === null ? null : asks[at.gate];
  const p = ask && "asks" in ask ? ask.asks[at!.round] : null;
  const found = letters.filter(Boolean).length;
  const stomp = at !== null && (hows[at.gate] === "stomp" || (hows[at.gate] === "mix" && at.round % 2 === 1));
  const what = ask?.type === "words" ? "word" : "answer";
  return (
    <div ref={box} className="hop-play" onContextMenu={(e) => e.preventDefault()}>
      <canvas ref={canvas} className="h-full w-full" role="img" aria-label={`${level.name}: a path of ground, gaps and gates, with a rocket at the end`} />
      {!ready && <p className="hop-loading">Getting {level.name} ready…</p>}
      <div className="hop-top">
        <button type="button" className="little-round" aria-label="Back to the levels" onClick={onLeave}>
          <ArrowLeft className="h-7 w-7" aria-hidden />
        </button>
        <p className="hop-stars" aria-label={`${stars} of ${total} stars`}>
          <Star className="h-7 w-7" fill="currentColor" aria-hidden />
          {stars}
        </p>
        <p className="hop-letters" aria-label={`The word to find. ${found} of ${word.length} letters found.`}>
          {[...word].map((ch, i) => (
            <span key={i} data-on={letters[i]}>
              {letters[i] ? ch : ""}
            </span>
          ))}
        </p>
        {power && !won && (
          <p className="hop-power" role="status">
            <Zap className="h-6 w-6" fill="currentColor" aria-hidden />
            Star power!
          </p>
        )}
        {started && !won && (
          <button type="button" className="hop-help ml-auto" onClick={() => help(true)}>
            <LifeBuoy className="h-6 w-6" aria-hidden />
            Help
          </button>
        )}
        <button type="button" className={started && !won ? "little-round" : "little-round ml-auto"} aria-label={muted ? "Sound on" : "Sound off"} aria-pressed={muted} onClick={flipMute}>
          {muted ? <VolumeX className="h-6 w-6" aria-hidden /> : <Volume2 className="h-6 w-6" aria-hidden />}
        </button>
        <button type="button" className="little-round" aria-label="Full screen" onClick={() => (document.fullscreenElement ? void document.exitFullscreen() : void box.current?.requestFullscreen?.().catch(() => {}))}>
          <Maximize className="h-6 w-6" aria-hidden />
        </button>
      </div>

      {ready && !started && (
        <div className="hop-story" role="dialog" aria-label={level.name}>
          <div className="little-card p-5 text-center sm:p-7">
            <p className="hop-kicker">
              Level {index + 1} · {WORLDS.find((w) => w.id === level.world)!.name}
            </p>
            <h1 className="text-4xl sm:text-5xl">{level.name}</h1>
            <div className="mt-3 flex items-start justify-center gap-3 text-left">
              <p className="text-2xl leading-snug">
                {index === 0 && <>{STORY.start} </>}
                {level.story}
              </p>
              <SayButton text={`${index ? "" : `${STORY.start} `}${level.story}`} label="Hear the story" />
            </div>
            <p className="mt-3 text-xl">
              Find {word.length} letters to spell a secret word.
            </p>
            <button type="button" className="little-btn little-btn-gold mt-5" autoFocus onClick={start}>
              Go!
            </button>
          </div>
        </div>
      )}

      {started && !won && p && ask && (
        <div className="hop-card" role="status" data-kind={ask.type}>
          {ask.type === "boss" && (
            <p className="hop-hearts" aria-label={`The Grump King has ${3 - at!.round - (answered ? 1 : 0)} hearts left`}>
              Grump King
              {[0, 1, 2].map((n) => (
                <Heart key={n} className="h-6 w-6" fill={n < 3 - at!.round - (answered ? 1 : 0) ? "currentColor" : "none"} aria-hidden />
              ))}
            </p>
          )}
          <div className="flex items-center justify-center gap-3">
            <strong className={ask.type === "words" ? "hop-ask hop-ask-words" : "hop-ask"}>{p.ask}</strong>
            <SayButton text={p.say} label="Hear it" />
          </div>
          <p>{answered ? `Yes! ${p.yes}` : hint ? p.hint : stomp ? `Jump on the grump with the right ${what}${ask.type === "boss" ? " to hit him!" : "."}` : ask.type === "words" ? "Jump up and bump the right word." : ask.type === "boss" ? "Bump the right block to hit him!" : "Jump up and bump the right block."}</p>
        </div>
      )}
      {started && !won && ask?.type === "pops" && (
        <div className="hop-card" role="status">
          <div className="flex items-center justify-center gap-3">
            <strong className="hop-ask hop-ask-words">{ask.pops.ask}</strong>
            <SayButton text={ask.pops.say} label="Hear it" />
          </div>
          <p className="hop-words" aria-live="polite">
            {ask.pops.items.map((it, k) => (
              <span key={k} className={k < popped ? "is-heard" : "is-blank"}>
                {k < popped ? it : "\u00a0"}
              </span>
            ))}
          </p>
          <p>{hint ? ask.pops.hint : ask.pops.kind === "math" ? "Jump to pop the numbers in order." : "Listen. Then jump to pop the words in order."}</p>
        </div>
      )}
      {started && !won && ask?.type === "stones" && (
        <div className="hop-card" role="status">
          <div className="flex items-center justify-center gap-3">
            <strong className="hop-ask">{ask.stones.ask}</strong>
            <SayButton text={ask.stones.say} label="Hear it" />
          </div>
          <p>{hint ? ask.stones.hint : "Walk on the stones that fit. Jump over the rest."}</p>
        </div>
      )}
      {started && !won && ask?.type === "door" && <Password key={`door${at!.gate}`} phrase={ask.phrase} way={way} mayListen={mayListen} onOpen={opened} />}

      {started && !won && (
        <>
          <p className="hop-keys">Arrows move. Space jumps. Space twice jumps higher.</p>
          <div className="hop-move">
            <Pad dir="left" label="Go left" hold={hold}>
              <ArrowLeft className="h-9 w-9" strokeWidth={3} aria-hidden />
            </Pad>
            <Pad dir="right" label="Go right" hold={hold}>
              <ArrowRight className="h-9 w-9" strokeWidth={3} aria-hidden />
            </Pad>
          </div>
          <button type="button" className="hop-jump" aria-label="Jump" onPointerDown={() => game.current?.jump()}>
            <ArrowUp className="h-9 w-9" strokeWidth={3} aria-hidden />
            Jump
          </button>
        </>
      )}

      {started && !won && streak >= 2 && (
        <p key={`streak${streak}`} className="hop-streak" role="status">
          <Zap className="h-7 w-7" fill="currentColor" aria-hidden />
          {streak} in a row!
        </p>
      )}
      {ride && !won && (
        <p className="hop-ride" role="status">
          Hop on! Here is a ride.
        </p>
      )}
      {helping && !won && (
        <div className="hop-story" role="dialog" aria-label="Help for grown-ups">
          <div className="little-card p-5 sm:p-7">
            <h2 className="text-3xl sm:text-4xl">Help for grown-ups</h2>
            {ask ? (
              <>
                <p className="mt-3 text-xl">
                  <strong>The question:</strong> {ask.type === "door" ? `Read “${ask.phrase}” out loud.` : ask.type === "stones" ? `${ask.stones.ask}.` : ask.type === "pops" ? (ask.pops.kind === "math" ? `${ask.pops.ask}.` : `Build “${ask.pops.yes}”.`) : (p!.note ?? p!.ask)}
                </p>
                <p className="mt-2 text-xl">
                  <strong>How to help:</strong>{" "}
                  {ask.type === "door"
                    ? "Point to each word and sound it out together. The speaker button reads it. After two tries they can tap the words instead."
                    : ask.type === "words"
                      ? `${p!.hint} Read the three words together.`
                      : ask.type === "stones"
                        ? `${ask.stones.hint} Say the count out loud together, one stone at a time.`
                        : ask.type === "pops"
                          ? `${ask.pops.hint} Say each one out loud before they jump for it.`
                          : p!.hint}
                </p>
                {ask.type !== "door" && (
                  <button type="button" className="little-btn little-btn-plain mt-4" onClick={reveal}>
                    Show the answer
                  </button>
                )}
                {ask.type !== "door" && <p className="mt-2 text-base">The report will say this one had help.</p>}
              </>
            ) : (
              <p className="mt-3 text-xl">Nothing to solve right here. Just run and jump.</p>
            )}
            <p className="mt-4 text-lg">
              <strong>Moving:</strong> arrow keys or the on-screen arrows. Space or Jump to jump, twice to go higher. A fall loses nothing. Two falls in the same spot and a cloud carries them over.
            </p>
            <p className="mt-2 text-lg">Too hard or too easy? Change the grade on the level list.</p>
            <button type="button" className="little-btn little-btn-gold mt-5" autoFocus onClick={() => help(false)}>
              Back to the game
            </button>
          </div>
        </div>
      )}

      {won && (
        <div className="hop-done" role="status">
          <div className="little-card p-6 text-center sm:p-8">
            <p className="hop-kicker">
              Star cell {index + 1} of {LEVELS.length}
            </p>
            <h1 className="text-5xl sm:text-6xl">{onNext ? "You got it!" : "You saved the ship!"}</h1>
            {!onNext && <p className="mt-3 text-2xl">{STORY.end}</p>}
            <ul className="mt-4 flex flex-wrap justify-center gap-3 text-xl font-bold">
              <li className="hop-chip">
                <Star className="h-6 w-6 text-[#f2a30f]" fill="currentColor" aria-hidden /> {won.stars} of {total} stars
              </li>
              <li className="hop-chip">
                Math: {won.first} of {size.math} first try
              </li>
              <li className="hop-chip">
                Words: {won.vocab} of {size.words} first try
              </li>
              {won.best >= 2 && <li className="hop-chip">{won.best} in a row</li>}
            </ul>
            <div className="hop-word">
              <p>
                {found === word.length ? "You spelled the secret word!" : `You found ${found} of ${word.length} letters. The word was:`}
              </p>
              <div className="flex items-center justify-center gap-3">
                <strong>{word}</strong>
                <SayButton text={`${word}. ${word} means ${means}.`} label="Hear the word" />
              </div>
              <p>It means: {means}.</p>
            </div>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {onNext && (
                <button type="button" className="little-btn little-btn-gold" onClick={onNext}>
                  Next level
                </button>
              )}
              <button type="button" className="little-btn little-btn-plain" onClick={onAgain}>
                Play again
              </button>
              <button type="button" className="little-btn little-btn-plain" onClick={onLeave}>
                All levels
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* A door: read the password out loud, or hear it and tap its words */

export function Password({ phrase, way, mayListen, onOpen, pit = false }: { phrase: string; way: Way | null | undefined; mayListen: boolean; onOpen: (heard: number, of: number, help: number) => void; /** Zoom Crew uses the same card for its pit stop. */ pit?: boolean }) {
  const [it, pass] = pit ? ["pit crew", "pit pass"] : ["door", "password"];
  const words = useMemo(() => wordsOn(phrase), [phrase]);
  const canHear = !!way && (way !== "service" || mayListen);
  const [byTap, setByTap] = useState(false);
  const [tries, setTries] = useState(0);
  const [help, setHelp] = useState(0);
  const [placed, setPlaced] = useState(0);
  const [slip, setSlip] = useState(-1);
  const tiles = useMemo(() => shuffle(Math.random, words.map((w, i) => ({ text: bare(w.text), i }))), [words]);
  const [used, setUsed] = useState<number[]>([]);
  /** Sprig read it first, so saying it back isn't reading it alone. */
  const modeled = useRef(false);
  const noted = useRef(new Map<WordId, WordNote>());
  const opened = useRef(false);
  /** It's open: this card is done, whatever else is going on. */
  const [over, setOver] = useState(false);

  const told = useCallback(
    (got: boolean[], upTo: number, left: boolean, exact: boolean[]) => {
      const fair = gentle(got, phrase);
      const fresh = words.flatMap((w, i): [WordId, WordNote][] => {
        // A close word opens the door, but only a word heard exactly goes down as read right.
        const note: WordNote | null = exact[i] ? (modeled.current ? null : "right") : got[i] ? null : i < upTo && !fair[i] && !SMALL.has(w.sound) ? "miss" : null;
        const id = wordId("r", bare(w.text));
        const had = noted.current.get(id);
        if (!note || (had && (had !== "right" || note === "right"))) return [];
        noted.current.set(id, note);
        return [[id, note]];
      });
      noteWords(fresh);
      if (!left && !fair.every(Boolean)) setTries((n) => n + 1);
    },
    [words, phrase],
  );
  const ears = useListen(words, NO_NAMES, canHear ? way : null, told, true);
  const got = useMemo(() => gentle(ears.got, phrase), [ears.got, phrase]);
  const all = got.every(Boolean);
  const tapping = byTap || (way !== undefined && !canHear);
  useEffect(() => {
    if (!all || opened.current) return;
    opened.current = true;
    ears.stop();
    setOver(true);
    onOpen(ears.got.filter(Boolean).length, words.length, help);
  }, [all, help, onOpen, words, ears]);
  // It stopped by itself part way through, which it does when a reader goes slowly. Keep listening once, so they don't have to find the button again.
  const again = useRef(0);
  const quit = useRef(false);
  const { state: hearing, start: listen } = ears;
  useEffect(() => {
    if (hearing !== "done" || all || quit.current || again.current) return;
    again.current = 1;
    const soon = setTimeout(() => void listen(), 250);
    return () => clearTimeout(soon);
  }, [hearing, all, listen]);
  // With no microphone, the password is said and they find its words.
  useEffect(() => {
    if (tapping) say(phrase, true);
  }, [tapping, phrase]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Enter" && !tapping && ears.state !== "on" && (e.preventDefault(), void ears.start());
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [ears, tapping]);

  const tap = (t: { text: string; i: number }) => {
    if (t.text !== bare(words[placed].text)) {
      sfx.wrong();
      setSlip(t.i);
      return setTimeout(() => setSlip(-1), 350);
    }
    sfx.tick();
    setUsed([...used, t.i]);
    if (placed + 1 < words.length) return setPlaced(placed + 1);
    setPlaced(words.length);
    if (opened.current) return;
    opened.current = true;
    setOver(true);
    onOpen(0, 0, help);
  };
  const hear = () => {
    modeled.current = true;
    setHelp((h) => h + 1);
    quit.current = true;
    ears.stop();
    say(phrase, true);
  };

  if (way === undefined || over) return null;
  if (tapping)
    return (
      <div className="hop-card hop-door" role="group" aria-label={pit ? "Pit pass" : "Password door"}>
        <p className="hop-label">
          <Lock className="h-5 w-5" aria-hidden /> Listen. Then tap the words in order.
        </p>
        <p className="hop-words" aria-live="polite">
          {words.map((w, i) => (
            <span key={i} className={i < placed ? "is-heard" : "is-blank"}>
              {i < placed ? bare(w.text) : "\u00a0"}
            </span>
          ))}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {tiles.map((t) => (
            <button key={t.i} type="button" className="hop-tile" data-slip={slip === t.i} disabled={used.includes(t.i)} onClick={() => tap(t)}>
              {t.text}
            </button>
          ))}
          <button type="button" className="little-round" aria-label={`Hear the ${pass} again`} onClick={() => say(phrase, true)}>
            <Volume2 className="h-7 w-7" aria-hidden />
          </button>
        </div>
        {way === "service" && !mayListen && !byTap && <p className="hop-note">Want the {it} to listen? Ask your grown-up to switch it on.</p>}
      </div>
    );
  const on = ears.state === "on";
  return (
    <div className="hop-card hop-door" role="group" aria-label={pit ? "Pit pass" : "Password door"}>
      <p className="hop-label">
        <Lock className="h-5 w-5" aria-hidden /> Say the {pass}
      </p>
      <p className="hop-words">
        {words.map((w, i) => (
          <span key={i} className={got[i] ? "is-heard" : ears.state === "done" ? "is-missed" : undefined}>
            {bare(w.text)}
          </span>
        ))}
      </p>
      <div className="flex items-center justify-center gap-3">
        <button type="button" className="hop-mic" data-on={on} onClick={() => ((quit.current = on), on ? ears.finish() : ((again.current = 0), void ears.start()))}>
          <Mic className="h-7 w-7" aria-hidden />
          {on ? "I'm listening!" : ears.state === "getting" ? "Getting ready…" : tries ? "Try again" : "Read it out loud"}
        </button>
        <button type="button" className="little-round" aria-label={`Hear the ${pass}`} onClick={hear}>
          <Volume2 className="h-7 w-7" aria-hidden />
        </button>
      </div>
      <p className="hop-note" aria-live="polite">
        {ears.trouble ?? (ears.state === "done" && !all ? "Almost! Say the words that aren't green yet." : ears.state === "getting" ? `The ${it} is learning to listen. This can take a minute.` : "")}
      </p>
      {(tries >= 1 || ears.trouble) && (
        <button type="button" className="hop-swap" onClick={() => ((quit.current = true), ears.stop(), setByTap(true))}>
          Tap the words instead
        </button>
      )}
    </div>
  );
}

/** A button that moves the hero for as long as a finger is on it. */
function Pad({ dir, label, hold, children }: { dir: "left" | "right"; label: string; hold: (dir: "left" | "right", on: boolean) => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        hold(dir, true);
      }}
      onPointerUp={() => hold(dir, false)}
      onPointerCancel={() => hold(dir, false)}
      onLostPointerCapture={() => hold(dir, false)}
    >
      {children}
    </button>
  );
}
