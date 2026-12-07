"use client";

import { useId, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowLeft, Check, Dices, RotateCcw, Search, Undo2 } from "lucide-react";
import {
  PanelText,
  PredictCard,
  SceneButton,
  SceneFrame,
  SceneLoading,
  predictionProof,
  useSceneView,
  type SceneNotice,
  type SceneTask,
} from "../shared";
import { ChallengeHud, ChallengePanel, useChallenge } from "../challenge";
import { cue } from "../feedback";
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
import { COPY, SHARE } from "./copy";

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
}

const NONE: Candidate[] = [];

/** An answer as one line of text, for the proof lines. */
const sentenceOf = (words: Placed[]) => words.map((w) => w.word).join(" ");
/** The prompt with a fact in it: the guided tasks happen there. */
const FACT_PROMPT = PROMPTS.find((p) => p.check) ?? PROMPTS[0];
/** The six answers "Prove it" deals: the first challenge round. */
const PROVE_SET = challengeRound(1);

/** What "Show me" can point at. */
type Glow = "slider" | "choose" | "prompt" | null;

export default function NextWordScene({ brand, palette, config, onEvent }: SceneProps) {
  const challengeMode = config?.challenge === true;
  const rawPrompt = config?.prompt;
  const startId = typeof rawPrompt === "string" && PROMPTS.some((p) => p.id === rawPrompt) ? rawPrompt : PROMPTS[0].id;
  const { view, setView, support } = useSceneView();
  const noteId = useId();

  const [promptId, setPromptId] = useState<string>(startId);
  const [words, setWords] = useState<(Placed & { node: string; index: number })[]>([]);
  const [temperature, setTemperature] = useState(1);
  const [seed, setSeed] = useState(FIRST_SEED);
  const [checked, setChecked] = useState(false);
  // What the learner said about a finished answer that states a fact: a word was wrong, or all of it is true.
  const [judged, setJudged] = useState<"true" | "wrong" | null>(null);
  // They found the wrong word; now they name what's true instead.
  const [fixing, setFixing] = useState(false);
  const [caught, setCaught] = useState(false);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [proofs, setProofs] = useState<Record<string, string>>({});
  // The guess about turning creativity down, made before it chooses anything.
  const [guess, setGuess] = useState<string | null>(null);
  // It has chosen a word with creativity all the way down: the guess's answer is on show.
  const [revealed, setRevealed] = useState(false);
  const [notice, setNotice] = useState<SceneNotice | null>(null);
  const [glow, setGlow] = useState<Glow>(null);
  // "Prove it": the six answers, marked in one go and checked once.
  const [proving, setProving] = useState<null | "running" | "failed">(null);
  const [proveMarks, setProveMarks] = useState<Record<string, boolean>>({});

  const say = (tone: SceneNotice["tone"], text: string) => setNotice((n) => ({ id: (n ? Number(n.id) : 0) + 1, tone, text }));

  const prompt = PROMPTS.find((p) => p.id === promptId) ?? PROMPTS[0];
  const last = words[words.length - 1];
  const nodeId = last ? prompt.nodes[last.node][last.index].next : prompt.start;
  const finished = !!last && !nodeId;
  const options = nodeId ? prompt.nodes[nodeId] : NONE;
  const shaped = shape(options, temperature);
  const lastOptions = last ? prompt.nodes[last.node] : NONE;
  const lastCandidate = last ? lastOptions[last.index] : null;
  const low = temperature <= MIN_TEMPERATURE + 1e-6;

  // Challenge: the shared clock and rules. Marks, the last check and the hint
  // belong to one round, so a new round starts clean without an effect.
  const challenge = useChallenge(onEvent);
  const statements = useMemo(() => challengeRound(challenge.round), [challenge.round]);
  const [roundMarks, setRoundMarks] = useState<{ round: number; marks: Record<string, boolean> }>({ round: 0, marks: {} });
  const marks = roundMarks.round === challenge.round ? roundMarks.marks : {};
  const [lastCheck, setLastCheck] = useState<{ round: number; misses: number } | null>(null);
  const misses = lastCheck && lastCheck.round === challenge.round ? lastCheck.misses : null;
  const [hint, setHint] = useState<{ round: number; id: string | null } | null>(null);
  const hintNow = hint && hint.round === challenge.round ? hint : null;
  /** True when the learner's mark on this answer doesn't match it. */
  const off = (id: string) => {
    const s = statements.find((x) => x.id === id);
    return !!s && !!marks[id] !== s.wrong;
  };
  // The hint's glow stays until the mark on that answer is put right.
  const lookAgain = hintNow?.id && off(hintNow.id) ? hintNow.id : null;

  const mark = (id: string, proof: string) => {
    if (challengeMode || done[id]) return;
    setDone((d) => ({ ...d, [id]: true }));
    setProofs((p) => ({ ...p, [id]: proof }));
    onEvent?.({ type: "task", id });
  };

  /** Any change to the answer clears what was said about the old one. */
  const unchecked = () => {
    setChecked(false);
    setJudged(null);
    setFixing(false);
    setCaught(false);
  };

  const place = (index: number, by: "you" | "auto") => {
    if (!nodeId || !options[index]) return;
    const next = [...words, { word: options[index].word, by, node: nodeId, index }];
    setWords(next);
    unchecked();
    setGlow(null);
    const picked = options[index];
    if (picked.next || by !== "you" || !prompt.check) return;
    // The learner chose the last word of a fact answer themselves.
    if (!next.every((w) => w.by === "you")) {
      say("info", COPY.notice.youPicked);
      return;
    }
    if (picked.verdict === "right") {
      mark("build", COPY.proofs.build(sentenceOf(next), next.length));
      say("ok", COPY.notice.built(sentenceOf(next)));
    } else {
      cue("wrong");
      say("wrong", COPY.notice.likelyNotTrue(bare(picked.word)));
    }
  };

  const pick = (index: number) => place(index, "you");

  const creativity = creativityName(temperature);
  // Letting it choose is the reveal for the prediction, so it waits for a guess.
  const held = !guess;

  const letItChoose = () => {
    if (!nodeId || held) return;
    // The same odds the bars show.
    const result = weightedPick(shaped.named, seed);
    setSeed(result.seed);
    const top = topCandidate(options);
    const picked = options[result.index];
    if (low) setRevealed(true);
    if (creativity === "High" && top && picked) {
      if (picked !== top) {
        mark("creative", COPY.proofs.creative(picked.word, top.word));
        say("ok", COPY.notice.skipped(bare(picked.word), bare(top.word)));
      } else if (!done.creative) {
        say("info", COPY.notice.topTaken(bare(top.word)));
      }
    }
    place(result.index, "auto");
  };

  const undo = () => {
    setWords((w) => w.slice(0, -1));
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
    setGlow(null);
  };

  const changeTemperature = (t: number) => {
    setTemperature(t);
    if (glow === "slider") setGlow(null);
  };

  /** For answers with nothing to fact-check, or a last word the learner chose. */
  const check = () => setChecked(true);

  const fact = prompt.check?.fact ?? "";
  const lastIndex = words.length - 1;
  const wrongAnswer = lastCandidate?.verdict === "wrong";
  // Only the chatbot's own last word can be caught: a word the learner chose doesn't count.
  const canJudge = finished && !!prompt.check && !judged && last?.by === "auto";

  /**
   * Finding what's wrong: the learner taps the word that's wrong (or says
   * it's all true), then names what's true instead. Only the chatbot's own
   * pick counts, and each answer gets one call.
   */
  const judgeWord = (i: number) => {
    if (!canJudge || !last) return;
    if (wrongAnswer && i === lastIndex) {
      setFixing(true);
      return;
    }
    setJudged("wrong");
    setChecked(true);
    cue("wrong");
    say(
      "wrong",
      wrongAnswer ? COPY.notice.fineWord(bare(words[i].word), bare(last.word), fact) : COPY.notice.doubtedRight(fact)
    );
  };

  const judgeAllTrue = () => {
    if (!canJudge || !last) return;
    setJudged("true");
    setChecked(true);
    if (wrongAnswer) {
      cue("wrong");
      say("wrong", COPY.notice.saidTrue(bare(last.word), fact));
    } else {
      cue("right");
      say("ok", COPY.notice.rightAll(fact));
    }
  };

  const fix = (index: number) => {
    if (!fixing || !last) return;
    const c = lastOptions[index];
    setFixing(false);
    setJudged("wrong");
    setChecked(true);
    if (c?.verdict === "right") {
      setCaught(true);
      const said = predictionProof(COPY.predict.options, guess, revealed ? COPY.predict.answer : null);
      mark("wrong", [COPY.proofs.wrong(sentenceOf(words), bare(last.word), bare(c.word)), said].filter(Boolean).join(" "));
      if (done.wrong) cue("right");
      say("ok", COPY.notice.caught(bare(last.word), fact));
    } else {
      cue("wrong");
      say("wrong", COPY.notice.fixWrong(bare(c?.word ?? ""), fact));
    }
  };

  // "Prove it"
  const startProve = () => {
    setProveMarks({});
    setProving("running");
  };
  const proveSubmit = () => {
    if (proving !== "running") return;
    const missed = PROVE_SET.filter((s) => !!proveMarks[s.id] !== s.wrong).length;
    if (missed) {
      setProving("failed");
      cue("wrong");
      say("wrong", COPY.notice.proveMisses(missed));
      return;
    }
    const wrongs = PROVE_SET.filter((s) => s.wrong).length;
    const P = COPY.proofs.proved;
    mark("wrong", P.wrong(wrongs));
    mark("build", P.build(PROVE_SET.length - wrongs));
    mark("creative", P.creative);
    setProving(null);
  };

  // Challenge handlers
  const toggleMark = (id: string) => {
    if (challenge.phase !== "running") return;
    setRoundMarks({ round: challenge.round, marks: { ...marks, [id]: !marks[id] } });
    setLastCheck(null);
  };

  /** Checking the marks: all six right wins; any mark off is a wrong move. */
  const submit = () => {
    if (challenge.phase !== "running") return;
    const wrongCount = statements.filter((s) => !!marks[s.id] !== s.wrong).length;
    if (wrongCount === 0) {
      challenge.win();
      return;
    }
    setLastCheck({ round: challenge.round, misses: wrongCount });
    say("wrong", COPY.challenge.misses(wrongCount));
    challenge.wrong();
  };

  /** The hint glows one answer whose mark is off (the first one in the list). */
  const showChallengeHint = () => {
    const first = statements.find((s) => !!marks[s.id] !== s.wrong);
    setHint({ round: challenge.round, id: first ? first.id : null });
    say("info", first ? COPY.hint.challenge : COPY.challenge.hintAllRight);
  };

  /* --------------------------------------------------------------------- */

  if (challengeMode) {
    const C = COPY.challenge;
    const caughtCount = statements.filter((s) => s.wrong).length;
    const allRight = statements.every((s) => !!marks[s.id] === s.wrong);
    const panel = (
      <ChallengePanel
        palette={palette}
        challenge={challenge}
        title={C.readyTitle}
        rules={
          <>
            <p>{C.readyIntro}</p>
            <p>{C.readyPoint}</p>
          </>
        }
        running={
          <PanelText palette={palette} title={C.runningTitle}>
            <p>{C.howTo}</p>
            <p>{C.checkCost}</p>
            {misses !== null && <p style={{ color: palette.danger }}>{C.misses(misses)}</p>}
            {hintNow && (lookAgain || allRight) && (
              <p style={{ color: palette.signal }}>{lookAgain ? C.hintOff : C.hintAllRight}</p>
            )}
          </PanelText>
        }
        wonBody={
          <>
            <p>{C.wonCaught(caughtCount)}</p>
            <p>{C.wonWhy}</p>
            <p>{C.wonCheck}</p>
          </>
        }
        failedBody={
          <>
            <p>{C.lostWhy}</p>
            <p>{C.lostNext}</p>
          </>
        }
        hintLabel={C.hint}
        onHint={showChallengeHint}
      />
    );
    const running = challenge.phase === "running";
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
        why={COPY.why}
        takeaway={COPY.takeaway}
        prompt={running ? COPY.prompt.challenge : undefined}
        notice={notice}
        actions={
          running ? (
            <SceneButton palette={palette} tone="primary" onClick={submit}>
              <Check className="h-4 w-4" aria-hidden />
              {C.checkMarks}
            </SceneButton>
          ) : null
        }
        height="auto"
      >
        <ChallengeBoard
          statements={statements}
          marks={marks}
          phase={challenge.phase}
          lookAgain={lookAgain}
          palette={palette}
          onToggle={toggleMark}
        />
        <ChallengeHud palette={palette} challenge={challenge} onHint={showChallengeHint} />
      </SceneFrame>
    );
  }

  /* --------------------------------------------------------------------- */

  const P = COPY.panel;
  const topWord = topCandidate(options);
  const onFact = !!prompt.check;

  let panel: React.ReactNode;
  if (proving) {
    panel = (
      <PanelText palette={palette} title={COPY.challenge.proveTitle}>
        <p>{COPY.challenge.readyIntro}</p>
        <p>{COPY.challenge.readyPoint}</p>
      </PanelText>
    );
  } else if (finished && checked && prompt.check && lastCandidate) {
    const title = wrongAnswer ? (caught ? P.caughtTitle : P.wrongTitle) : judged === "wrong" ? P.rightDoubtedTitle : P.rightTitle;
    const likely = topCandidate(lastOptions);
    const truth = lastOptions.find((o) => o.verdict === "right");
    panel = (
      <PanelText palette={palette} title={title}>
        {wrongAnswer && judged === "true" && <p style={{ color: palette.danger }}>{P.youSaidTrue}</p>}
        {!wrongAnswer && judged === "wrong" && <p style={{ color: palette.danger }}>{P.youSaidWrong}</p>}
        <p style={{ color: palette.text }}>{prompt.check.fact}</p>
        {wrongAnswer ? (
          <>
            <p>
              {likely && truth && likely.word === lastCandidate.word
                ? P.likelyNotTrue(bare(likely.word), bare(truth.word))
                : P.notTrue}
            </p>
            <p>{prompt.check.why}</p>
            <p>{P.wrongWhy}</p>
            {!done.wrong && !caught && last?.by === "auto" && <p style={{ color: palette.text }}>{P.tryAgain}</p>}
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
  } else if (finished) {
    panel = (
      <PanelText palette={palette} title={P.doneTitle}>
        <p>{P.done}</p>
        {prompt.check && <p style={{ color: palette.text }}>{last?.by === "auto" ? P.judgeAsk : P.lastByYou}</p>}
      </PanelText>
    );
  } else if (last && lastCandidate) {
    const shown = last.by === "auto";
    panel = (
      <PanelText palette={palette} title={shown ? P.pickedByIt(last.word) : P.pickedByYou(last.word)}>
        <p>{shown ? P.dice : P.youPicked(last.word)}</p>
        {creativity === "High" && <p>{P.stepHigh}</p>}
        {creativity === "Low" && topWord && <p>{P.stepLow(bare(topWord.word))}</p>}
      </PanelText>
    );
  } else {
    panel = (
      <PanelText palette={palette} title={P.introTitle}>
        <p>{P.intro}</p>
        {!done.wrong && onFact ? (
          <div>
            <p className="font-semibold" style={{ color: palette.text }}>
              {P.guideTitle}
            </p>
            <ol className="list-decimal space-y-0.5 pl-5">
              <li style={low ? { color: palette.ok } : undefined}>
                {P.guideDown}
                {low && <span className="sr-only"> (done)</span>}
              </li>
              <li>{P.guideChoose}</li>
              <li>{P.guideJudge}</li>
            </ol>
          </div>
        ) : (
          <p>{P.introHow}</p>
        )}
        {!done.wrong && !onFact && <p>{P.guideElsewhere(FACT_PROMPT.label)}</p>}
        {creativity === "High" && <p>{P.introHigh}</p>}
        {creativity === "Low" && <p>{P.introLow}</p>}
      </PanelText>
    );
  }

  const task = (id: string, label: string): SceneTask => ({ id, label, done: !!done[id], proof: proofs[id] });
  const tasks: SceneTask[] = [
    task("wrong", COPY.tasks.wrong(FACT_PROMPT.label)),
    task("build", COPY.tasks.build(FACT_PROMPT.label)),
    task("creative", COPY.tasks.creative),
  ];

  // The next thing to do, in one line, and what "Show me" points at.
  const R = COPY.prompt;
  const H = COPY.hint;
  let nextLine: string;
  let showMe: () => void;
  if (proving) {
    nextLine = proving === "running" ? R.prove : R.explore;
    showMe = () => say("info", COPY.challenge.readyPoint);
  } else if (fixing) {
    nextLine = R.fix;
    showMe = () => say("info", H.fix);
  } else if (canJudge) {
    nextLine = R.judge;
    showMe = () => say("info", H.judge);
  } else if (finished && prompt.check && !checked && last?.by === "you" && !(lastCandidate?.verdict === "right" && words.every((w) => w.by === "you"))) {
    nextLine = R.lastByYou;
    showMe = () => say("info", COPY.notice.youPicked);
  } else if (!done.wrong) {
    if (!onFact) {
      nextLine = R.goToFact(FACT_PROMPT.label);
      showMe = () => {
        setGlow("prompt");
        say("info", H.factPrompt(FACT_PROMPT.label));
      };
    } else if (finished) {
      nextLine = R.startOver;
      showMe = () => say("info", COPY.notice.tryAgain);
    } else if (!guess) {
      nextLine = R.slideDown;
      showMe = () => say("info", H.guess);
    } else if (!low && !words.length) {
      nextLine = R.slideDown;
      showMe = () => {
        setGlow("slider");
        say("info", H.slider);
      };
    } else {
      nextLine = R.keepChoosing;
      showMe = () => {
        setGlow("choose");
        say("info", H.choose);
      };
    }
  } else if (!done.build) {
    nextLine = onFact ? (finished ? R.startOver : R.build) : R.goToFact(FACT_PROMPT.label);
    showMe = () => {
      if (!onFact) setGlow("prompt");
      say("info", onFact ? H.build : H.factPrompt(FACT_PROMPT.label));
    };
  } else if (!done.creative) {
    nextLine = finished ? R.startOver : R.high;
    showMe = () => {
      setGlow(creativity === "High" ? "choose" : "slider");
      say("info", creativity === "High" ? H.choose : H.high);
    };
  } else {
    nextLine = finished && !checked ? R.check : R.explore;
    showMe = () => say("info", R.explore);
  }

  const ring = (on: boolean) =>
    on
      ? {
          className: "ring-2 ring-offset-2",
          style: { "--tw-ring-color": palette.signal, "--tw-ring-offset-color": palette.panel } as React.CSSProperties,
        }
      : { className: undefined, style: undefined };

  const toolbar = (
    <>
      <div className="flex flex-wrap gap-2">
        {PROMPTS.map((p) => {
          const r = ring(glow === "prompt" && p.id === FACT_PROMPT.id);
          return (
            <SceneButton
              key={p.id}
              palette={palette}
              active={p.id === prompt.id}
              aria-pressed={p.id === prompt.id}
              onClick={() => choosePrompt(p.id)}
              disabled={!!proving}
              className={r.className}
              style={r.style}
            >
              {p.label}
            </SceneButton>
          );
        })}
      </div>
      <div className="flex min-w-0 basis-full flex-col gap-0.5 sm:basis-auto sm:flex-1">
        <label className="flex items-center gap-3 text-sm" style={{ color: palette.muted }}>
          <span className="shrink-0">{COPY.toolbar.creativity}</span>
          <input
            type="range"
            min={MIN_TEMPERATURE}
            max={2}
            step={0.1}
            value={temperature}
            onChange={(e) => changeTemperature(Number(e.target.value))}
            aria-valuetext={COPY.toolbar.creativityValue(creativity, temperature)}
            aria-describedby={noteId}
            disabled={!!proving}
            className={`h-11 min-w-[9rem] flex-1 cursor-pointer rounded-md ${glow === "slider" ? "ring-2 ring-offset-2" : ""}`}
            style={{
              accentColor: palette.signal,
              ...(glow === "slider" ? ({ "--tw-ring-color": palette.signal, "--tw-ring-offset-color": palette.panel } as React.CSSProperties) : null),
            }}
          />
          <span className="w-16 shrink-0 font-semibold tabular-nums" style={{ color: palette.text }}>
            {creativity}
          </span>
        </label>
        <span id={noteId} className="text-[13px]" style={{ color: palette.muted }}>
          {COPY.toolbar.creativityNote}
        </span>
      </div>
    </>
  );

  // The buttons for this step, along the bottom of the stage.
  let actions: React.ReactNode;
  if (proving === "running") {
    actions = (
      <SceneButton palette={palette} tone="primary" onClick={proveSubmit}>
        <Check className="h-4 w-4" aria-hidden />
        {COPY.challenge.checkMarks}
      </SceneButton>
    );
  } else if (proving === "failed") {
    actions = (
      <SceneButton palette={palette} tone="primary" onClick={() => setProving(null)}>
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {COPY.challenge.back}
      </SceneButton>
    );
  } else if (fixing && last) {
    actions = (
      <div role="group" aria-label={COPY.judge.fixAsk(bare(last.word))} className="flex flex-col items-center gap-1.5">
        <p className="text-center text-[14px] font-semibold" style={{ color: palette.text }}>
          {COPY.judge.fixAsk(bare(last.word))}
        </p>
        <div className="flex flex-wrap justify-center gap-1.5">
          {lastOptions.map((o, i) => (
            <SceneButton key={o.word} palette={palette} onClick={() => fix(i)}>
              {bare(o.word)}
            </SceneButton>
          ))}
        </div>
      </div>
    );
  } else if (canJudge) {
    actions = (
      <div role="group" aria-label={COPY.judge.ask} className="flex flex-col items-center gap-1.5">
        <p className="text-center text-[14px] font-semibold" style={{ color: palette.text }}>
          {COPY.judge.ask}
        </p>
        <div className="flex flex-wrap justify-center gap-1.5">
          {words.map((w, i) => (
            <SceneButton key={i} palette={palette} onClick={() => judgeWord(i)} aria-label={COPY.judge.wordAria(w.word)}>
              {w.word}
            </SceneButton>
          ))}
          <SceneButton palette={palette} onClick={judgeAllTrue}>
            <Check className="h-4 w-4" aria-hidden />
            {COPY.judge.nothing}
          </SceneButton>
        </div>
      </div>
    );
  } else {
    const choose = ring(glow === "choose");
    actions = (
      <>
        <SceneButton palette={palette} onClick={undo} disabled={!words.length}>
          <Undo2 className="h-4 w-4" aria-hidden />
          {COPY.toolbar.undo}
        </SceneButton>
        <SceneButton palette={palette} tone={finished ? "primary" : "default"} onClick={restart} disabled={!words.length}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          {COPY.toolbar.restart}
        </SceneButton>
        {finished ? (
          !checked && (
            <SceneButton palette={palette} onClick={check}>
              <Search className="h-4 w-4" aria-hidden />
              {P.checkSource}
            </SceneButton>
          )
        ) : (
          <SceneButton
            palette={palette}
            tone="primary"
            onClick={letItChoose}
            disabled={held}
            lockedReason={held ? COPY.toolbar.predictFirst : null}
            className={choose.className}
            style={choose.style}
          >
            <Dices className="h-4 w-4" aria-hidden />
            {COPY.toolbar.letItChoose}
          </SceneButton>
        )}
      </>
    );
  }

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
  };

  const predict = proving ? null : (
    <PredictCard
      palette={palette}
      question={COPY.predict.question}
      options={COPY.predict.options}
      picked={guess}
      onPick={setGuess}
      answer={revealed ? COPY.predict.answer : null}
      explain={COPY.predict.explain}
    />
  );

  // In 3D the question and the answer so far sit at the top of the side panel,
  // as text a screen reader can read. (The Diagram view shows the same card above its bars.)
  const sidePanel =
    support.ready && view === "3d" && !proving ? (
      <>
        <div className="rounded-xl border px-3 py-2.5" style={{ borderColor: palette.line, background: palette.bg }}>
          <SentenceCard {...viewProps} compact />
          {!finished && (
            <p className="mt-2 text-[13px]" style={{ color: palette.muted }}>
              {COPY.bars.exampleMore}
            </p>
          )}
        </div>
        {panel}
      </>
    ) : (
      panel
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
      share={{ headline: SHARE.headline }}
      why={COPY.why}
      takeaway={COPY.takeaway}
      prompt={nextLine}
      predict={predict}
      notice={notice}
      actions={actions}
      hint={{ onShow: showMe }}
      proveIt={proving ? null : { onStart: startProve }}
      height={view === "diagram" || proving ? "auto" : undefined}
    >
      {!support.ready ? (
        <SceneLoading />
      ) : proving ? (
        <ChallengeBoard
          statements={PROVE_SET}
          marks={proveMarks}
          phase={proving === "running" ? "running" : "failed"}
          clock={false}
          lookAgain={null}
          palette={palette}
          onToggle={(id) => proving === "running" && setProveMarks((m) => ({ ...m, [id]: !m[id] }))}
        />
      ) : view === "3d" ? (
        <NextWord3D {...viewProps} />
      ) : (
        <NextWordFlat {...viewProps} />
      )}
    </SceneFrame>
  );
}
