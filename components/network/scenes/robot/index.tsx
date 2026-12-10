"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Lightbulb, Play, RotateCcw } from "lucide-react";
import {
  PanelText,
  PredictCard,
  SceneButton,
  SceneFrame,
  SceneLoading,
  predictionProof,
  useSceneView,
  type SceneTask,
  frameClock,
} from "../shared";
import { ChallengeHud, ChallengePanel, useChallenge } from "../challenge";
import { cue } from "../feedback";
import type { SceneProps } from "../theme";
import { COPY, SHARE } from "./copy";
import { RobotFlat, Readout, SensorCard } from "./view-flat";
import { RuleEditor } from "./rule-editor";
import {
  ACTIONS,
  DEFAULT_WORLD,
  DT,
  HZ,
  MISSIONS,
  SENSOR_IDS,
  SENSOR_OF,
  challengeRound,
  fmtDistance,
  lampHidden,
  missingRule,
  placeThing,
  runToEnd,
  startState,
  step,
  type Mission,
  type MissionId,
  type Movable,
  type Program,
  type SensorId,
  type SensorKind,
  type SimState,
  type World,
} from "./model";

const Robot3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

/** Something that can be pointed at or focused: a sensor on the robot, the lamp or the block. */
export type HoverId = SensorId | Movable;

export interface RobotViewProps {
  sim: SimState;
  mission: Mission;
  program: Program;
  /** Where the lamp and the block are. */
  world: World;
  running: boolean;
  palette: SceneProps["palette"];
  brand: SceneProps["brand"];
  reducedMotion: boolean;
  /** True when the lamp and the block may be moved: not during a run, and never in the challenge. */
  canMove: boolean;
  /** The sensor whose card is open. */
  sensor: SensorId | null;
  /** What's under the pointer or holding keyboard focus, shared by both views. */
  hover: HoverId | null;
  /** Opens a sensor's card, or closes it if it's already open. */
  onSensor: (id: SensorId) => void;
  onHover: (id: HoverId, on: boolean) => void;
  /** Asks to put the lamp or the block near (x, y), in meters. False if it couldn't move. */
  onMove: (what: Movable, x: number, y: number) => boolean;
  /** Someone tried to move the lamp or the block while that isn't allowed. */
  onLocked: () => void;
}

const PRACTICE: MissionId[] = ["wall", "line", "light"];
const START_PROGRAM: Program = { rules: [], otherwise: "forward" };
/**
 * The challenge clock runs longer than the shared three minutes: every round
 * starts from an empty program, and each run plays out in real time (up to
 * 30 seconds of battery), so a few honest tries take longer than in a lab
 * where a wrong move is one tap.
 */
const ROBOT_LIMIT_SECONDS = 240;

export default function RobotScene({ config, brand, palette, onEvent }: SceneProps) {
  const challengeMode = config.challenge === true;
  const first: MissionId = PRACTICE.includes(config.mission as MissionId) ? (config.mission as MissionId) : "wall";
  const { view, setView, support } = useSceneView();

  // The challenge: the shared clock and rules. Each round draws its own layout
  // and start from the round number, and the program and the run belong to the
  // round they were made in, so a new round starts clean without an effect.
  const challenge = useChallenge(onEvent, { limit: ROBOT_LIMIT_SECONDS });
  const round = challengeMode ? challenge.round : 0;
  const drawn = useMemo(() => challengeRound(challenge.round), [challenge.round]);

  const [missionId, setMissionId] = useState<MissionId>(first);
  const mission = challengeMode ? drawn.mission : MISSIONS[missionId];
  const [programOf, setProgramOf] = useState<{ round: number; program: Program }>({ round: 0, program: START_PROGRAM });
  const program = programOf.round === round ? programOf.program : START_PROGRAM;
  const setProgram = (next: Program) => setProgramOf({ round, program: next });
  // In the challenge the learner can't move things: each round has its own layout.
  const [practiceWorld, setWorld] = useState<World>(DEFAULT_WORLD);
  const world = challengeMode ? drawn.world : practiceWorld;
  const [simOf, setSimOf] = useState<{ round: number; sim: SimState } | null>(null);
  const sim = simOf && simOf.round === round ? simOf.sim : startState(mission, world);
  const setSim = (next: SimState) => setSimOf({ round, sim: next });
  const [running, setRunning] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [done, setDone] = useState<Record<string, boolean>>({});
  /** What the run that ticked each task showed, for the "What you just proved" card. */
  const [proofs, setProofs] = useState<Record<string, string>>({});
  // The guess before the first run on "Stop before the wall", and whether a run has shown the answer.
  const [guess, setGuess] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  // The first run on "Stop before the wall" waits for a guess. Nothing else does.
  const needGuess = !challengeMode && missionId === "wall" && guess === null;
  const [used, setUsed] = useState<SensorKind[]>([]);
  const [sensor, setSensor] = useState<SensorId | null>(null);
  const [hover, setHover] = useState<HoverId | null>(null);
  /** Why the lamp or the block wouldn't move, after someone tried. */
  const [notice, setNotice] = useState<string | null>(null);
  const frame = useRef<number | null>(null);
  // Mirrors of `done` and `used` for the animation loop, which outlives the render that started it.
  const doneRef = useRef<Set<string>>(new Set());
  const usedRef = useRef<Set<SensorKind>>(new Set());

  // The hint, for the round it was taken in.
  const [hintRound, setHintRound] = useState(-1);
  const hinting = challengeMode && hintRound === challenge.round && challenge.phase === "running";
  // The latest challenge, for a run's animation loop, which outlives the render that started it:
  // a run that ends after the clock ran out, or after a hint, must see that.
  const challengeRef = useRef(challenge);
  useEffect(() => {
    challengeRef.current = challenge;
  }, [challenge]);

  useEffect(() => () => void (frame.current && cancelAnimationFrame(frame.current)), []);

  /** Ticks a task. True if it wasn't done before (the checklist then plays its own tone). */
  const mark = (id: string, proof: string) => {
    if (doneRef.current.has(id)) return false;
    doneRef.current.add(id);
    setDone((d) => ({ ...d, [id]: true }));
    setProofs((p) => ({ ...p, [id]: proof }));
    onEvent?.({ type: "task", id });
    return true;
  };

  const stopLoop = () => {
    if (frame.current) cancelAnimationFrame(frame.current);
    frame.current = null;
    setRunning(false);
  };

  const finish = (end: SimState, m: Mission, prog: Program, layout: World) => {
    for (const k of end.fired) usedRef.current.add(k);
    setUsed([...usedRef.current]);
    if (challengeMode) {
      // Solving it reports the time (the shared clock, across every run of this round);
      // any other ending (a touch, getting stuck, the battery, or reaching it blind) is a wrong move.
      const c = challengeRef.current;
      if (c.phase !== "running") return;
      if (end.outcome?.ok) c.win();
      else c.wrong();
      return;
    }
    const seconds = (end.ticks / HZ).toFixed(1);
    // The prediction: a run that drove into the wall with no distance rule firing is the answer, seen.
    // The prediction card plays its own tone for that, so this run makes no other sound.
    const reveal = m.id === "wall" && end.touched === "wall" && !end.fired.includes("distance");
    if (reveal) setRevealed(true);
    if (!end.outcome?.ok) {
      if (!reveal || revealed) cue("wrong");
      return;
    }
    let ticked = false;
    if (m.id === "wall" && end.readings.ahead) {
      const when = end.rule >= 0 ? prog.rules[end.rule]?.when : null;
      const rule = when && SENSOR_OF[when] === "distance" ? end.rule + 1 : null;
      ticked = mark("stop", COPY.proofs.stop(fmtDistance(end.readings.distance), COPY.outcomes.things[end.readings.ahead], rule));
    }
    if (m.id === "line") {
      const lineRules = prog.rules.filter((r, i) => r.when && r.then && SENSOR_OF[r.when] === "line" && (end.ruleTicks[i] ?? 0) > 0).length;
      ticked = mark("line", COPY.proofs.line(seconds, Math.max(1, lineRules)));
    }
    // Only a run that steered by the light counts: one that bumbled into it doesn't (and gets no tone).
    const blind = m.id === "light" && !end.fired.includes("light");
    if (m.id === "light" && !blind) ticked = mark("light", COPY.proofs.light(seconds, layout.light !== DEFAULT_WORLD.light));
    // A good run that didn't tick anything new still sounds right.
    if (!ticked && !blind) cue("right");
  };

  const run = () => {
    if (challengeMode && challenge.phase !== "running") return;
    if (needGuess) return;
    stopLoop();
    setShowHint(false);
    setNotice(null);
    const m = mission;
    const prog = program;
    const layout = world;
    const runRound = round;
    if (support.reducedMotion) {
      // No animation: run the whole thing at once and show where it went.
      const end = runToEnd(prog, m, layout);
      setSim(end);
      finish(end, m, prog, layout);
      return;
    }
    let s = startState(m, layout);
    setSim(s);
    setRunning(true);
    let last = frameClock();
    let acc = 0;
    const tick = (now: number) => {
      // The challenge clock ran out mid-run: the robot stops where it is.
      if (challengeMode && challengeRef.current.phase !== "running") {
        frame.current = null;
        setRunning(false);
        return;
      }
      // A fixed timestep, so a run is the same on every device.
      acc += Math.min(0.25, (now - last) / 1000);
      last = now;
      while (acc >= DT && !s.outcome) {
        s = step(s, prog, m, layout);
        acc -= DT;
      }
      setSimOf({ round: runRound, sim: s });
      if (s.outcome) {
        frame.current = null;
        setRunning(false);
        finish(s, m, prog, layout);
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  /** Back to the start: the robot at its mark, and the lamp and the block where they began. */
  const reset = () => {
    stopLoop();
    // A challenge round keeps its layout until the next round.
    const home = challengeMode ? world : DEFAULT_WORLD;
    if (!challengeMode) setWorld(home);
    setSim(startState(mission, home));
    setNotice(null);
  };

  const pickMission = (id: MissionId) => {
    stopLoop();
    setMissionId(id);
    setShowHint(false);
    setNotice(null);
    setSim(startState(MISSIONS[id], world));
  };

  const editProgram = (next: Program) => {
    setProgram(next);
    if (sim.outcome || sim.ticks > 0) setSim(startState(mission, world));
  };

  /* -- Moving the lamp and the block ----------------------------------------- */

  const canMove = !challengeMode && !running;

  const onMove = (what: Movable, x: number, y: number) => {
    if (!canMove) return false;
    const next = placeThing(world, what, x, y);
    if (next === world) return false;
    setWorld(next);
    // The robot goes back to its mark and reads its sensors against the new layout.
    setSim(startState(mission, next));
    setNotice(null);
    return true;
  };

  const onLocked = () => setNotice(challengeMode ? COPY.layout.lockedChallenge : COPY.layout.lockedRunning);

  /* -- Sensor cards ------------------------------------------------------------ */

  const onSensor = (id: SensorId) => {
    if (sensor === id) {
      setSensor(null);
      return;
    }
    setSensor(id);
  };
  const stepSensor = (by: number) => {
    const i = sensor ? SENSOR_IDS.indexOf(sensor) : 0;
    setSensor(SENSOR_IDS[(i + by + SENSOR_IDS.length) % SENSOR_IDS.length]);
  };
  const onHover = (id: HoverId, on: boolean) => setHover((h) => (on ? id : h === id ? null : h));

  /* -- Panel ------------------------------------------------------------------- */

  const outcome = sim.outcome;
  const editorLocked = running || (challengeMode && challenge.phase !== "running");

  const loopNote = (
    <PanelText palette={palette} title={COPY.panel.loopTitle}>
      <p>{COPY.panel.loopBody(HZ)}</p>
      <p>{COPY.panel.loopWhere}</p>
    </PanelText>
  );

  /** The hint names the first rule the program still needs, and opens that sensor's card. */
  const missing = missingRule(program);
  const missingText = (() => {
    const M = COPY.challenge.missing;
    if (missing === "closeTurn") {
      const then = program.rules.find((r) => r.when === "close" && r.then)?.then;
      return M.closeTurn(ACTIONS.find((a) => a.id === then)?.mid ?? COPY.actions.stop.mid);
    }
    return M[missing ?? "none"];
  })();
  const takeHint = () => {
    setHintRound(challenge.round);
    if (missing === "close" || missing === "closeTurn") setSensor("distance");
    else if (missing === "lightLeft" || missing === "lightRight") setSensor("light");
  };

  // What the run did, or the goal before a run.
  const runPanel = (
    <PanelText palette={palette} title={outcome ? outcome.title : running ? COPY.panel.running : mission.title}>
      <p style={outcome ? { color: outcome.ok ? palette.ok : palette.danger } : undefined}>
        {outcome ? outcome.detail : mission.goal}
      </p>
      {challengeMode && outcome && !outcome.ok && <p>{COPY.challenge.wrongRun}</p>}
      {challengeMode ? (
        hinting && <p style={{ color: palette.signal }}>{missingText}</p>
      ) : showHint ? (
        <p>{mission.hint}</p>
      ) : (
        !running && (
          <button
            type="button"
            onClick={() => setShowHint(true)}
            className="inline-flex min-h-[36px] items-center gap-1.5 py-1.5 text-sm font-semibold underline underline-offset-2"
            style={{ color: palette.signal }}
          >
            <Lightbulb className="h-4 w-4" aria-hidden />
            {COPY.panel.showHint}
          </button>
        )
      )}
    </PanelText>
  );

  const status = challengeMode ? (
    <ChallengePanel
      palette={palette}
      challenge={challenge}
      title={mission.title}
      rules={
        <>
          <p>
            {mission.goal}
            {lampHidden(mission.start.x, mission.start.y, world) ? ` ${COPY.challenge.blockHides}` : ""}
          </p>
          <p>{COPY.challenge.howItWorks}</p>
          <p>{COPY.challenge.fresh}</p>
        </>
      }
      running={runPanel}
      wonBody={
        <>
          {outcome?.ok && <p>{outcome.detail}</p>}
          <p>{COPY.challenge.wonBody(HZ)}</p>
          <p>{COPY.challenge.fresh}</p>
        </>
      }
      failedBody={
        <>
          <p>{COPY.challenge.failedBody}</p>
          <p>{COPY.challenge.failedNext}</p>
        </>
      }
      hintLabel={COPY.challenge.hint}
      onHint={takeHint}
    />
  ) : (
    runPanel
  );

  const viewProps: RobotViewProps = {
    sim,
    mission,
    program,
    world,
    running,
    palette,
    brand,
    reducedMotion: support.reducedMotion,
    canMove,
    sensor,
    hover,
    onSensor,
    onHover,
    onMove,
    onLocked,
  };

  // The live readout sits at the top of the side panel, which on a narrow
  // screen is the first thing under the stage: nothing is drawn over the mat.
  // The diagram has its own readout beside it, with a button for each sensor.
  const readout = support.ready && view === "3d" && (
    // It changes thirty times a second, so it's kept out of the panel's live region.
    <div aria-live="off" className="rounded-xl border px-3 py-2.5" style={{ borderColor: palette.line, background: palette.bg }}>
      <Readout {...viewProps} compact />
    </div>
  );

  const P = COPY.predict;
  const showPredict = !challengeMode && (missionId === "wall" || revealed);
  const predict = showPredict && (
    <PredictCard
      palette={palette}
      question={P.question}
      options={P.options}
      picked={guess}
      onPick={setGuess}
      answer={revealed ? P.answer : null}
      explain={P.explain}
    />
  );

  const panel = (
    <>
      {predict}
      {readout}
      {status}
      <RuleEditor
        program={program}
        firing={running || sim.ticks > 0 ? sim.rule : null}
        disabled={editorLocked}
        palette={palette}
        onChange={editProgram}
      />
      {!challengeMode && used.length > 0 && (
        <p className="text-sm" style={{ color: palette.muted }}>
          {COPY.panel.used(used.map((k) => COPY.kinds[k]).join(", "))}
        </p>
      )}
      {loopNote}
    </>
  );

  const tasks: SceneTask[] = challengeMode
    ? []
    : [
        {
          id: "stop",
          label: COPY.tasks.stop,
          done: !!done.stop,
          proof: done.stop
            ? [proofs.stop, predictionProof(P.options, guess, revealed ? P.answer : null)].filter(Boolean).join(" ")
            : undefined,
        },
        { id: "line", label: COPY.tasks.line, done: !!done.line, proof: proofs.line },
        { id: "light", label: COPY.tasks.light, done: !!done.light, proof: proofs.light },
      ];

  const canRun = !challengeMode || challenge.phase === "running";
  const toolbar = (
    <>
      {!challengeMode &&
        PRACTICE.map((id) => (
          <SceneButton key={id} palette={palette} active={id === missionId} aria-pressed={id === missionId} onClick={() => pickMission(id)}>
            {MISSIONS[id].title}
          </SceneButton>
        ))}
      <span className="ml-auto flex flex-wrap items-center justify-end gap-2">
        {needGuess && (
          <span className="text-sm" style={{ color: palette.muted }}>
            {COPY.toolbar.predictFirst}
          </span>
        )}
        <SceneButton palette={palette} onClick={reset} disabled={!running && sim.ticks === 0 && (challengeMode || world === DEFAULT_WORLD)}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          {COPY.toolbar.reset}
        </SceneButton>
        <SceneButton palette={palette} tone="primary" onClick={run} disabled={running || !canRun || needGuess}>
          <Play className="h-4 w-4" aria-hidden />
          {running ? COPY.toolbar.running : sim.outcome ? COPY.toolbar.runAgain : COPY.toolbar.run}
        </SceneButton>
      </span>
    </>
  );

  const sensorCard = sensor && (
    <SensorCard
      sensor={sensor}
      readings={sim.readings}
      palette={palette}
      overlay={view === "3d"}
      onClose={() => setSensor(null)}
      onStep={stepSensor}
    />
  );

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title={COPY.scene.title}
      view={view}
      onViewChange={setView}
      canUse3D={support.webgl}
      toolbar={toolbar}
      panel={panel}
      tasks={tasks}
      share={{ headline: SHARE.headline }}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? (
        <SceneLoading />
      ) : view === "3d" ? (
        <>
          <Robot3D {...viewProps} />
          <ChallengeHud palette={palette} challenge={challenge} />
          {/* The open sensor's card, or a nudge about what can be tapped and dragged. Marked as an
              on-stage panel, so the stage frames the mat above this strip instead of under it. */}
          <div data-stage-hud className="pointer-events-none absolute inset-x-2 bottom-2 sm:inset-x-3 sm:bottom-3">
            {sensorCard ? (
              <div className="max-w-[460px]">{sensorCard}</div>
            ) : (
              <p
                role={notice ? "status" : undefined}
                className="inline-block max-w-full rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                style={{ background: "rgba(0,0,0,0.55)", color: notice ? palette.text : palette.muted }}
              >
                {notice ?? `${COPY.sensors.hint3d}${canMove ? ` ${COPY.layout.hint3d}` : ""}`}
              </p>
            )}
          </div>
        </>
      ) : (
        <>
          <RobotFlat {...viewProps} notice={notice} card={sensorCard || null} hudSpace={challengeMode && challenge.phase === "running"} />
          <ChallengeHud palette={palette} challenge={challenge} />
        </>
      )}
    </SceneFrame>
  );
}
