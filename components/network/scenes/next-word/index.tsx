"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Dices, Play, RotateCcw, Search, Timer, Undo2 } from "lucide-react";
import { PanelText, SceneButton, SceneFrame, SceneLoading, useSceneView, wallClock, type SceneTask } from "../shared";
import type { SceneProps } from "../theme";
import {
  FIRST_SEED,
  PROMPTS,
  challengeRound,
  creativityName,
  shape,
  weightedPick,
  type Candidate,
  type Prompt,
  type Shaped,
} from "./model";
import { ChallengeBoard, NextWordFlat, SentenceCard } from "./view-flat";
import { COPY } from "./copy";

const NextWord3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

export interface Placed {
  word: string;
  by: "you" | "auto";
}

export interface NextWordViewProps {
  prompt: Prompt;
  words: Placed[];
  /** The candidates for the next word, or empty when the answer is done. */
  options: Candidate[];
  shaped: Shaped;
  finished: boolean;
  palette: SceneProps["palette"];
  brand: SceneProps["brand"];
  reducedMotion: boolean;
  onPick: (index: number) => void;
  /** Take the answer back to just before this word (tap a word block in 3D). */
  onTrim?: (index: number) => void;
}

type Phase = "ready" | "running" | "won" | "lost";

const HIGH = 1.5;
/** Seconds each wrong check adds to the challenge time. */
const WRONG_CHECK_SECONDS = 10;
/** This many wrong checks ends the run. */
const MAX_WRONG_CHECKS = 3;
const NONE: Candidate[] = [];

export default function NextWordScene({ brand, palette, config, onEvent }: SceneProps) {
  const challenge = config?.challenge === true;
  const rawLimit = config?.timeLimit;
  const timeLimit = typeof rawLimit === "number" && rawLimit > 0 ? Math.round(rawLimit) : 60;
  const rawPrompt = config?.prompt;
  const startId = typeof rawPrompt === "string" && PROMPTS.some((p) => p.id === rawPrompt) ? rawPrompt : PROMPTS[0].id;
  const { view, setView, support } = useSceneView();

  const [promptId, setPromptId] = useState<string>(startId);
  const [words, setWords] = useState<(Placed & { node: string; index: number })[]>([]);
  const [temperature, setTemperature] = useState(1);
  const [seed, setSeed] = useState(FIRST_SEED);
  const [autoCount, setAutoCount] = useState(0);
  const [checked, setChecked] = useState(false);
  const [done, setDone] = useState<Record<string, boolean>>({});

  const prompt = PROMPTS.find((p) => p.id === promptId) ?? PROMPTS[0];
  const last = words[words.length - 1];
  const nodeId = last ? prompt.nodes[last.node][last.index].next : prompt.start;
  const finished = !!last && !nodeId;
  const options = nodeId ? prompt.nodes[nodeId] : NONE;
  const shaped = shape(options, temperature);
  const lastCandidate = last ? prompt.nodes[last.node][last.index] : null;

  // Challenge
  const [round, setRound] = useState(0);
  const statements = useMemo(() => challengeRound(round), [round]);
  const [marks, setMarks] = useState<Record<string, boolean>>({});
  const [phase, setPhase] = useState<Phase>("ready");
  const [startedAt, setStartedAt] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [misses, setMisses] = useState<number | null>(null);
  const [wrongChecks, setWrongChecks] = useState(0);
  // Wrong checks cost time, so guessing at the marks isn't free.
  const penalty = wrongChecks * WRONG_CHECK_SECONDS;
  // Time used: the clock plus the penalty. This is what's reported and what runs out.
  const used = elapsed + penalty;

  useEffect(() => {
    if (phase !== "running") return;
    const timer = setInterval(() => {
      const s = Math.floor((wallClock() - startedAt) / 1000);
      setElapsed(s);
      if (s + penalty >= timeLimit) setPhase("lost");
    }, 500);
    return () => clearInterval(timer);
  }, [phase, startedAt, timeLimit, penalty]);

  const mark = (id: string) => {
    if (done[id]) return;
    setDone((d) => ({ ...d, [id]: true }));
    onEvent?.({ type: "task", id });
  };

  const place = (index: number, by: "you" | "auto") => {
    if (!nodeId || !options[index]) return;
    const next = [...words, { word: options[index].word, by, node: nodeId, index }];
    setWords(next);
    setChecked(false);
    const ended = !options[index].next;
    if (ended && next.every((w) => w.by === "you")) mark("build");
  };

  const pick = (index: number) => place(index, "you");

  const letItChoose = () => {
    if (!nodeId) return;
    const result = weightedPick(shaped.named, seed);
    setSeed(result.seed);
    const count = autoCount + 1;
    setAutoCount(count);
    if (count >= 3) mark("auto");
    place(result.index, "auto");
  };

  const undo = () => {
    setWords((w) => w.slice(0, -1));
    setChecked(false);
  };

  /** Tap a word to take the answer back to just before it, and choose again. */
  const trimTo = (index: number) => {
    setWords((w) => w.slice(0, Math.max(0, index)));
    setChecked(false);
  };

  const restart = () => {
    setWords([]);
    setChecked(false);
  };

  const choosePrompt = (id: string) => {
    setPromptId(id);
    setWords([]);
    setChecked(false);
  };

  const changeTemperature = (t: number) => {
    setTemperature(t);
    if (t >= HIGH) mark("creative");
  };

  const check = () => {
    setChecked(true);
    if (lastCandidate?.verdict === "wrong") mark("wrong");
  };

  // Challenge handlers
  const startChallenge = () => {
    setRound((r) => r + 1);
    setMarks({});
    setMisses(null);
    setWrongChecks(0);
    setStartedAt(wallClock());
    setElapsed(0);
    setPhase("running");
  };

  const toggleMark = (id: string) => {
    if (phase !== "running") return;
    setMarks((m) => ({ ...m, [id]: !m[id] }));
    setMisses(null);
  };

  const submit = () => {
    if (phase !== "running") return;
    const clock = Math.floor((wallClock() - startedAt) / 1000);
    setElapsed(clock);
    const wrongCount = statements.filter((s) => !!marks[s.id] !== s.wrong).length;
    if (wrongCount === 0) {
      setPhase("won");
      onEvent?.({ type: "challenge-complete", seconds: Math.max(1, clock + penalty) });
      return;
    }
    // A wrong check costs time, and the third one ends the run.
    const count = wrongChecks + 1;
    setWrongChecks(count);
    setMisses(wrongCount);
    if (count >= MAX_WRONG_CHECKS || clock + count * WRONG_CHECK_SECONDS >= timeLimit) setPhase("lost");
  };

  /* --------------------------------------------------------------------- */

  if (challenge) {
    const C = COPY.challenge;
    const left = Math.max(0, timeLimit - used);
    const struckOut = wrongChecks >= MAX_WRONG_CHECKS;
    let panel: React.ReactNode;
    if (phase === "ready") {
      panel = (
        <PanelText palette={palette} title={C.readyTitle}>
          <p>{C.readyIntro(timeLimit)}</p>
          <p>{C.readyPoint}</p>
          <p>{C.readyRules(WRONG_CHECK_SECONDS, MAX_WRONG_CHECKS)}</p>
          <div className="pt-2">
            <SceneButton palette={palette} tone="primary" onClick={startChallenge}>
              <Play className="h-4 w-4" aria-hidden />
              {C.start}
            </SceneButton>
          </div>
        </PanelText>
      );
    } else if (phase === "running") {
      panel = (
        <PanelText palette={palette} title={C.runningTitle}>
          <p className="flex items-center gap-2 text-2xl font-bold tabular-nums" style={{ color: left <= 10 ? palette.danger : palette.signal }}>
            <Timer className="h-5 w-5" aria-hidden />
            {C.left(left)}
          </p>
          <p>{C.howTo}</p>
          {misses !== null && <p style={{ color: palette.danger }}>{C.misses(misses)}</p>}
          {wrongChecks > 0 && (
            <p>
              <span className="font-semibold tabular-nums" style={{ color: palette.danger }}>
                {C.penaltyAmount(penalty)}
              </span>{" "}
              {C.penaltyFor(wrongChecks)}{" "}
              {MAX_WRONG_CHECKS - wrongChecks === 1 ? C.oneMore : C.endsRun(MAX_WRONG_CHECKS)}
            </p>
          )}
        </PanelText>
      );
    } else if (phase === "won") {
      panel = (
        <PanelText palette={palette} title={C.wonTitle(Math.max(1, used))}>
          {wrongChecks > 0 && <p>{C.wonPenalty(penalty, wrongChecks)}</p>}
          <p>{C.wonWhy}</p>
          <p>{C.wonCheck}</p>
          <div className="pt-1">
            <SceneButton palette={palette} onClick={startChallenge}>
              <RotateCcw className="h-4 w-4" aria-hidden />
              {C.again}
            </SceneButton>
          </div>
        </PanelText>
      );
    } else {
      panel = (
        <PanelText palette={palette} title={struckOut ? C.struckTitle(MAX_WRONG_CHECKS) : C.timeTitle}>
          {struckOut && <p>{C.struckWhy}</p>}
          <p>{C.lostWhy}</p>
          <div className="pt-1">
            <SceneButton palette={palette} tone="primary" onClick={startChallenge}>
              <RotateCcw className="h-4 w-4" aria-hidden />
              {C.tryAgain}
            </SceneButton>
          </div>
        </PanelText>
      );
    }
    return (
      <SceneFrame
        brand={brand}
        palette={palette}
        title={COPY.title.challenge}
        view={view}
        onViewChange={setView}
        canUse3D={support.webgl}
        panel={panel}
        tasks={[]}
        height="auto"
      >
        <ChallengeBoard
          statements={statements}
          marks={marks}
          phase={phase}
          wrongChecks={wrongChecks}
          maxWrongChecks={MAX_WRONG_CHECKS}
          penalty={penalty}
          palette={palette}
          onToggle={toggleMark}
          onSubmit={submit}
        />
      </SceneFrame>
    );
  }

  /* --------------------------------------------------------------------- */

  const P = COPY.panel;
  const creativity = creativityName(temperature);
  const topWord = options.length ? options.reduce((a, b) => (b.p > a.p ? b : a)) : null;

  let panel: React.ReactNode;
  if (finished && checked && prompt.check && lastCandidate) {
    const wrong = lastCandidate.verdict === "wrong";
    panel = (
      <PanelText palette={palette} title={wrong ? P.wrongTitle : P.rightTitle}>
        <p style={{ color: palette.text }}>{prompt.check.fact}</p>
        {wrong ? (
          <>
            <p>{prompt.check.why}</p>
            <p>{P.wrongWhy}</p>
          </>
        ) : (
          <p>{P.rightWhy}</p>
        )}
        <p>{P.where(prompt.check.where)}</p>
        {prompt.check.caveat && <p>{prompt.check.caveat}</p>}
      </PanelText>
    );
  } else if (finished && checked) {
    panel = (
      <PanelText palette={palette} title={P.checkedTitle}>
        <p>{prompt.note}</p>
      </PanelText>
    );
  } else if (finished) {
    panel = (
      <PanelText palette={palette} title={P.doneTitle}>
        <p>{P.done}</p>
        <div className="pt-1">
          <SceneButton palette={palette} tone="primary" onClick={check}>
            <Search className="h-4 w-4" aria-hidden />
            {P.checkSource}
          </SceneButton>
        </div>
      </PanelText>
    );
  } else if (last && lastCandidate) {
    const shown = last.by === "auto";
    panel = (
      <PanelText palette={palette} title={shown ? P.pickedByIt(last.word) : P.pickedByYou(last.word)}>
        <p>{shown ? P.dice : P.youPicked(last.word)}</p>
        {creativity === "High" && <p>{P.stepHigh}</p>}
        {creativity === "Low" && topWord && <p>{P.stepLow(topWord.word)}</p>}
      </PanelText>
    );
  } else {
    panel = (
      <PanelText palette={palette} title={P.introTitle}>
        <p>{P.intro}</p>
        <p>{P.introHow}</p>
        {creativity === "High" && <p>{P.introHigh}</p>}
        {creativity === "Low" && <p>{P.introLow}</p>}
      </PanelText>
    );
  }

  const tasks: SceneTask[] = [
    { id: "build", label: COPY.tasks.build, done: !!done.build },
    { id: "auto", label: COPY.tasks.auto, done: !!done.auto },
    { id: "wrong", label: COPY.tasks.wrong, done: !!done.wrong },
    { id: "creative", label: COPY.tasks.creative, done: !!done.creative },
  ];

  const toolbar = (
    <>
      {PROMPTS.map((p) => (
        <SceneButton key={p.id} palette={palette} active={p.id === prompt.id} aria-pressed={p.id === prompt.id} onClick={() => choosePrompt(p.id)}>
          {p.label}
        </SceneButton>
      ))}
      <label className="flex items-center gap-2 text-sm" style={{ color: palette.muted }}>
        <span>{COPY.toolbar.creativity}</span>
        <input
          type="range"
          min={0.1}
          max={2}
          step={0.1}
          value={temperature}
          onChange={(e) => changeTemperature(Number(e.target.value))}
          aria-valuetext={COPY.toolbar.creativityValue(creativityName(temperature), temperature)}
          className="w-28"
          style={{ accentColor: palette.signal }}
        />
        <span className="w-14 tabular-nums" style={{ color: palette.text }}>
          {creativity}
        </span>
      </label>
      <span className="ml-auto flex flex-wrap gap-2">
        <SceneButton palette={palette} onClick={undo} disabled={!words.length}>
          <Undo2 className="h-4 w-4" aria-hidden />
          {COPY.toolbar.undo}
        </SceneButton>
        <SceneButton palette={palette} onClick={restart} disabled={!words.length}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          {COPY.toolbar.restart}
        </SceneButton>
        <SceneButton palette={palette} tone="primary" onClick={letItChoose} disabled={finished}>
          <Dices className="h-4 w-4" aria-hidden />
          {COPY.toolbar.letItChoose}
        </SceneButton>
      </span>
    </>
  );

  const viewProps: NextWordViewProps = {
    prompt,
    words,
    options,
    shaped,
    finished,
    palette,
    brand,
    reducedMotion: support.reducedMotion,
    onPick: pick,
    onTrim: challenge ? undefined : trimTo,
  };

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title={COPY.title.explore}
      view={view}
      onViewChange={setView}
      canUse3D={support.webgl}
      toolbar={toolbar}
      panel={panel}
      tasks={tasks}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? (
        <SceneLoading />
      ) : view === "3d" ? (
        <>
          <NextWord3D {...viewProps} />
          <div className="pointer-events-none absolute left-2 top-2 w-[min(320px,calc(100%-16px))] sm:left-3 sm:top-3">
            <div className="rounded-xl border px-3 py-2.5 backdrop-blur-md" style={{ borderColor: palette.line, background: "rgba(0,0,0,0.55)" }}>
              <SentenceCard {...viewProps} compact />
            </div>
          </div>
        </>
      ) : (
        <NextWordFlat {...viewProps} />
      )}
    </SceneFrame>
  );
}
