"use client";

import { useEffect, useEffectEvent, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Check, Play, RotateCcw, Timer } from "lucide-react";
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
  BUGS,
  MISSIONS,
  MISSION_BY_ID,
  cardCount,
  cellName,
  cloneProgram,
  missionMet,
  pathOf,
  sameCards,
  shuffled,
  simulate,
  toCode,
  uses,
  type At,
  type BugCase,
  type Card,
  type Cell,
  type Frame,
  type Mission,
  type MissionId,
  type Trace,
} from "./model";
import { CardTray } from "./tray";
import { CodeStepsFlat } from "./view-flat";
import { COPY } from "./copy";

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

type Phase = "ready" | "running" | "won" | "lost";
type Concept = keyof typeof COPY.concepts;

/** How long each card takes to play out during a run. */
const STEP_MS = 650;
/** Seconds each failed run costs in the challenge. */
const PENALTY = 5;
const CHALLENGE_BUGS = 3;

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
  const challenge = config.challenge === true;
  const limit = typeof config.timeLimit === "number" && config.timeLimit >= 30 ? Math.round(config.timeLimit) : 180;
  const firstMission = typeof config.mission === "string" && config.mission in MISSION_BY_ID ? (config.mission as MissionId) : "sequence";
  // "Find the bug" keeps its whole checklist on the one bugged program.
  const bugOnly = !challenge && firstMission === "bug";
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

  // The run: which frame is on show, and whether it's playing by itself.
  const [cursor, setCursor] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [runId, setRunId] = useState(0);
  const [inspect, setInspect] = useState<Cell | null>(null);

  // Challenge
  const [phase, setPhase] = useState<Phase>("ready");
  const [queue, setQueue] = useState<BugCase[]>(() => BUGS.slice(0, CHALLENGE_BUGS));
  const [bugIndex, setBugIndex] = useState(0);
  const [bugFixed, setBugFixed] = useState(false);
  const [chProgram, setChProgram] = useState<Card[]>(() => BUGS[0].program);
  const [startedAt, setStartedAt] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [failedRuns, setFailedRuns] = useState(0);
  const penalty = failedRuns * PENALTY;
  const used = elapsed + penalty;

  const bug = challenge ? queue[bugIndex] ?? queue[0] : null;
  const mission: Mission = bug ? MISSION_BY_ID[bug.mission] : MISSION_BY_ID[missionId];
  const program = challenge ? chProgram : programs[missionId];
  const trace = useMemo(() => simulate(mission, program), [mission, program]);
  const path = useMemo(() => pathOf(trace), [trace]);
  const last = trace.frames.length - 1;
  const shown = Math.min(cursor ?? 0, last);
  const frame = trace.frames[shown];
  const finished = cursor !== null && cursor >= last && last > 0;
  const failed = cursor !== null && trace.failAt !== null && shown >= trace.failAt;
  const activeAt: At | null = cursor !== null && shown > 0 ? frame.at : null;
  const failAt: At | null = failed && trace.failAt !== null ? trace.frames[trace.failAt].at : null;
  const locked = challenge && (phase !== "running" || bugFixed);
  // The bugged program waits for a guess before its first run. Editing doesn't.
  const needGuess = !challenge && mission.id === "bug" && guess === null;

  useEffect(() => {
    if (!challenge || phase !== "running") return;
    const timer = setInterval(() => {
      const s = Math.floor((wallClock() - startedAt) / 1000);
      setElapsed(s);
      if (s + penalty >= limit) {
        setPhase("lost");
        setPlaying(false);
      }
    }, 250);
    return () => clearInterval(timer);
  }, [challenge, phase, startedAt, penalty, limit]);

  const mark = (id: string, proof: string) => {
    if (done[id]) return;
    setDone((d) => ({ ...d, [id]: true }));
    setProofs((p) => ({ ...p, [id]: proof }));
    onEvent?.({ type: "task", id });
  };

  /** A run has reached its last card: score it. */
  const finish = () => {
    const ok = trace.outcome === "delivered";
    if (challenge) {
      if (phase !== "running") return;
      if (!ok) {
        const runs = failedRuns + 1;
        setFailedRuns(runs);
        if (elapsed + runs * PENALTY >= limit) setPhase("lost");
        return;
      }
      if (bugIndex + 1 >= queue.length) {
        const clock = Math.floor((wallClock() - startedAt) / 1000);
        setElapsed(clock);
        setPhase("won");
        onEvent?.({ type: "challenge-complete", seconds: Math.max(1, clock + penalty) });
      } else setBugFixed(true);
      return;
    }
    const met = missionMet(mission, program, trace);
    if (met && !missionDone[mission.id]) setMissionDone((d) => ({ ...d, [mission.id]: true }));
    // The bugged program, run as written, is the answer to the prediction.
    if (mission.id === "bug" && sameCards(program, mission.starter)) setRevealed(true);
    if (!ok) {
      if (bugOnly && mission.id === "bug") mark("bug-fail", wrongProof(trace));
      return;
    }
    if (!met) return;
    const door = cellName(mission.doors[0].x, mission.doors[0].y);
    if (mission.id === "bug") {
      mark("debug", fixProof(program, mission.starter, trace, door));
      if (bugOnly && uses(program, "ifBlocked")) mark("bug-if", COPY.proofs.bugIf(ifTurnedAt(trace)));
    } else if (!bugOnly) {
      if (mission.id === "sequence") mark("sequence", COPY.proofs.sequence(cardCount(program), door));
      else if (mission.id === "loop") mark("loop-or-if", COPY.proofs.loop(cardCount(program), trace.frames.length - 1));
      else mark("loop-or-if", COPY.proofs.decision(ifTurnedAt(trace), door));
    }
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
    if (challenge) setChProgram(next);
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
    setInspect((cur) => (cell && cur && cur.x === cell.x && cur.y === cell.y ? null : cell));
  };

  const startChallenge = () => {
    // Shuffled on click, so each run is different.
    const picked = shuffled(BUGS, Math.random).slice(0, CHALLENGE_BUGS);
    setQueue(picked);
    setBugIndex(0);
    setBugFixed(false);
    setChProgram(cloneProgram(picked[0].program));
    setFailedRuns(0);
    setStartedAt(wallClock());
    setElapsed(0);
    setInspect(null);
    stopRun();
    setPhase("running");
  };

  const nextBug = () => {
    const i = bugIndex + 1;
    if (!queue[i]) return;
    setBugIndex(i);
    setBugFixed(false);
    setChProgram(cloneProgram(queue[i].program));
    setInspect(null);
    stopRun();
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
  const M = COPY.missions[challenge ? "bug" : mission.id];
  // In the challenge any delivery counts; in the missions the right card has to be used too.
  const met = challenge ? trace.outcome === "delivered" : missionMet(mission, program, trace);

  let story: React.ReactNode;
  if (finished && trace.outcome === "delivered") {
    story = met ? (
      <PanelText palette={palette} title={P.delivered}>
        <p style={{ color: palette.text }}>{challenge ? COPY.challenge.fixed : COPY.wins[mission.id]}</p>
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
        {(challenge || mission.id === "bug") && <p>{M.hint}</p>}
        <p>{P.debugTip}</p>
      </PanelText>
    );
  } else if (finished && trace.outcome === "unfinished") {
    story = (
      <PanelText palette={palette} title={P.unfinishedTitle}>
        <p>{COPY.failWhy.unfinished}</p>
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
      <PanelText palette={palette} title={challenge && bug ? COPY.challenge.bugOf(bugIndex + 1, queue.length) : M.title}>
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
  if (challenge && phase === "ready") {
    panel = (
      <PanelText palette={palette} title={COPY.challenge.readyTitle}>
        <p>{COPY.challenge.readyIntro(limit)}</p>
        <p>{COPY.challenge.readyRules(PENALTY)}</p>
        <div className="pt-2">
          <SceneButton palette={palette} tone="primary" onClick={startChallenge}>
            <Play className="h-4 w-4" aria-hidden />
            {COPY.challenge.start}
          </SceneButton>
        </div>
      </PanelText>
    );
  } else if (challenge && phase === "won") {
    panel = (
      <PanelText palette={palette} title={COPY.challenge.wonTitle(Math.max(1, used))}>
        {failedRuns > 0 && <p>{COPY.challenge.wonPenalty(penalty, failedRuns)}</p>}
        <p>{COPY.challenge.wonWhy}</p>
        <div className="pt-1">
          <SceneButton palette={palette} onClick={startChallenge}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            {COPY.challenge.again}
          </SceneButton>
        </div>
      </PanelText>
    );
  } else if (challenge && phase === "lost") {
    panel = (
      <PanelText palette={palette} title={COPY.challenge.lostTitle}>
        <p>{COPY.challenge.lostWhy}</p>
        <div className="pt-1">
          <SceneButton palette={palette} tone="primary" onClick={startChallenge}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            {COPY.challenge.tryAgain}
          </SceneButton>
        </div>
      </PanelText>
    );
  } else {
    const allDone = MISSIONS.every((m) => missionDone[m.id]);
    const ask = COPY.predict;
    panel = (
      <>
        {!challenge && mission.id === "bug" && (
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
        {challenge && (
          <p className="flex items-center gap-2 text-2xl font-bold tabular-nums" style={{ color: limit - used <= 15 ? palette.danger : palette.signal }}>
            <Timer className="h-5 w-5" aria-hidden />
            {COPY.challenge.left(Math.max(0, limit - used))}
          </p>
        )}
        {story}
        {challenge && bugFixed && (
          <div>
            <SceneButton palette={palette} tone="primary" onClick={nextBug}>
              {COPY.challenge.bugOf(bugIndex + 2, queue.length)}
            </SceneButton>
          </div>
        )}
        {!challenge && finished && met && (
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
        {!challenge && words}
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
  const tasks: SceneTask[] = challenge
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

  const toolbar = challenge ? (
    <>
      <span className="text-sm font-semibold" style={{ color: palette.text }}>
        {COPY.challenge.bugOf(Math.min(bugIndex + 1, queue.length), queue.length)}
      </span>
      {phase === "running" && (
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums" style={{ color: palette.signal }}>
          <Timer className="h-4 w-4" aria-hidden />
          {COPY.challenge.left(Math.max(0, limit - used))}
        </span>
      )}
      {failedRuns > 0 && (
        <span className="text-sm tabular-nums" style={{ color: palette.danger }}>
          {COPY.challenge.penalty(penalty, failedRuns)}
        </span>
      )}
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

  const tray = (
    <CardTray
      program={program}
      palette={palette}
      activeAt={activeAt}
      failAt={failAt}
      locked={locked}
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
      title={challenge ? COPY.title.challenge : COPY.title.explore}
      view={view}
      onViewChange={setView}
      canUse3D={support.webgl}
      toolbar={toolbar}
      panel={panel}
      tasks={tasks}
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
              <div data-stage-hud className="pointer-events-none absolute inset-x-2 top-2 flex sm:inset-x-3 sm:top-3" aria-hidden>
                <p
                  className="rounded-lg border px-3 py-1.5 text-sm font-semibold backdrop-blur-md"
                  style={{ borderColor: failed ? palette.danger : palette.line, background: "rgba(0,0,0,0.55)", color: failed ? palette.danger : palette.text }}
                >
                  {narration}
                </p>
              </div>
            </div>
          ) : (
            <CodeStepsFlat {...viewProps} />
          )}
        </div>
      </div>
    </SceneFrame>
  );
}
