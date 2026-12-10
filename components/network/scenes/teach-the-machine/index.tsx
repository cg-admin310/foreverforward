"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowLeft, RotateCcw, Scale, Sparkles, Undo2 } from "lucide-react";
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
import { ChallengeHud, ChallengePanel, LIMIT_SECONDS, useChallenge } from "../challenge";
import { cue } from "../feedback";
import type { SceneProps } from "../theme";
import {
  GROUPS,
  KIND_NAMES,
  LABELS,
  LOPSIDED_SET,
  STRANGERS,
  SURENESS_TEXT,
  TRAY_SIZE,
  allTagsRight,
  bestNext,
  classify,
  clampPoint,
  describe,
  grade,
  makePool,
  mislabeled,
  sureness,
  train,
  type Grade,
  type Label,
  type Model,
  type Shoe,
  type Stranger,
} from "./model";
import { COPY, SHARE } from "./copy";
import { TeachFlat, Tray } from "./view-flat";

const Teach3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

export interface TeachViewProps {
  /** What the machine is training on right now (yours, or the lopsided set). */
  examples: Shoe[];
  lopsided: boolean;
  model: Model | null;
  grade: Grade | null;
  /** "Prove it": the test results stay hidden until the learner has answered. */
  hideResults?: boolean;
  stranger: Stranger | null;
  placing: Label;
  /** True when shoes can't be placed or taken back right now (the challenge clock isn't running). */
  locked: boolean;
  /** The challenge clock is on the stage (top-right), so the diagram leaves room for it. */
  clockShown?: boolean;
  palette: SceneProps["palette"];
  brand: SceneProps["brand"];
  reducedMotion: boolean;
  onPlace: (x: number, y: number) => void;
  /** Takes one of the member's examples back off the chart. Null while the lopsided set is showing. */
  onRemove: ((id: string) => void) | null;
}

const GOAL = 90;
const CHALLENGE_GOAL = 95;
const LOPSIDED_LOW = (() => grade(train(LOPSIDED_SET))!.byGroup["hoop-low"])();

/** Where the learner is, for the prompt above the stage and for "Show me". */
type Step = "challenge" | "prove" | "badTag" | "teach" | "guess" | "lopsided" | "read" | "fool";

export default function TeachTheMachineScene({ brand, palette, config, onEvent }: SceneProps) {
  const challenge = config?.challenge === true;
  const rawLimit = config?.timeLimit;
  const timeLimit = typeof rawLimit === "number" && rawLimit >= 30 ? Math.round(rawLimit) : LIMIT_SECONDS;
  const { view, setView, support } = useSceneView();

  // The timed run: the shared clock and rules. Each round deals a different
  // tray of shoes, drawn from the round number; the open lab uses round 0.
  const game = useChallenge(onEvent, { limit: timeLimit });
  const phase = game.phase;
  const pool = useMemo(() => makePool(challenge ? Math.max(1, game.round) : 0), [challenge, game.round]);
  const [examples, setExamples] = useState<Shoe[]>([]);
  const [made, setMade] = useState(0);
  const [placing, setPlacing] = useState<Label>("run");
  const [lopsided, setLopsided] = useState(false);
  const [strangerId, setStrangerId] = useState<string | null>(null);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [proofs, setProofs] = useState<Record<string, string>>({});
  // The learner's guess about the lopsided examples, made before they go in.
  const [guess, setGuess] = useState<string | null>(null);
  // "I know this. Prove it": the lopsided set with its results hidden until answered.
  const [proving, setProving] = useState(false);
  // The learner answered "Prove it" wrongly, so the answer was shown before any guess.
  const [provedWrong, setProvedWrong] = useState(false);
  // The verdict on the stage, and "Show me" pointers.
  const [notice, setNotice] = useState<SceneNotice | null>(null);
  const [glowShoe, setGlowShoe] = useState<string | null>(null);
  const [glowLopsided, setGlowLopsided] = useState(false);

  // Challenge: the winning result, and whether a hint was taken.
  const [won, setWon] = useState<{ count: number; percent: number } | null>(null);
  const [hintOn, setHintOn] = useState(false);

  const training = lopsided ? LOPSIDED_SET : examples;
  const model = useMemo(() => train(training), [training]);
  const result = useMemo(() => grade(model), [model]);
  const stranger = model ? STRANGERS.find((s) => s.id === strangerId) ?? null : null;
  const tray = useMemo(
    () => pool.filter((p) => !examples.some((e) => e.id === p.id)).slice(0, TRAY_SIZE),
    [pool, examples]
  );
  const locked = challenge && phase !== "running";
  const hideResults = proving;

  const say = (tone: SceneNotice["tone"], text: string) => setNotice((n) => ({ id: (n ? Number(n.id) : 0) + 1, tone, text }));

  const mark = (id: string, proof: string) => {
    if (done[id]) return;
    setDone((d) => ({ ...d, [id]: true }));
    setProofs((p) => ({ ...p, [id]: proof }));
    onEvent?.({ type: "task", id });
  };

  /** Why a shoe that was just added teaches it the wrong thing. */
  const whyWrong = (shoe: Shoe) => {
    if (shoe.kind === "custom") return COPY.notice.misplaced(LABELS[shoe.label].name);
    const d = describe(shoe.x, shoe.y);
    return COPY.notice.mistagged(LABELS[shoe.label].name, d.ankle, d.weight);
  };

  /**
   * The examples change. `added` is the new shoe when one was just added. A
   * shoe whose tag doesn't fit where it sits (a wrong tag from the tray, or
   * one the learner placed on the other kind's ground) is a wrong move; the
   * checklist only counts examples whose tags are all right.
   */
  const commit = (next: Shoe[], added?: Shoe) => {
    // What it scored on the examples in play before this change.
    const before = lopsided ? null : result;
    setExamples(next);
    setLopsided(false);
    setProving(false);
    const g = grade(train(next));
    const bad = !!added && mislabeled(added);
    if (!challenge) {
      if (bad) {
        cue("wrong");
        say("wrong", whyWrong(added!));
        return;
      }
      if (!g) return;
      if (!allTagsRight(next)) {
        if (added && !done["first-line"]) say("info", COPY.notice.tagsFirst);
        return;
      }
      const runs = next.filter((e) => e.label === "run").length;
      if (!done["first-line"]) {
        mark("first-line", COPY.proofs.firstLine(runs, next.length - runs, g.correct, g.total));
        say("ok", COPY.notice.firstLine(g.percent));
      }
      if (g.percent > GOAL && !done.ninety) {
        mark("ninety", COPY.proofs.ninety(g.percent, next.length));
        say("ok", COPY.notice.ninety(g.percent));
      }
      return;
    }
    if (phase !== "running") return;
    // Taking a shoe back is free.
    if (!added) return;
    if (bad) {
      say("wrong", whyWrong(added));
      game.wrong();
      return;
    }
    if (g && g.percent >= CHALLENGE_GOAL && allTagsRight(next)) {
      setWon({ count: next.length, percent: g.percent });
      game.win();
      return;
    }
    if (before && g && g.percent > before.percent) cue("right");
  };

  const add = (shoe: Shoe) => {
    if (locked) return;
    setStrangerId(null);
    commit([...examples, shoe], shoe);
  };

  const place = (x: number, y: number) => {
    if (locked) return;
    const [px, py] = clampPoint(x, y);
    setMade((m) => m + 1);
    setStrangerId(null);
    const shoe: Shoe = { id: `mine-${made}`, label: placing, kind: "custom", x: px, y: py };
    commit([...examples, shoe], shoe);
  };

  const undo = () => {
    if (!examples.length || locked) return;
    setStrangerId(null);
    commit(examples.slice(0, -1));
  };

  /** Like undo, for one particular shoe: tapping a placed shoe takes it back. */
  const remove = (id: string) => {
    if (locked || lopsided || !examples.some((e) => e.id === id)) return;
    setStrangerId(null);
    commit(examples.filter((e) => e.id !== id));
  };

  const clear = () => {
    setExamples([]);
    setLopsided(false);
    setProving(false);
    setStrangerId(null);
  };

  /** The lopsided set is the reveal for the guess, so it waits for one. */
  const showLopsided = () => {
    if (!guess) return;
    setLopsided(true);
    setGlowLopsided(false);
    setStrangerId(null);
  };

  const backToMine = () => {
    setLopsided(false);
    setProving(false);
    setStrangerId(null);
  };

  /** Reading the result: which test shoes it got wrong, checked against what it really did. */
  const read = (id: string) => {
    if (done.lopsided) return;
    if (id !== COPY.predict.answer) {
      cue("wrong");
      say("wrong", COPY.read.wrong[id] ?? COPY.read.right);
      return;
    }
    const g = grade(train(LOPSIDED_SET))!;
    const said = predictionProof(COPY.predict.options, guess, COPY.predict.answer);
    mark("lopsided", [COPY.proofs.lopsided(LOPSIDED_LOW.total - LOPSIDED_LOW.correct, LOPSIDED_LOW.total, g.percent), said].filter(Boolean).join(" "));
    say("ok", COPY.read.right);
  };

  // The fast path: the lopsided set straight away, results hidden, one answer.
  const startProve = () => {
    setProving(true);
    setLopsided(true);
    setStrangerId(null);
  };

  const prove = (id: string) => {
    setProving(false);
    const wrong = LOPSIDED_LOW.total - LOPSIDED_LOW.correct;
    if (id !== COPY.predict.answer) {
      cue("wrong");
      setProvedWrong(true);
      say("wrong", COPY.read.proveWrong(wrong, LOPSIDED_LOW.total));
      return;
    }
    const P = COPY.proofs.proved;
    mark("first-line", P.firstLine);
    mark("ninety", P.ninety);
    mark("lopsided", P.lopsided(wrong, LOPSIDED_LOW.total));
    say("ok", COPY.read.right);
  };

  const fool = () => {
    if (!model) return;
    const i = STRANGERS.findIndex((s) => s.id === strangerId);
    setStrangerId(STRANGERS[(i + 1) % STRANGERS.length].id);
  };

  // A new round: an empty chart, a fresh tray, and the shared clock.
  const startChallenge = () => {
    setExamples([]);
    setLopsided(false);
    setStrangerId(null);
    setWon(null);
    setNotice(null);
    setHintOn(false);
    game.start();
  };

  // The challenge hint, once taken: the tray shoe that would help most right now glows.
  const hintShoe = useMemo(
    () => (challenge && hintOn && phase === "running" ? bestNext(examples, tray) : null),
    [challenge, hintOn, phase, examples, tray]
  );

  const step: Step = challenge
    ? "challenge"
    : proving
      ? "prove"
      : !lopsided && examples.some(mislabeled)
        ? "badTag"
        : !done["first-line"] || !done.ninety
          ? "teach"
          : done.lopsided
            ? "fool"
            : lopsided
              ? "read"
              : guess
                ? "lopsided"
                : "guess";
  // A read question is open whenever the lopsided set is up and not yet read.
  const reading = !challenge && !proving && lopsided && !done.lopsided;

  const showHint = () => {
    const H = COPY.hint;
    switch (step) {
      case "teach": {
        const best = bestNext(examples, tray);
        setGlowShoe(best?.id ?? null);
        if (lopsided) setLopsided(false);
        say("info", H.tray);
        return;
      }
      case "badTag":
        say("info", H.badTag);
        return;
      case "guess":
        say("info", H.guess);
        return;
      case "lopsided":
        setGlowLopsided(true);
        say("info", H.lopsided);
        return;
      case "read":
        say("info", H.read);
        return;
      case "prove":
        say("info", H.prove);
        return;
      default:
        say("info", H.fool);
    }
  };

  /* --------------------------------------------------------------------- */

  const score = result && !hideResults ? <ScoreCard grade={result} palette={palette} groups={!reading} /> : null;

  let panel: React.ReactNode;
  if (challenge) {
    const P = COPY.panel;
    // The group it gets wrong most often, for the hint.
    const share = (kind: (typeof GROUPS)[number]["kind"]) =>
      result ? result.byGroup[kind].correct / result.byGroup[kind].total : 1;
    const weakest = result ? GROUPS.reduce((a, b) => (share(b.kind) < share(a.kind) ? b : a)) : null;
    panel = (
      <ChallengePanel
        palette={palette}
        challenge={{ ...game, start: startChallenge }}
        title={P.challengeTitle}
        rules={
          <>
            <p>{P.challengeBody1(CHALLENGE_GOAL)}</p>
            <p>{P.challengeBody2}</p>
          </>
        }
        running={
          <>
            <PanelText palette={palette} title={P.runningTitle(CHALLENGE_GOAL)}>
              <p>
                {P.soFar(examples.length)} {!model && P.needBoth}
              </p>
              {model && result && result.percent < CHALLENGE_GOAL && <p>{P.lookWrong}</p>}
              {hintShoe && (
                <p style={{ color: palette.signal }}>
                  {weakest && model ? P.hintWeak(KIND_NAMES[hintShoe.kind], weakest.name) : P.hintFirst(KIND_NAMES[hintShoe.kind])}
                </p>
              )}
            </PanelText>
            {score}
          </>
        }
        wonBody={
          won ? (
            <>
              <p>{P.wonWith(won.percent, won.count)}</p>
              <p>{won.count <= 4 ? P.wonFew : P.wonMore}</p>
            </>
          ) : null
        }
        failedBody={<p>{P.timeoutBody(result ? `${result.percent}%` : P.noScore)}</p>}
        onHint={() => setHintOn(true)}
      />
    );
  } else if (proving) {
    panel = (
      <PanelText palette={palette} title={COPY.panel.proveTitle}>
        <p>{COPY.panel.proveBody}</p>
      </PanelText>
    );
  } else if (stranger && model) {
    const said = classify(model, stranger.x, stranger.y);
    panel = (
      <>
        <PanelText palette={palette} title={COPY.panel.strangerTitle(stranger.name, LABELS[said].name)}>
          <p>{COPY.panel.strangerSure(SURENESS_TEXT[sureness(model, stranger.x, stranger.y)])}</p>
          <p>{stranger.why}</p>
          <p>{COPY.panel.strangerReal}</p>
        </PanelText>
        {score}
      </>
    );
  } else if (lopsided && result) {
    const low = result.byGroup["hoop-low"];
    panel = (
      <>
        <PanelText palette={palette} title={COPY.panel.lopsidedTitle}>
          {reading ? (
            <p>{COPY.panel.lopsidedAsk}</p>
          ) : (
            <>
              <p>{COPY.panel.lopsided1}</p>
              <p>{COPY.panel.lopsided2(low.total - low.correct, low.total)}</p>
              <p>{COPY.panel.lopsided3}</p>
            </>
          )}
        </PanelText>
        {score}
      </>
    );
  } else if (!model) {
    panel = (
      <PanelText palette={palette} title={COPY.panel.introTitle}>
        <p>{COPY.panel.intro1}</p>
        <p>{COPY.panel.intro2}</p>
      </PanelText>
    );
  } else {
    const low = result!.byGroup["hoop-low"];
    panel = (
      <>
        <PanelText palette={palette} title={COPY.panel.learnedTitle(examples.length)}>
          <p>{COPY.panel.learned1}</p>
          {result!.percent > GOAL ? (
            <p>{COPY.panel.learnedGood(GOAL)}</p>
          ) : low.correct < low.total ? (
            <p>{COPY.panel.learnedLow}</p>
          ) : (
            <p>{COPY.panel.learnedMore}</p>
          )}
        </PanelText>
        {score}
      </>
    );
  }

  const task = (id: string, label: string): SceneTask => ({ id, label, done: !!done[id], proof: proofs[id] });
  const tasks: SceneTask[] = challenge
    ? []
    : [
        task("first-line", COPY.tasks.firstLine),
        task("ninety", COPY.tasks.ninety(GOAL)),
        task("lopsided", COPY.tasks.lopsided),
      ];

  const prompts = COPY.prompt;
  const stepPrompt: Record<Step, string | undefined> = {
    challenge: phase === "running" ? prompts.challenge(CHALLENGE_GOAL) : phase === "ready" ? prompts.challengeReady : undefined,
    prove: prompts.prove,
    badTag: prompts.badTag,
    teach: model ? prompts.more : prompts.first,
    guess: prompts.guess,
    lopsided: prompts.showLopsided,
    read: prompts.read,
    fool: prompts.fool,
  };
  const prompt = reading ? prompts.read : stepPrompt[step];

  const predict =
    challenge || proving ? null : (
      <PredictCard
        palette={palette}
        question={COPY.predict.question}
        options={COPY.predict.options}
        picked={guess}
        onPick={setGuess}
        answer={done.lopsided || provedWrong ? COPY.predict.answer : null}
        explain={COPY.predict.explain}
        missed={provedWrong && !guess}
      />
    );

  // The guess options, as buttons in the stage's bar: for reading the result, and for "Prove it".
  const choices = (question: string, onPick: (id: string) => void) => (
    <div role="group" aria-label={question} className="flex w-full flex-col items-center gap-1.5">
      <p className="text-center text-[14px] font-semibold" style={{ color: palette.text }}>
        {question}
      </p>
      <div className="flex flex-wrap justify-center gap-1.5">
        {COPY.predict.options.map((o) => (
          <SceneButton key={o.id} palette={palette} onClick={() => onPick(o.id)}>
            {o.label}
          </SceneButton>
        ))}
      </div>
    </div>
  );

  const picker = (
    <div role="group" aria-label={COPY.toolbar.placeGroup} className="flex items-center gap-1.5">
      <span className="text-[13px]" style={{ color: palette.muted }} aria-hidden>
        {COPY.toolbar.place}
      </span>
      {(["run", "hoop"] as const).map((l) => (
        <SceneButton key={l} palette={palette} active={placing === l} aria-pressed={placing === l} onClick={() => setPlacing(l)}>
          {/* Shape as well as color: circle for running, square for basketball. */}
          <span className={`h-2.5 w-2.5 shrink-0 ${l === "run" ? "rounded-full" : "rounded-[2px]"}`} style={{ background: LABELS[l].color }} aria-hidden />
          {LABELS[l].name}
        </SceneButton>
      ))}
    </div>
  );

  const trayProps = {
    tray,
    palette,
    disabled: locked,
    hint: challenge ? hintShoe?.id ?? null : glowShoe,
    note: lopsided ? COPY.tray.switchBack : undefined,
    onAdd: add,
  };

  let actions: React.ReactNode = null;
  if (proving) {
    actions = choices(COPY.read.proveQuestion, prove);
  } else if (reading) {
    actions = (
      <>
        {choices(COPY.read.question, read)}
        <SceneButton palette={palette} onClick={backToMine}>
          <ArrowLeft className="h-4 w-4" aria-hidden />
          {COPY.toolbar.back}
        </SceneButton>
      </>
    );
  } else if (lopsided && !challenge) {
    actions = (
      <SceneButton palette={palette} onClick={backToMine}>
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {COPY.toolbar.back}
      </SceneButton>
    );
  } else if (!locked) {
    actions = (
      <>
        {view === "3d" && <Tray {...trayProps} compact />}
        {picker}
        <SceneButton palette={palette} onClick={undo} disabled={!examples.length}>
          <Undo2 className="h-4 w-4" aria-hidden />
          {COPY.toolbar.undo}
        </SceneButton>
        {!challenge && done["first-line"] && (
          <SceneButton
            palette={palette}
            tone={step === "lopsided" ? "primary" : "default"}
            onClick={showLopsided}
            disabled={!guess}
            lockedReason={!guess ? COPY.toolbar.predictFirst : null}
            className={glowLopsided ? "ring-2 ring-offset-2" : undefined}
            style={glowLopsided ? ({ "--tw-ring-color": palette.signal, "--tw-ring-offset-color": "#000" } as React.CSSProperties) : undefined}
          >
            <Scale className="h-4 w-4" aria-hidden />
            {COPY.toolbar.lopsided}
          </SceneButton>
        )}
      </>
    );
  }

  const toolbar = challenge ? undefined : (
    <>
      <SceneButton palette={palette} onClick={clear} disabled={!examples.length && !lopsided}>
        <RotateCcw className="h-4 w-4" aria-hidden />
        {COPY.toolbar.startOver}
      </SceneButton>
      <SceneButton palette={palette} onClick={fool} disabled={!model || proving} lockedReason={!model ? COPY.toolbar.foolFirst : null}>
        <Sparkles className="h-4 w-4" aria-hidden />
        {stranger ? COPY.toolbar.another : COPY.toolbar.fool}
      </SceneButton>
    </>
  );

  const viewProps: TeachViewProps = {
    examples: training,
    lopsided,
    model,
    grade: result,
    hideResults,
    stranger,
    placing,
    locked,
    clockShown: challenge && phase === "running",
    palette,
    brand,
    reducedMotion: support.reducedMotion,
    onPlace: place,
    onRemove: lopsided ? null : remove,
  };

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title={COPY.title}
      view={view}
      onViewChange={setView}
      canUse3D={support.webgl}
      toolbar={toolbar}
      panel={panel}
      tasks={tasks}
      share={{ headline: SHARE.headline }}
      why={COPY.why}
      takeaway={COPY.takeaway}
      prompt={prompt}
      predict={predict}
      notice={notice}
      actions={actions}
      hint={challenge ? null : { onShow: showHint }}
      proveIt={challenge ? null : { onStart: startProve }}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? (
        <SceneLoading />
      ) : view === "3d" ? (
        <>
          <Teach3D {...viewProps} />
          {challenge && <ChallengeHud palette={palette} challenge={game} onHint={() => setHintOn(true)} />}
        </>
      ) : (
        <>
          <TeachFlat {...viewProps} tray={lopsided || proving ? null : <Tray {...trayProps} />} />
          {challenge && <ChallengeHud palette={palette} challenge={game} onHint={() => setHintOn(true)} />}
        </>
      )}
    </SceneFrame>
  );
}

function ScoreCard({ grade, palette, groups = true }: { grade: Grade; palette: SceneProps["palette"]; groups?: boolean }) {
  return (
    <div>
      <p className="text-sm font-semibold" style={{ color: palette.muted }}>
        {COPY.score.title}
      </p>
      <p className="text-2xl font-bold tabular-nums" style={{ color: palette.text }}>
        {grade.percent}%{" "}
        <span className="text-sm font-normal" style={{ color: palette.muted }}>
          {COPY.score.right(grade.correct, grade.total)}
        </span>
      </p>
      <p className="mb-2 text-[13px]" style={{ color: palette.muted }}>
        {COPY.score.note}
      </p>
      {/* While the learner is reading the result off the table, the breakdown waits. */}
      {groups && (
        <ul className="space-y-1.5">
          {GROUPS.map((g) => {
            const s = grade.byGroup[g.kind];
            const pct = Math.round((s.correct / s.total) * 100);
            return (
              <li key={g.kind}>
                <div className="flex items-baseline justify-between gap-2 text-[13px]" style={{ color: palette.muted }}>
                  <span style={{ color: palette.text }}>{g.name}</span>
                  <span className="tabular-nums">{COPY.score.group(s.correct, s.total)}</span>
                </div>
                <div
                  className="mt-0.5 h-2 overflow-hidden rounded-full"
                  style={{ background: palette.raised }}
                  role="img"
                  aria-label={COPY.score.groupAria(g.name, s.correct, s.total)}
                >
                  <span
                    className="block h-full rounded-full"
                    style={{ width: `${pct}%`, background: pct >= 90 ? palette.ok : pct >= 70 ? palette.signal : palette.danger }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
