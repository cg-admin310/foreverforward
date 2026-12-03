"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { RotateCcw, Scale, Sparkles, Undo2 } from "lucide-react";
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
  bestNext,
  classify,
  clampPoint,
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

  // Challenge: the winning result, the last wrong move, and whether a hint was taken.
  const [won, setWon] = useState<{ count: number; percent: number } | null>(null);
  const [wrongNote, setWrongNote] = useState<string | null>(null);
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

  const mark = (id: string, proof: string) => {
    if (done[id]) return;
    setDone((d) => ({ ...d, [id]: true }));
    setProofs((p) => ({ ...p, [id]: proof }));
    onEvent?.({ type: "task", id });
  };

  /**
   * The examples change. `added` is the new shoe when one was just added: in
   * the challenge, a shoe labeled against where it sits is a wrong move. A
   * correctly labeled shoe never costs time, even if the score dips.
   */
  const commit = (next: Shoe[], added?: Shoe) => {
    // What it scored on the examples in play before this change.
    const before = lopsided ? null : result;
    setExamples(next);
    setLopsided(false);
    const g = grade(train(next));
    const backwards = !!added && added.kind === "custom" && mislabeled(added);
    if (!challenge) {
      if (backwards) cue("wrong");
      if (g) {
        const runs = next.filter((e) => e.label === "run").length;
        mark("first-line", COPY.proofs.firstLine(runs, next.length - runs, g.correct, g.total));
      }
      if (g && g.percent > GOAL) mark("ninety", COPY.proofs.ninety(g.percent, next.length));
      return;
    }
    if (phase !== "running") return;
    // Taking a shoe back is free, and clears the last note.
    if (!added) {
      setWrongNote(null);
      return;
    }
    if (g && g.percent >= CHALLENGE_GOAL) {
      setWon({ count: next.length, percent: g.percent });
      setWrongNote(null);
      game.win();
      return;
    }
    if (backwards) {
      setWrongNote(COPY.panel.wrongLabel(LABELS[added.label].name));
      game.wrong();
      return;
    }
    setWrongNote(null);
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
    setStrangerId(null);
  };

  const toggleLopsided = () => {
    const next = !lopsided;
    // Guess first: the lopsided set is the reveal.
    if (next && !guess) return;
    setLopsided(next);
    setStrangerId(null);
    if (next) {
      const g = grade(train(LOPSIDED_SET))!;
      const low = g.byGroup["hoop-low"];
      const said = predictionProof(COPY.predict.options, guess, COPY.predict.answer);
      mark("lopsided", [COPY.proofs.lopsided(low.total - low.correct, low.total, g.percent), said].filter(Boolean).join(" "));
    }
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
    setWrongNote(null);
    setHintOn(false);
    game.start();
  };

  // The hint, once taken: the tray shoe that would help most right now glows.
  const hintShoe = useMemo(
    () => (challenge && hintOn && phase === "running" ? bestNext(examples, tray) : null),
    [challenge, hintOn, phase, examples, tray]
  );

  /* --------------------------------------------------------------------- */

  const score = result ? <ScoreCard grade={result} palette={palette} /> : null;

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
              {wrongNote && <p style={{ color: palette.danger }}>{wrongNote}</p>}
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
  } else if (stranger && model) {
    const guess = classify(model, stranger.x, stranger.y);
    panel = (
      <>
        <PanelText palette={palette} title={COPY.panel.strangerTitle(stranger.name, LABELS[guess].name)}>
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
          <p>{COPY.panel.lopsided1}</p>
          <p>{COPY.panel.lopsided2(low.total - low.correct, low.total)}</p>
          <p>{COPY.panel.lopsided3}</p>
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

  // Outside the challenge the guess sits at the top of the panel, and stays
  // there with the answer once the lopsided examples have been seen.
  const sidePanel = challenge ? (
    panel
  ) : (
    <>
      <PredictCard
        palette={palette}
        question={COPY.predict.question}
        options={COPY.predict.options}
        picked={guess}
        onPick={setGuess}
        answer={done.lopsided ? COPY.predict.answer : null}
        explain={COPY.predict.explain}
      />
      {panel}
    </>
  );

  const task = (id: string, label: string): SceneTask => ({ id, label, done: !!done[id], proof: proofs[id] });
  const tasks: SceneTask[] = challenge
    ? []
    : [
        task("first-line", COPY.tasks.firstLine),
        task("ninety", COPY.tasks.ninety(GOAL)),
        task("lopsided", COPY.tasks.lopsided),
      ];

  const toolbar = (
    <>
      <span className="text-sm" style={{ color: palette.muted }}>
        {view === "3d" ? COPY.toolbar.add3d : COPY.toolbar.addDiagram}
      </span>
      {(["run", "hoop"] as const).map((l) => (
        <SceneButton key={l} palette={palette} active={placing === l} aria-pressed={placing === l} onClick={() => setPlacing(l)}>
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: LABELS[l].color }} aria-hidden />
          {LABELS[l].name.toLowerCase()}
        </SceneButton>
      ))}
      <span className="ml-auto flex flex-wrap gap-2">
        <SceneButton palette={palette} onClick={undo} disabled={!examples.length || locked}>
          <Undo2 className="h-4 w-4" aria-hidden />
          {COPY.toolbar.undo}
        </SceneButton>
        {!challenge && (
          <>
            <SceneButton palette={palette} onClick={clear} disabled={!examples.length && !lopsided}>
              <RotateCcw className="h-4 w-4" aria-hidden />
              {COPY.toolbar.startOver}
            </SceneButton>
            <SceneButton
              palette={palette}
              active={lopsided}
              aria-pressed={lopsided}
              onClick={toggleLopsided}
              disabled={!lopsided && !guess}
              title={!lopsided && !guess ? COPY.toolbar.predictFirst : undefined}
            >
              <Scale className="h-4 w-4" aria-hidden />
              {COPY.toolbar.lopsided}
            </SceneButton>
            <SceneButton
              palette={palette}
              onClick={fool}
              disabled={!model}
              title={model ? undefined : COPY.toolbar.foolFirst}
            >
              <Sparkles className="h-4 w-4" aria-hidden />
              {stranger ? COPY.toolbar.another : COPY.toolbar.fool}
            </SceneButton>
          </>
        )}
      </span>
    </>
  );

  const viewProps: TeachViewProps = {
    examples: training,
    lopsided,
    model,
    grade: result,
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

  const trayProps = {
    tray,
    palette,
    disabled: locked,
    hint: hintShoe?.id ?? null,
    note: lopsided ? COPY.tray.switchBack : undefined,
    onAdd: add,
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
      panel={sidePanel}
      tasks={tasks}
      share={{ headline: SHARE.headline }}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? (
        <SceneLoading />
      ) : view === "3d" ? (
        <>
          <Teach3D {...viewProps} />
          {challenge && <ChallengeHud palette={palette} challenge={game} />}
          <div data-stage-hud className="pointer-events-none absolute inset-x-0 bottom-0 p-2 sm:p-3">
            <div
              className="pointer-events-auto rounded-xl border px-2.5 py-2 backdrop-blur-md"
              style={{ borderColor: palette.line, background: "rgba(0,0,0,0.55)" }}
            >
              <Tray {...trayProps} compact />
            </div>
          </div>
        </>
      ) : (
        <>
          <TeachFlat {...viewProps} tray={<Tray {...trayProps} />} />
          {challenge && <ChallengeHud palette={palette} challenge={game} />}
        </>
      )}
    </SceneFrame>
  );
}

function ScoreCard({ grade, palette }: { grade: Grade; palette: SceneProps["palette"] }) {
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
      <p className="mb-2 text-xs" style={{ color: palette.muted }}>
        {COPY.score.note}
      </p>
      <ul className="space-y-1.5">
        {GROUPS.map((g) => {
          const s = grade.byGroup[g.kind];
          const pct = Math.round((s.correct / s.total) * 100);
          return (
            <li key={g.kind}>
              <div className="flex items-baseline justify-between gap-2 text-xs" style={{ color: palette.muted }}>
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
    </div>
  );
}
