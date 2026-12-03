"use client";

import { useEffect, useEffectEvent, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Check, RotateCcw } from "lucide-react";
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
  MISSIONS,
  MISSION_BY_ID,
  cardCount,
  cellName,
  challengeBugs,
  cloneProgram,
  missionMet,
  pathOf,
  sameCards,
  simulate,
  toCode,
  uses,
  type At,
  type Card,
  type Cell,
  type Frame,
  type Mission,
  type MissionId,
  type Trace,
} from "./model";
import { CardTray } from "./tray";
import { CodeStepsFlat } from "./view-flat";
import { COPY, SHARE } from "./copy";

const CodeSteps3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

export interface CodeViewProps {
  mission: Mission;
  trace: Trace;
  /** The frame on show: null before a run starts (the robot waits at the start). */
  cursor: number | null;
  frame: Frame;
  /** Every tile the program will pass through, in order. */
  path: Cell[];
  /** True once a failure is on show. */
  failed: boolean;
  /** Changes every time a failure is shown, so the robot shakes once per failure. */
  failKey: string | null;
  inspect: Cell | null;
  narration: string;
  locked: boolean;
  palette: SceneProps["palette"];
  brand: SceneProps["brand"];
  reducedMotion: boolean;
  onInspect: (cell: Cell | null) => void;
  onStep: () => void;
}

type Concept = keyof typeof COPY.concepts;

/** How long each card takes to play out during a run. */
const STEP_MS = 650;

/** One challenge round: which bug is up, whether it's fixed, the program as edited, and what each fix was. */
interface RoundState {
  round: number;
  index: number;
  fixed: boolean;
  program: Card[];
  fixes: string[];
}

const PREDICT_OPTIONS = [...COPY.predict.options];

function startingPrograms(): Record<MissionId, Card[]> {
  return { sequence: [], loop: [], decision: [], bug: MISSION_BY_ID.bug.starter };
}

/** Where an If card first turned the robot, as a tile name, or null if it never had to. */
function ifTurnedAt(trace: Trace): string | null {
  const f = trace.frames.find((fr) => fr.event === "checkTurn");
  return f ? cellName(f.state.x, f.state.y) : null;
}

/** How the bug fix went, in words: the one card that changed, if only one did. */
function fixProof(program: Card[], starter: Card[], trace: Trace, door: string): string {
  const changed = program.length === starter.length ? program.flatMap((c, i) => (sameCards([c], [starter[i]]) ? [] : [i])) : [];
  if (changed.length === 1) {
    const i = changed[0];
    return COPY.proofs.fixedCard(i + 1, COPY.cards[starter[i].kind], COPY.cards[program[i].kind], door);
  }
  return COPY.proofs.fixed(trace.frames.length - 1, door);
}

/** What fixed a challenge bug, in words, for the list after the round. */
function challengeFix(n: number, program: Card[], starter: Card[], trace: Trace): string {
  const C = COPY.challenge;
  const changed = program.length === starter.length ? program.flatMap((c, i) => (sameCards([c], [starter[i]]) ? [] : [i])) : [];
  if (changed.length === 1) {
    const i = changed[0];
    const from = starter[i];
    const to = program[i];
    if (from.kind !== "repeat" && to.kind !== "repeat") return C.fixCard(n, i + 1, COPY.cards[from.kind], COPY.cards[to.kind]);
    if (from.kind === "repeat" && to.kind === "repeat") return C.fixInside(n, i + 1);
  }
  if (program.length === starter.length - 1) return C.fixRemoved(n, trace.frames.length - 1);
  return C.fixOther(n, trace.frames.length - 1);
}

/** Where a run went wrong, in words, for the "see where it goes wrong" task. */
function wrongProof(trace: Trace): string {
  const W = COPY.proofs.wrong;
  if (trace.failAt === null) return COPY.proofs.wentWrong(trace.frames.length - 1, trace.outcome === "tooLong" ? W.tooLong : W.unfinished);
  const f = trace.frames[trace.failAt];
  const fail = trace.outcome === "delivered" ? "crash" : trace.outcome;
  return COPY.proofs.wentWrong(trace.failAt, fail === "crash" ? W.crash(COPY.blockers[f.blocker ?? "edge"]) : W[fail]);
}

/** One line saying what the robot just did, in the words the tray uses. */
function narrate(trace: Trace, cursor: number | null): string {
  const f = trace.frames[Math.min(cursor ?? 0, trace.frames.length - 1)];
  const at = cellName(f.state.x, f.state.y);
  if (!cursor) return COPY.start(at, COPY.facing[f.state.dir]);
  if (f.fail) {
    return f.fail === "crash" ? COPY.failures.crash(COPY.blockers[f.blocker ?? "edge"]) : (COPY.failures[f.fail] as string);
  }
  let line = "";
  switch (f.event) {
    case "move":
      line = COPY.events.move(at);
      break;
    case "turnLeft":
      line = COPY.events.turnLeft(COPY.facing[f.state.dir]);
      break;
    case "turnRight":
      line = COPY.events.turnRight(COPY.facing[f.state.dir]);
      break;
    case "pickup":
      line = COPY.events.pickup(f.state.carrying);
      break;
    case "dropoff":
      line = COPY.events.dropoff(f.state.delivered.filter((d) => !d).length);
      break;
    case "checkTurn":
      line = COPY.events.checkTurn;
      break;
    case "checkClear":
      line = COPY.events.checkClear;
      break;
  }
  if (cursor === trace.frames.length - 1 && trace.outcome === "unfinished") line = `${line} ${COPY.failures.unfinished}`;
  return line;
}

export default function CodeStepsScene({ config, brand, palette, onEvent }: SceneProps) {
  const challengeMode = config.challenge === true;
  const firstMission = typeof config.mission === "string" && config.mission in MISSION_BY_ID ? (config.mission as MissionId) : "sequence";
  // "Find the bug" keeps its whole checklist on the one bugged program.
  const bugOnly = !challengeMode && firstMission === "bug";
  const { view, setView, support } = useSceneView();

  const [missionId, setMissionId] = useState<MissionId>(firstMission);
  const [programs, setPrograms] = useState<Record<MissionId, Card[]>>(startingPrograms);
  const [missionDone, setMissionDone] = useState<Partial<Record<MissionId, boolean>>>({});
  const [done, setDone] = useState<Record<string, boolean>>({});
  /** What the run that ticked each task showed, for the "What you just proved" card. */
  const [proofs, setProofs] = useState<Record<string, string>>({});
  // The guess before running the bugged program as written, and whether a run has shown the answer.
  const [guess, setGuess] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);

  // Challenge: the shared clock and rules. Each round draws three bugs from
  // its number; what the learner does belongs to that round, so a new round
  // starts clean without an effect.
  const challenge = useChallenge(onEvent);
  const queue = useMemo(() => challengeBugs(challenge.round), [challenge.round]);
  const [roundOf, setRoundOf] = useState<RoundState | null>(null);
  const ch: RoundState =
    roundOf && roundOf.round === challenge.round
      ? roundOf
      : { round: challenge.round, index: 0, fixed: false, program: queue[0].program, fixes: [] };
  // The run on show belongs to one program: a new bug or a new round starts with none.
  const runKey = challengeMode ? `${challenge.round}-${ch.index}` : "practice";
  const [hintKey, setHintKey] = useState<string | null>(null);

  // The run: which frame is on show, and whether it's playing by itself.
  const [cursorOf, setCursorOf] = useState<{ key: string; at: number | null }>({ key: "", at: null });
  const cursor = cursorOf.key === runKey ? cursorOf.at : null;
  const setCursor = (at: number | null) => setCursorOf({ key: runKey, at });
  const [playKey, setPlayKey] = useState<string | null>(null);
  const playing = playKey === runKey && (!challengeMode || challenge.phase === "running");
  const setPlaying = (on: boolean) => setPlayKey(on ? runKey : null);
  const [runId, setRunId] = useState(0);
  const [inspectOf, setInspectOf] = useState<{ key: string; cell: Cell | null }>({ key: "", cell: null });
  const inspect = inspectOf.key === runKey ? inspectOf.cell : null;
  const setInspect = (cell: Cell | null) => setInspectOf({ key: runKey, cell });

  const bug = challengeMode ? queue[ch.index] ?? queue[0] : null;
  const mission: Mission = bug ? MISSION_BY_ID[bug.mission] : MISSION_BY_ID[missionId];
  const program = challengeMode ? ch.program : programs[missionId];
  const trace = useMemo(() => simulate(mission, program), [mission, program]);
  const path = useMemo(() => pathOf(trace), [trace]);
  const last = trace.frames.length - 1;
  const shown = Math.min(cursor ?? 0, last);
  const frame = trace.frames[shown];
  const finished = cursor !== null && cursor >= last && last > 0;
  const failed = cursor !== null && trace.failAt !== null && shown >= trace.failAt;
  const activeAt: At | null = cursor !== null && shown > 0 ? frame.at : null;
  const failAt: At | null = failed && trace.failAt !== null ? trace.frames[trace.failAt].at : null;
  const locked = challengeMode && (challenge.phase !== "running" || ch.fixed);
  // The bugged program waits for a guess before its first run. Editing doesn't.
  const needGuess = !challengeMode && mission.id === "bug" && guess === null;
  // The hint names the wrong card, and it glows in the tray until the program is edited.
  const hintOn = challengeMode && !!bug && hintKey === runKey && challenge.phase === "running" && !ch.fixed;
  const hintAt = hintOn && bug && sameCards(program, bug.program) ? bug.wrong : null;

  /** Ticks a task. True if it wasn't done before (the checklist then plays its own tone). */
  const mark = (id: string, proof: string) => {
    if (done[id]) return false;
    setDone((d) => ({ ...d, [id]: true }));
    setProofs((p) => ({ ...p, [id]: proof }));
    onEvent?.({ type: "task", id });
    return true;
  };

  /** A run has reached its last card: score it. */
  const finish = () => {
    const ok = trace.outcome === "delivered";
    if (challengeMode) {
      if (challenge.phase !== "running" || !bug || ch.fixed) return;
      // A run that doesn't deliver is a wrong move.
      if (!ok) {
        challenge.wrong();
        return;
      }
      const fixes = [...ch.fixes, challengeFix(ch.index + 1, program, bug.program, trace)];
      setRoundOf({ ...ch, fixed: true, fixes });
      if (ch.index + 1 >= queue.length) challenge.win();
      else cue("right");
      return;
    }
    const met = missionMet(mission, program, trace);
    if (met && !missionDone[mission.id]) setMissionDone((d) => ({ ...d, [mission.id]: true }));
    // The bugged program, run as written, is the answer to the prediction (the prediction card sounds it).
    const asWritten = mission.id === "bug" && sameCards(program, mission.starter);
    if (asWritten) setRevealed(true);
    if (!ok) {
      const ticked = bugOnly && mission.id === "bug" && mark("bug-fail", wrongProof(trace));
      if (!ticked && !(asWritten && !revealed)) cue("wrong");
      return;
    }
    if (!met) return;
    const door = cellName(mission.doors[0].x, mission.doors[0].y);
    let ticked = false;
    if (mission.id === "bug") {
      ticked = mark("debug", fixProof(program, mission.starter, trace, door));
      if (bugOnly && uses(program, "ifBlocked")) ticked = mark("bug-if", COPY.proofs.bugIf(ifTurnedAt(trace))) || ticked;
    } else if (!bugOnly) {
      if (mission.id === "sequence") ticked = mark("sequence", COPY.proofs.sequence(cardCount(program), door));
      else if (mission.id === "loop") ticked = mark("loop-or-if", COPY.proofs.loop(cardCount(program), trace.frames.length - 1));
      else ticked = mark("loop-or-if", COPY.proofs.decision(ifTurnedAt(trace), door));
    }
    // A mission done again, with nothing new to tick, still sounds right.
    if (!ticked) cue("right");
  };

  /** Shows the next frame. From the end (or before a run) it starts over at the first card. */
  const advance = () => {
    if (last === 0) {
      setPlaying(false);
      return;
    }
    const next = cursor === null || cursor >= last ? 1 : cursor + 1;
    if (next === 1) setRunId((r) => r + 1);
    setCursor(next);
    if (next >= last) {
      setPlaying(false);
      finish();
    }
  };

  const tick = useEffectEvent(() => advance());
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(tick, STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, cursor]);

  const stopRun = () => {
    setCursor(null);
    setPlaying(false);
  };

  const run = () => {
    if (locked || needGuess || !program.length) return;
    setRunId((r) => r + 1);
    setCursor(0);
    setPlaying(true);
  };

  const step = () => {
    if (locked || needGuess || !program.length) return;
    setPlaying(false);
    advance();
  };

  const setProgram = (next: Card[]) => {
    if (locked) return;
    stopRun();
    if (challengeMode) setRoundOf({ ...ch, program: next });
    else setPrograms((p) => ({ ...p, [missionId]: next }));
  };

  const chooseMission = (id: MissionId) => {
    stopRun();
    setInspect(null);
    setMissionId(id);
  };

  const resetMission = () => {
    stopRun();
    setPrograms((p) => ({ ...p, [missionId]: cloneProgram(MISSION_BY_ID[missionId].starter) }));
  };

  const nextMission = () => {
    const i = MISSIONS.findIndex((m) => m.id === missionId);
    const after = [...MISSIONS.slice(i + 1), ...MISSIONS.slice(0, i)].find((m) => !missionDone[m.id]);
    if (after) chooseMission(after.id);
  };

  const onInspect = (cell: Cell | null) => {
    setInspect(cell && inspect && inspect.x === cell.x && inspect.y === cell.y ? null : cell);
  };

  /** The next bug in this round. The run and the hint belong to the bug, so both start fresh. */
  const nextBug = () => {
    const i = ch.index + 1;
    if (!queue[i]) return;
    setRoundOf({ ...ch, index: i, fixed: false, program: queue[i].program });
  };

  /* --------------------------------------------------------------------- */

  const narration = narrate(trace, cursor);
  const failKey = failed ? `${runId}-${trace.failAt}` : null;

  // Which of the lesson's words is in play right now.
  let concept: Concept;
  if (failed) concept = "bug";
  else if (cursor !== null && frame.at?.pass) concept = "loop";
  else if (cursor !== null && frame.kind === "ifBlocked") concept = "decision";
  else if (cursor !== null) concept = "sequence";
  else concept = mission.id === "loop" ? "loop" : mission.id === "decision" ? "decision" : mission.id === "bug" ? "debugging" : "sequence";

  const P = COPY.panel;
  // In the challenge every program is a bug hunt, whichever map it's on.
  const M = COPY.missions[challengeMode ? "bug" : mission.id];
  // In the challenge any delivery counts; in the missions the right card has to be used too.
  const met = challengeMode ? trace.outcome === "delivered" : missionMet(mission, program, trace);

  let story: React.ReactNode;
  if (finished && trace.outcome === "delivered") {
    story = met ? (
      <PanelText palette={palette} title={P.delivered}>
        <p style={{ color: palette.text }}>{challengeMode ? COPY.challenge.fixed : COPY.wins[mission.id]}</p>
      </PanelText>
    ) : (
      <PanelText palette={palette} title={P.deliveredBut}>
        <p>{mission.needs === "repeat" ? P.needsRepeat : P.needsIf}</p>
      </PanelText>
    );
  } else if (failed && trace.failAt !== null) {
    const f = trace.frames[trace.failAt];
    story = (
      <PanelText palette={palette} title={P.stoppedAt(trace.failAt)}>
        <p style={{ color: palette.danger }}>{narration}</p>
        <p>{COPY.failWhy[f.fail ?? "crash"]}</p>
        {challengeMode && <p>{COPY.challenge.wrongRun}</p>}
        {(challengeMode || mission.id === "bug") && <p>{M.hint}</p>}
        <p>{P.debugTip}</p>
      </PanelText>
    );
  } else if (finished && trace.outcome === "unfinished") {
    story = (
      <PanelText palette={palette} title={P.unfinishedTitle}>
        <p>{COPY.failWhy.unfinished}</p>
        {challengeMode && <p>{COPY.challenge.wrongRun}</p>}
      </PanelText>
    );
  } else if (cursor !== null && cursor > 0 && frame.kind) {
    story = (
      <PanelText palette={palette} title={P.stepTitle(cursor, COPY.cards[frame.kind])}>
        <p style={{ color: palette.text }}>{narration}</p>
        {frame.at?.pass && <p>{P.pass(frame.at.pass)}</p>}
      </PanelText>
    );
  } else {
    story = (
      <PanelText palette={palette} title={challengeMode && bug ? COPY.challenge.bugOf(ch.index + 1, queue.length) : M.title}>
        <p>{M.goal}</p>
        <p>{M.hint}</p>
        {view === "3d" && <p>{P.tapRobot}</p>}
      </PanelText>
    );
  }

  const code = toCode(program);
  const codeBlock = (
    <div>
      <p className="mb-1.5 text-sm font-semibold" style={{ color: palette.muted }}>
        {P.code}
      </p>
      <pre
        className="overflow-x-auto rounded-lg border px-3 py-2 font-mono text-[13px] leading-relaxed"
        style={{ borderColor: palette.line, background: palette.bg, color: palette.text }}
      >
        {code.length === 0 ? (
          <span style={{ color: palette.muted }}>{P.codeEmpty}</span>
        ) : (
          code.map((line, i) => {
            // A repeat's header line stays lit while any card inside it runs.
            const on = !!activeAt && activeAt.card === line.card && (line.header || activeAt.inner === line.inner);
            const bad = !!failAt && failAt.card === line.card && failAt.inner === line.inner;
            return (
              <span
                key={i}
                className="-mx-1 block rounded px-1"
                style={{
                  paddingLeft: `calc(${line.indent * 2}ch + 0.25rem)`,
                  background: bad ? `${palette.danger}33` : on ? `${palette.signal}26` : "transparent",
                  color: bad ? palette.danger : on ? palette.signal : palette.text,
                }}
              >
                {line.text}
              </span>
            );
          })
        )}
      </pre>
    </div>
  );

  const words = (
    <div>
      <p className="mb-1.5 text-sm font-semibold" style={{ color: palette.muted }}>
        {P.words}
      </p>
      <dl className="space-y-1 text-sm">
        {(Object.keys(COPY.concepts) as Concept[]).map((k) => {
          const on = k === concept || (k === "debugging" && concept === "bug");
          return (
            <div key={k} className="border-l-2 pl-2" style={{ borderColor: on ? palette.signal : "transparent" }}>
              <dt className="inline font-semibold" style={{ color: on ? palette.text : palette.muted }}>
                {COPY.concepts[k].word}:{" "}
              </dt>
              <dd className="inline" style={{ color: on ? palette.text : palette.muted }}>
                {COPY.concepts[k].meaning}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );

  let panel: React.ReactNode;
  if (challengeMode) {
    const C = COPY.challenge;
    panel = (
      <ChallengePanel
        palette={palette}
        challenge={challenge}
        title={C.readyTitle}
        rules={
          <>
            <p>{C.readyIntro}</p>
            <p>{C.readyRules}</p>
          </>
        }
        running={
          <>
            {story}
            {ch.fixed && (
              <div>
                <SceneButton palette={palette} tone="primary" onClick={nextBug}>
                  {C.nextBug(ch.index + 2, queue.length)}
                </SceneButton>
              </div>
            )}
            {hintOn && bug && (
              <p className="text-sm" style={{ color: palette.signal }}>
                {C.hintCard(bug.wrong.card + 1, bug.wrong.inner === null ? null : bug.wrong.inner + 1)}
              </p>
            )}
            {codeBlock}
          </>
        }
        wonBody={
          <>
            <p>{C.wonFixes}</p>
            <ul className="list-disc space-y-0.5 pl-5">
              {ch.fixes.map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
            <p>{C.wonWhy}</p>
          </>
        }
        failedBody={
          <>
            <p>{C.lostWhy}</p>
            <p>{C.lostNext}</p>
          </>
        }
        hintLabel={C.hint}
        onHint={ch.fixed ? undefined : () => setHintKey(runKey)}
      />
    );
  } else {
    const allDone = MISSIONS.every((m) => missionDone[m.id]);
    const ask = COPY.predict;
    panel = (
      <>
        {mission.id === "bug" && (
          <PredictCard
            palette={palette}
            question={ask.question}
            options={PREDICT_OPTIONS}
            picked={guess}
            onPick={setGuess}
            answer={revealed ? ask.answer : null}
            explain={ask.explain}
          />
        )}
        {story}
        {finished && met && (
          <div>
            {allDone ? (
              <p className="text-sm" style={{ color: palette.muted }}>
                {P.allDone}
              </p>
            ) : (
              <SceneButton palette={palette} tone="primary" onClick={nextMission}>
                {P.next}
              </SceneButton>
            )}
          </div>
        )}
        {words}
        {codeBlock}
      </>
    );
  }

  // The prediction's line goes with the task its reveal ticks: seeing it go wrong, or (with every mission) fixing it.
  const predicted = predictionProof(PREDICT_OPTIONS, guess, revealed ? COPY.predict.answer : null);
  const task = (id: string, label: string, withPrediction = false): SceneTask => ({
    id,
    label,
    done: !!done[id],
    proof: done[id] ? [proofs[id], withPrediction && predicted].filter(Boolean).join(" ") : undefined,
  });
  const tasks: SceneTask[] = challengeMode
    ? []
    : bugOnly
      ? [
          task("bug-fail", COPY.tasks.bugFail, true),
          task("debug", COPY.tasks.debug),
          task("bug-if", COPY.tasks.bugIf),
        ]
      : [
          task("sequence", COPY.tasks.sequence),
          task("loop-or-if", COPY.tasks.loopOrIf),
          task("debug", COPY.tasks.debug, true),
        ];

  const toolbar = challengeMode ? (
    <>
      <span className="text-sm font-semibold" style={{ color: palette.text }}>
        {COPY.challenge.bugOf(Math.min(ch.index + 1, queue.length), queue.length)}
      </span>
    </>
  ) : (
    <>
      <span className="sr-only">{COPY.toolbar.missions}</span>
      {MISSIONS.map((m) => (
        <SceneButton key={m.id} palette={palette} active={m.id === missionId} aria-pressed={m.id === missionId} onClick={() => chooseMission(m.id)}>
          {missionDone[m.id] && <Check className="h-4 w-4" aria-hidden style={{ color: m.id === missionId ? palette.bg : palette.ok }} />}
          {COPY.missions[m.id].tab}
          {missionDone[m.id] && <span className="sr-only"> (done)</span>}
        </SceneButton>
      ))}
      <SceneButton palette={palette} className="ml-auto" onClick={resetMission} disabled={program.length === 0 && MISSION_BY_ID[missionId].starter.length === 0}>
        <RotateCcw className="h-4 w-4" aria-hidden />
        {COPY.toolbar.reset}
      </SceneButton>
    </>
  );

  const viewProps: CodeViewProps = {
    mission,
    trace,
    cursor,
    frame,
    path,
    failed,
    failKey,
    inspect,
    narration,
    locked,
    palette,
    brand,
    reducedMotion: support.reducedMotion,
    onInspect,
    onStep: step,
  };

  // While a round runs, the clock sits top-right on the stage: what the lab draws there makes room.
  const hudRoom = challengeMode && challenge.phase === "running";

  const tray = (
    <CardTray
      program={program}
      palette={palette}
      activeAt={activeAt}
      failAt={failAt}
      locked={locked}
      lockedText={challengeMode && ch.fixed && challenge.phase === "running" ? COPY.tray.lockedFixed : undefined}
      hintAt={hintAt}
      runBlocked={needGuess}
      playing={playing}
      onChange={setProgram}
      onRun={run}
      onStep={step}
      onStop={stopRun}
    />
  );

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title={challengeMode ? COPY.title.challenge : COPY.title.explore}
      view={view}
      onViewChange={setView}
      canUse3D={support.webgl}
      toolbar={toolbar}
      panel={panel}
      tasks={tasks}
      share={{ headline: SHARE.headline }}
      height="auto"
    >
      <div className="flex flex-col md:flex-row">
        <div
          className="order-2 border-t md:order-1 md:max-h-[clamp(340px,58vh,640px)] md:w-[280px] md:shrink-0 md:overflow-y-auto md:border-r md:border-t-0"
          style={{ borderColor: palette.line, background: palette.panel }}
        >
          {tray}
        </div>
        <div className="relative order-1 min-w-0 flex-1 md:order-2">
          {!support.ready ? (
            <SceneLoading />
          ) : view === "3d" ? (
            <div className="relative h-[clamp(340px,58vh,640px)]">
              <CodeSteps3D {...viewProps} />
              <div
                data-stage-hud
                className={`pointer-events-none absolute inset-x-2 top-2 flex sm:inset-x-3 sm:top-3 ${hudRoom ? "pr-40 sm:pr-44" : ""}`}
                aria-hidden
              >
                <p
                  className="rounded-lg border px-3 py-1.5 text-sm font-semibold backdrop-blur-md"
                  style={{ borderColor: failed ? palette.danger : palette.line, background: "rgba(0,0,0,0.55)", color: failed ? palette.danger : palette.text }}
                >
                  {narration}
                </p>
              </div>
            </div>
          ) : (
            <div className={hudRoom ? "pt-20" : undefined} style={{ background: palette.bg }}>
              <CodeStepsFlat {...viewProps} />
            </div>
          )}
        </div>
      </div>
      <ChallengeHud palette={palette} challenge={challenge} />
    </SceneFrame>
  );
}
