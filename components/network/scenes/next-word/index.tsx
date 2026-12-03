"use client";

import { useId, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Check, Dices, RotateCcw, Search, Undo2, X } from "lucide-react";
import {
  PanelText,
  PredictCard,
  SceneButton,
  SceneFrame,
  SceneLoading,
  predictionProof,
  useSceneView,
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
  /** Take the answer back to just before this word (tap a word block in 3D). */
  onTrim?: (index: number) => void;
}

const NONE: Candidate[] = [];

/** An answer as one line of text, for the proof lines. */
const sentenceOf = (words: Placed[]) => words.map((w) => w.word).join(" ");
/** The prompt with a fact in it: the guided first task happens there. */
const FACT_PROMPT = PROMPTS.find((p) => p.check) ?? PROMPTS[0];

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
    const wrongAnswer = lastCandidate?.verdict === "wrong";
    if (wrongAnswer && call === "wrong" && !done.wrong) {
      // The checklist tick plays its own tone.
      mark("wrong", COPY.proofs.wrong(sentenceOf(words)));
    } else {
      cue(wrongAnswer === (call === "wrong") ? "right" : "wrong");
    }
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
    challenge.wrong();
  };

  /** The hint glows one answer whose mark is off (the first one in the list). */
  const showHint = () => {
    const first = statements.find((s) => !!marks[s.id] !== s.wrong);
    setHint({ round: challenge.round, id: first ? first.id : null });
  };

  /* --------------------------------------------------------------------- */

  if (challengeMode) {
    const C = COPY.challenge;
    const caught = statements.filter((s) => s.wrong).length;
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
            <p>{C.wonCaught(caught)}</p>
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
        onHint={showHint}
      />
    );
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
          phase={challenge.phase}
          lookAgain={lookAgain}
          palette={palette}
          onToggle={toggleMark}
          onSubmit={submit}
        />
        <ChallengeHud palette={palette} challenge={challenge} />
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
      share={{ headline: SHARE.headline }}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? <SceneLoading /> : view === "3d" ? <NextWord3D {...viewProps} /> : <NextWordFlat {...viewProps} />}
    </SceneFrame>
  );
}
