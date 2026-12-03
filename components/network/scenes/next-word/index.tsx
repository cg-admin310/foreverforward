"use client";

import { useEffect, useId, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Check, Dices, Play, RotateCcw, Search, Timer, Undo2, X } from "lucide-react";
import { BOSS_PAR_SECONDS } from "@/lib/network/game";
import {
  PanelText,
  PredictCard,
  SceneButton,
  SceneFrame,
  SceneLoading,
  predictionProof,
  useSceneView,
  wallClock,
  type SceneTask,
} from "../shared";
import type { SceneProps } from "../theme";
import {
  FIRST_SEED,
  MIN_TEMPERATURE,
  PROMPTS,
  bare,
  challengeRound,
  creativityName,
  shape,
  topCandidate,
  weightedPick,
  type Candidate,
  type Prompt,
  type Shaped,
} from "./model";
import { ChallengeBoard, NextWordFlat, SentenceCard } from "./view-flat";
import { COPY, asClock } from "./copy";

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

/**
 * Seconds on the challenge clock, unless the step sets its own. Longer than
 * the speed-bonus par (BOSS_PAR_SECONDS), so a clear doesn't earn the bonus
 * just by finishing.
 */
const DEFAULT_TIME_LIMIT = 120;
/** Seconds each wrong check adds to the challenge time. */
const WRONG_CHECK_SECONDS = 10;
/** This many wrong checks ends the run. */
const MAX_WRONG_CHECKS = 3;
/** The server gives no speed bonus for a time shorter than this, so a quick clear is reported as this long. */
const MIN_REPORT_SECONDS = 5;
const NONE: Candidate[] = [];

/** An answer as one line of text, for the proof lines. */
const sentenceOf = (words: Placed[]) => words.map((w) => w.word).join(" ");
/** The prompt with a fact in it: the guided first task happens there. */
const FACT_PROMPT = PROMPTS.find((p) => p.check) ?? PROMPTS[0];

export default function NextWordScene({ brand, palette, config, onEvent }: SceneProps) {
  const challenge = config?.challenge === true;
  const rawLimit = config?.timeLimit;
  const timeLimit = typeof rawLimit === "number" && rawLimit > 0 ? Math.round(rawLimit) : DEFAULT_TIME_LIMIT;
  const rawPrompt = config?.prompt;
  const startId = typeof rawPrompt === "string" && PROMPTS.some((p) => p.id === rawPrompt) ? rawPrompt : PROMPTS[0].id;
  const { view, setView, support } = useSceneView();
  const noteId = useId();

  const [promptId, setPromptId] = useState<string>(startId);
  const [words, setWords] = useState<(Placed & { node: string; index: number })[]>([]);
  const [temperature, setTemperature] = useState(1);
  const [seed, setSeed] = useState(FIRST_SEED);
  const [checked, setChecked] = useState(false);
  // What the learner said about a finished answer that states a fact, before the source was shown.
  const [judged, setJudged] = useState<"true" | "wrong" | null>(null);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [proofs, setProofs] = useState<Record<string, string>>({});
  // The learner's guess about turning creativity up, made before it chooses on High.
  const [guess, setGuess] = useState<string | null>(null);

  const prompt = PROMPTS.find((p) => p.id === promptId) ?? PROMPTS[0];
  const last = words[words.length - 1];
  const nodeId = last ? prompt.nodes[last.node][last.index].next : prompt.start;
  const finished = !!last && !nodeId;
  const options = nodeId ? prompt.nodes[nodeId] : NONE;
  const shaped = shape(options, temperature);
  const lastOptions = last ? prompt.nodes[last.node] : NONE;
  const lastCandidate = last ? lastOptions[last.index] : null;

  // Challenge
  const [round, setRound] = useState(0);
  const statements = useMemo(() => challengeRound(round), [round]);
  const [marks, setMarks] = useState<Record<string, boolean>>({});
  const [phase, setPhase] = useState<Phase>("ready");
  const [startedAt, setStartedAt] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [misses, setMisses] = useState<number | null>(null);
  const [wrongChecks, setWrongChecks] = useState(0);
  // The speed bonus is decided on the first clear, so the par isn't shown on a rerun after a win.
  const [clearedOnce, setClearedOnce] = useState(false);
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

  const mark = (id: string, proof: string) => {
    if (challenge || done[id]) return;
    setDone((d) => ({ ...d, [id]: true }));
    setProofs((p) => ({ ...p, [id]: proof }));
    onEvent?.({ type: "task", id });
  };

  /** Any change to the answer clears what was said about the old one. */
  const unchecked = () => {
    setChecked(false);
    setJudged(null);
  };

  const place = (index: number, by: "you" | "auto") => {
    if (!nodeId || !options[index]) return;
    const next = [...words, { word: options[index].word, by, node: nodeId, index }];
    setWords(next);
    unchecked();
    const ended = !options[index].next;
    if (ended && next.every((w) => w.by === "you")) mark("build", COPY.proofs.build(sentenceOf(next), next.length));
  };

  const pick = (index: number) => place(index, "you");

  // Letting it choose on High is the reveal for the prediction, so it waits for a guess.
  const high = creativityName(temperature) === "High";
  const held = high && !guess;

  const letItChoose = () => {
    if (!nodeId || held) return;
    // The same odds the bars show.
    const result = weightedPick(shaped.named, seed);
    setSeed(result.seed);
    const top = topCandidate(options);
    const picked = options[result.index];
    if (high && top && picked && picked !== top) {
      const said = predictionProof(COPY.predict.options, guess, COPY.predict.answer);
      mark("creative", [COPY.proofs.creative(picked.word, top.word), said].filter(Boolean).join(" "));
    }
    place(result.index, "auto");
  };

  const undo = () => {
    setWords((w) => w.slice(0, -1));
    unchecked();
  };

  /** Tap a word to take the answer back to just before it, and choose again. */
  const trimTo = (index: number) => {
    setWords((w) => w.slice(0, Math.max(0, index)));
    unchecked();
  };

  const restart = () => {
    setWords([]);
    unchecked();
  };

  const choosePrompt = (id: string) => {
    setPromptId(id);
    setWords([]);
    unchecked();
  };

  const changeTemperature = (t: number) => setTemperature(t);

  /** For answers with nothing to fact-check. */
  const check = () => setChecked(true);

  /**
   * For answers that state a fact: the learner says whether it's true, then
   * the source is shown. The task ticks only when the chatbot's answer was
   * wrong and the learner called it wrong before seeing the source.
   */
  const judge = (call: "true" | "wrong") => {
    if (!finished || judged) return;
    setJudged(call);
    setChecked(true);
    if (lastCandidate?.verdict === "wrong" && call === "wrong") mark("wrong", COPY.proofs.wrong(sentenceOf(words)));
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
    const ticked = Math.floor((wallClock() - startedAt) / 1000);
    setElapsed(ticked);
    const wrongCount = statements.filter((s) => !!marks[s.id] !== s.wrong).length;
    if (wrongCount === 0) {
      setPhase("won");
      setClearedOnce(true);
      onEvent?.({ type: "challenge-complete", seconds: Math.max(MIN_REPORT_SECONDS, ticked + penalty) });
      return;
    }
    // A wrong check costs time, and the third one ends the run.
    const count = wrongChecks + 1;
    setWrongChecks(count);
    setMisses(wrongCount);
    if (count >= MAX_WRONG_CHECKS || ticked + count * WRONG_CHECK_SECONDS >= timeLimit) setPhase("lost");
  };

  /* --------------------------------------------------------------------- */

  if (challenge) {
    const C = COPY.challenge;
    const left = Math.max(0, timeLimit - used);
    // Time left to finish inside the speed-bonus par.
    const bonusLeft = BOSS_PAR_SECONDS - used;
    const struckOut = wrongChecks >= MAX_WRONG_CHECKS;
    let panel: React.ReactNode;
    if (phase === "ready") {
      panel = (
        <PanelText palette={palette} title={C.readyTitle}>
          <p>{C.readyIntro(asClock(timeLimit))}</p>
          <p>{C.readyPoint}</p>
          <p>{C.readyRules(WRONG_CHECK_SECONDS, MAX_WRONG_CHECKS)}</p>
          {!clearedOnce && <p>{C.readyPar(asClock(BOSS_PAR_SECONDS))}</p>}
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
            {C.left(asClock(left))}
          </p>
          {!clearedOnce && (
            <p className="text-sm">
              {bonusLeft >= 0 ? (
                <>
                  {C.par(asClock(BOSS_PAR_SECONDS))}:{" "}
                  <span className="font-semibold tabular-nums" style={{ color: palette.text }}>
                    {C.parToGo(asClock(bonusLeft))}
                  </span>
                </>
              ) : (
                C.parGone
              )}
            </p>
          )}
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
  const topWord = topCandidate(options);
  // The guided first task: still to do, and this is the prompt it happens on.
  const guiding = !done.wrong && !!prompt.check;

  let panel: React.ReactNode;
  if (finished && checked && prompt.check && lastCandidate) {
    const wrong = lastCandidate.verdict === "wrong";
    const caught = wrong && judged === "wrong";
    const likely = topCandidate(lastOptions);
    const truth = lastOptions.find((o) => o.verdict === "right");
    const title = wrong ? (caught ? P.caughtTitle : P.wrongTitle) : judged === "wrong" ? P.rightDoubtedTitle : P.rightTitle;
    panel = (
      <PanelText palette={palette} title={title}>
        {wrong && judged === "true" && <p style={{ color: palette.danger }}>{P.youSaidTrue}</p>}
        {!wrong && judged === "wrong" && <p style={{ color: palette.danger }}>{P.youSaidWrong}</p>}
        <p style={{ color: palette.text }}>{prompt.check.fact}</p>
        {wrong ? (
          <>
            <p>
              {likely && truth && likely.word === lastCandidate.word
                ? P.likelyNotTrue(bare(likely.word), bare(truth.word))
                : P.notTrue}
            </p>
            <p>{prompt.check.why}</p>
            <p>{P.wrongWhy}</p>
            {!done.wrong && !caught && <p style={{ color: palette.text }}>{P.tryAgain}</p>}
          </>
        ) : (
          <>
            <p>{P.rightWhy}</p>
            {!done.wrong && <p style={{ color: palette.text }}>{P.tryLow}</p>}
          </>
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
  } else if (finished && prompt.check) {
    // An answer that states a fact: the learner calls it before the source is shown.
    panel = (
      <PanelText palette={palette} title={P.doneTitle}>
        <p>{P.done}</p>
        <p className="font-semibold" style={{ color: palette.text }}>
          {P.judgeAsk}
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <SceneButton palette={palette} onClick={() => judge("true")}>
            <Check className="h-4 w-4" aria-hidden />
            {P.judgeTrue}
          </SceneButton>
          <SceneButton palette={palette} onClick={() => judge("wrong")}>
            <X className="h-4 w-4" aria-hidden />
            {P.judgeWrong}
          </SceneButton>
        </div>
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
        {creativity === "Low" && topWord && <p>{P.stepLow(bare(topWord.word))}</p>}
        {guiding && shown && <p style={{ color: palette.text }}>{P.guideKeepGoing}</p>}
      </PanelText>
    );
  } else {
    panel = (
      <PanelText palette={palette} title={P.introTitle}>
        <p>{P.intro}</p>
        {guiding ? (
          <div>
            <p className="font-semibold" style={{ color: palette.text }}>
              {P.guideTitle}
            </p>
            <ol className="list-decimal space-y-0.5 pl-5">
              <li style={temperature <= MIN_TEMPERATURE ? { color: palette.ok } : undefined}>{P.guideDown}</li>
              <li>{P.guideChoose}</li>
              <li>{P.guideJudge}</li>
            </ol>
          </div>
        ) : (
          <p>{P.introHow}</p>
        )}
        {!done.wrong && !prompt.check && <p>{P.guideElsewhere(FACT_PROMPT.label)}</p>}
        {creativity === "High" && <p>{P.introHigh}</p>}
        {creativity === "Low" && <p>{P.introLow}</p>}
      </PanelText>
    );
  }

  const task = (id: string, label: string): SceneTask => ({ id, label, done: !!done[id], proof: proofs[id] });
  const tasks: SceneTask[] = [
    task("wrong", COPY.tasks.wrong(FACT_PROMPT.label)),
    task("build", COPY.tasks.build),
    task("creative", COPY.tasks.creative),
  ];

  const toolbar = (
    <>
      {PROMPTS.map((p) => (
        <SceneButton key={p.id} palette={palette} active={p.id === prompt.id} aria-pressed={p.id === prompt.id} onClick={() => choosePrompt(p.id)}>
          {p.label}
        </SceneButton>
      ))}
      <div className="flex flex-col gap-0.5">
        <label className="flex items-center gap-2 text-sm" style={{ color: palette.muted }}>
          <span>{COPY.toolbar.creativity}</span>
          <input
            type="range"
            min={MIN_TEMPERATURE}
            max={2}
            step={0.1}
            value={temperature}
            onChange={(e) => changeTemperature(Number(e.target.value))}
            aria-valuetext={COPY.toolbar.creativityValue(creativityName(temperature), temperature)}
            aria-describedby={noteId}
            className="w-28"
            style={{ accentColor: palette.signal }}
          />
          <span className="w-14 tabular-nums" style={{ color: palette.text }}>
            {creativity}
          </span>
        </label>
        <span id={noteId} className="text-xs" style={{ color: palette.muted }}>
          {COPY.toolbar.creativityNote}
        </span>
      </div>
      <span className="ml-auto flex flex-wrap gap-2">
        <SceneButton palette={palette} onClick={undo} disabled={!words.length}>
          <Undo2 className="h-4 w-4" aria-hidden />
          {COPY.toolbar.undo}
        </SceneButton>
        <SceneButton palette={palette} onClick={restart} disabled={!words.length}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          {COPY.toolbar.restart}
        </SceneButton>
        <SceneButton
          palette={palette}
          tone="primary"
          onClick={letItChoose}
          disabled={finished || held}
          title={held && !finished ? COPY.toolbar.predictFirst : undefined}
        >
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
    onTrim: trimTo,
  };

  // In 3D the question and the answer so far sit at the top of the side panel,
  // where their word buttons can be pressed and nothing on the stage is covered.
  // (The Diagram view shows the same card above its bars.)
  // The prediction sits at the top, and stays with the answer once it has
  // passed over the top word on High.
  const predict = (
    <PredictCard
      palette={palette}
      question={COPY.predict.question}
      options={COPY.predict.options}
      picked={guess}
      onPick={setGuess}
      answer={done.creative ? COPY.predict.answer : null}
      explain={COPY.predict.explain}
    />
  );
  const sidePanel =
    support.ready && view === "3d" ? (
      <>
        {predict}
        <div className="rounded-xl border px-3 py-2.5" style={{ borderColor: palette.line, background: palette.bg }}>
          <SentenceCard {...viewProps} compact />
          {!finished && (
            <p className="mt-2 text-xs" style={{ color: palette.muted }}>
              {COPY.bars.exampleMore}
            </p>
          )}
        </div>
        {panel}
      </>
    ) : (
      <>
        {predict}
        {panel}
      </>
    );

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title={COPY.title.explore}
      view={view}
      onViewChange={setView}
      canUse3D={support.webgl}
      toolbar={toolbar}
      panel={sidePanel}
      tasks={tasks}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? <SceneLoading /> : view === "3d" ? <NextWord3D {...viewProps} /> : <NextWordFlat {...viewProps} />}
    </SceneFrame>
  );
}
