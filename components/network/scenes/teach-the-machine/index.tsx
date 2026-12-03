"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Play, RotateCcw, Scale, Sparkles, Timer, Undo2 } from "lucide-react";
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
  GROUPS,
  LABELS,
  LOPSIDED_SET,
  STRANGERS,
  SURENESS_TEXT,
  TRAY_SIZE,
  classify,
  clampPoint,
  grade,
  makePool,
  sureness,
  train,
  type Grade,
  type Label,
  type Model,
  type Shoe,
  type Stranger,
} from "./model";
import { COPY } from "./copy";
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
  palette: SceneProps["palette"];
  brand: SceneProps["brand"];
  reducedMotion: boolean;
  onPlace: (x: number, y: number) => void;
  /** Takes one of the member's examples back off the chart. Null while the lopsided set is showing. */
  onRemove: ((id: string) => void) | null;
}

type Phase = "ready" | "running" | "won" | "timeout";

const GOAL = 90;
const CHALLENGE_GOAL = 95;

export default function TeachTheMachineScene({ brand, palette, config, onEvent }: SceneProps) {
  const challenge = config?.challenge === true;
  const rawLimit = config?.timeLimit;
  const timeLimit = typeof rawLimit === "number" && rawLimit > 0 ? Math.round(rawLimit) : 90;
  const { view, setView, support } = useSceneView();

  const [round, setRound] = useState(0);
  const pool = useMemo(() => makePool(round), [round]);
  const [examples, setExamples] = useState<Shoe[]>([]);
  const [made, setMade] = useState(0);
  const [placing, setPlacing] = useState<Label>("run");
  const [lopsided, setLopsided] = useState(false);
  const [strangerId, setStrangerId] = useState<string | null>(null);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [proofs, setProofs] = useState<Record<string, string>>({});
  // The learner's guess about the lopsided examples, made before they go in.
  const [guess, setGuess] = useState<string | null>(null);

  // Challenge
  const [phase, setPhase] = useState<Phase>("ready");
  const [startedAt, setStartedAt] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [won, setWon] = useState<{ count: number; seconds: number; percent: number } | null>(null);

  useEffect(() => {
    if (phase !== "running") return;
    const timer = setInterval(() => {
      const s = Math.floor((wallClock() - startedAt) / 1000);
      setElapsed(s);
      if (s >= timeLimit) setPhase("timeout");
    }, 500);
    return () => clearInterval(timer);
  }, [phase, startedAt, timeLimit]);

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

  const commit = (next: Shoe[]) => {
    setExamples(next);
    setLopsided(false);
    const g = grade(train(next));
    if (!challenge) {
      if (g) {
        const runs = next.filter((e) => e.label === "run").length;
        mark("first-line", COPY.proofs.firstLine(runs, next.length - runs, g.correct, g.total));
      }
      if (g && g.percent > GOAL) mark("ninety", COPY.proofs.ninety(g.percent, next.length));
      return;
    }
    if (phase === "running" && g && g.percent >= CHALLENGE_GOAL) {
      const seconds = Math.max(1, Math.floor((wallClock() - startedAt) / 1000));
      setElapsed(seconds);
      setWon({ count: next.length, seconds, percent: g.percent });
      setPhase("won");
      onEvent?.({ type: "challenge-complete", seconds });
    }
  };

  const add = (shoe: Shoe) => {
    if (locked) return;
    setStrangerId(null);
    commit([...examples, shoe]);
  };

  const place = (x: number, y: number) => {
    if (locked) return;
    const [px, py] = clampPoint(x, y);
    setMade((m) => m + 1);
    setStrangerId(null);
    commit([...examples, { id: `mine-${made}`, label: placing, kind: "custom", x: px, y: py }]);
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

  const startChallenge = () => {
    setRound((r) => r + 1);
    setExamples([]);
    setLopsided(false);
    setStrangerId(null);
    setWon(null);
    setStartedAt(wallClock());
    setElapsed(0);
    setPhase("running");
  };

  /* --------------------------------------------------------------------- */

  const score = result ? <ScoreCard grade={result} palette={palette} /> : null;
  const left = Math.max(0, timeLimit - elapsed);

  let panel: React.ReactNode;
  if (challenge && phase === "ready") {
    panel = (
      <PanelText palette={palette} title={COPY.panel.challengeTitle}>
        <p>{COPY.panel.challengeBody1(CHALLENGE_GOAL, timeLimit)}</p>
        <p>{COPY.panel.challengeBody2}</p>
        <div className="pt-2">
          <SceneButton palette={palette} tone="primary" onClick={startChallenge}>
            <Play className="h-4 w-4" aria-hidden />
            {COPY.panel.start}
          </SceneButton>
        </div>
      </PanelText>
    );
  } else if (challenge && phase === "running") {
    panel = (
      <>
        <PanelText palette={palette} title={COPY.panel.runningTitle(CHALLENGE_GOAL)}>
          <p className="flex items-center gap-2 text-2xl font-bold tabular-nums" style={{ color: left <= 10 ? palette.danger : palette.signal }}>
            <Timer className="h-5 w-5" aria-hidden />
            {COPY.panel.left(left)}
          </p>
          <p>
            {COPY.panel.soFar(examples.length)} {!model && COPY.panel.needBoth}
          </p>
          {model && result && result.percent < CHALLENGE_GOAL && <p>{COPY.panel.lookWrong}</p>}
        </PanelText>
        {score}
      </>
    );
  } else if (challenge && phase === "won" && won) {
    panel = (
      <>
        <PanelText palette={palette} title={COPY.panel.wonTitle(won.percent, won.count)}>
          <p>{COPY.panel.wonTime(won.seconds)}</p>
          <p>{won.count <= 4 ? COPY.panel.wonFew : COPY.panel.wonMore}</p>
          <div className="pt-1">
            <SceneButton palette={palette} onClick={startChallenge}>
              <RotateCcw className="h-4 w-4" aria-hidden />
              {COPY.panel.again}
            </SceneButton>
          </div>
        </PanelText>
        {score}
      </>
    );
  } else if (challenge && phase === "timeout") {
    panel = (
      <PanelText palette={palette} title={COPY.panel.timeoutTitle}>
        <p>{COPY.panel.timeoutBody(result ? `${result.percent}%` : COPY.panel.noScore)}</p>
        <div className="pt-1">
          <SceneButton palette={palette} tone="primary" onClick={startChallenge}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            {COPY.panel.tryAgain}
          </SceneButton>
        </div>
      </PanelText>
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
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? (
        <SceneLoading />
      ) : view === "3d" ? (
        <>
          <Teach3D {...viewProps} />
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
        <TeachFlat {...viewProps} tray={<Tray {...trayProps} />} />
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
