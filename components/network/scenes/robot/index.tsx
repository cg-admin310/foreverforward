"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowRight, Play, RotateCcw, Timer } from "lucide-react";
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
  frameClock,
} from "../shared";
import { ChallengeHud, ChallengePanel, useChallenge } from "../challenge";
import { cue } from "../feedback";
import type { SceneProps } from "../theme";
import { COPY, SHARE, TAKEAWAY, WHY } from "./copy";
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
  type Outcome,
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
  /**
   * The run as it happens, ahead of `sim`: the loop writes every step here and
   * only pushes `sim` a few times a second, so the 3D view moves the robot in
   * its own frame loop instead of re-rendering the scene every frame.
   */
  live: React.RefObject<SimState>;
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
/** The checklist item each practice mission ticks. */
const TASK_OF: Record<string, string> = { wall: "stop", line: "line", light: "light" };
/** How often a run pushes its state to React: the 3D view moves the robot itself in between. */
const PUSH_MS_3D = 100;
const PUSH_MS_DIAGRAM = 33;

/** A run's verdict in one or two plain sentences: what happened, and (when it went wrong) why. */
function verdict(o: Outcome): string {
  const parts = o.detail.split(/(?<=\.)\s+(?=[A-Z])/);
  const line = o.ok ? parts[0] : parts[parts.length - 1];
  return line ? `${o.title}. ${line}` : `${o.title}.`;
}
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
  // "I know this. Prove it": straight to the hardest layout, the challenge's first, with no clock.
  const [proving, setProving] = useState(false);
  const prove = useMemo(() => challengeRound(1), []);
  const mission = challengeMode ? drawn.mission : proving ? prove.mission : MISSIONS[missionId];
  const [programOf, setProgramOf] = useState<{ round: number; program: Program }>({ round: 0, program: START_PROGRAM });
  const program = programOf.round === round ? programOf.program : START_PROGRAM;
  const setProgram = (next: Program) => setProgramOf({ round, program: next });
  // In the challenge the learner can't move things: each round has its own layout.
  const [practiceWorld, setWorld] = useState<World>(DEFAULT_WORLD);
  const world = challengeMode ? drawn.world : proving ? prove.world : practiceWorld;
  const [simOf, setSimOf] = useState<{ round: number; sim: SimState } | null>(null);
  const sim = simOf && simOf.round === round ? simOf.sim : startState(mission, world);
  const live = useRef<SimState>(sim);
  const setSim = (next: SimState) => {
    live.current = next;
    setSimOf({ round, sim: next });
  };
  // The loop reads the view it's drawing for through a ref: it outlives the render that started it.
  const viewRef = useRef(view);
  useEffect(() => {
    viewRef.current = view;
  }, [view]);
  const [running, setRunning] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [done, setDone] = useState<Record<string, boolean>>({});
  /** What the run that ticked each task showed, for the "What you just proved" card. */
  const [proofs, setProofs] = useState<Record<string, string>>({});
  // The guess before the first run on "Stop before the wall", and whether a run has shown the answer.
  const [guess, setGuess] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  // The first run on "Stop before the wall" waits for a guess. Nothing else does.
  const needGuess = !challengeMode && !proving && missionId === "wall" && guess === null;
  const [used, setUsed] = useState<SensorKind[]>([]);
  const [sensor, setSensor] = useState<SensorId | null>(null);
  const [hover, setHover] = useState<HoverId | null>(null);
  /** The verdict on the stage: how the last run went and why, or why something can't be done yet. */
  const [notice, setNoticeState] = useState<SceneNotice | null>(null);
  const noticeId = useRef(0);
  const say = (tone: SceneNotice["tone"], text: string) => setNoticeState({ id: ++noticeId.current, tone, text });
  const setNotice = (none: null) => setNoticeState(none);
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
    const o = end.outcome;
    if (challengeMode) {
      // Solving it reports the time (the shared clock, across every run of this round);
      // any other ending (a touch, getting stuck, the battery, or reaching it blind) is a wrong move.
      const c = challengeRef.current;
      if (c.phase !== "running") return;
      if (o?.ok) {
        c.win();
        say("ok", verdict(o));
      } else {
        c.wrong();
        if (o) say("wrong", `${verdict(o)} ${COPY.notice.wrongMove}`);
      }
      return;
    }
    const seconds = (end.ticks / HZ).toFixed(1);
    if (m.id === "challenge") {
      // Proving it: the hardest layout, cleared, is all three missions' ideas at once.
      if (o?.ok) {
        const a = mark("stop", COPY.prove.stop(seconds));
        const b = mark("line", COPY.prove.line);
        const c = mark("light", COPY.prove.light(seconds));
        say("ok", `${verdict(o)} ${COPY.notice.proved}`);
        if (!a && !b && !c) cue("right");
      } else {
        cue("wrong");
        if (o) say("wrong", verdict(o));
      }
      return;
    }
    // The prediction: a run that drove into the wall with no distance rule firing is the answer, seen.
    // The prediction card plays its own tone for that, so this run makes no other sound.
    const reveal = m.id === "wall" && end.touched === "wall" && !end.fired.includes("distance");
    if (reveal) setRevealed(true);
    if (!o?.ok) {
      if (!reveal || revealed) cue("wrong");
      if (o) say("wrong", verdict(o));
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
    if (blind) say("wrong", COPY.notice.blind);
    else say("ok", verdict(o));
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
    let pushed = last;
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
      // Every step goes to the ref, which the 3D view reads in its own frame loop. React hears
      // about it a few times a second (the readout and the labels), and at the end.
      live.current = s;
      if (s.outcome || now - pushed >= (viewRef.current === "diagram" ? PUSH_MS_DIAGRAM : PUSH_MS_3D)) {
        pushed = now;
        setSimOf({ round: runRound, sim: s });
      }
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
    // A challenge round (and the prove-it layout) keeps its layout.
    const home = challengeMode || proving ? world : DEFAULT_WORLD;
    if (!challengeMode && !proving) setWorld(home);
    setSim(startState(mission, home));
    setNotice(null);
  };

  const pickMission = (id: MissionId) => {
    stopLoop();
    setMissionId(id);
    setProving(false);
    setShowHint(false);
    setNotice(null);
    setSim(startState(MISSIONS[id], practiceWorld));
  };

  /** "I know this. Prove it": the hardest layout, an empty program, no guidance. */
  const startProving = () => {
    stopLoop();
    setProving(true);
    setShowHint(false);
    setSensor(null);
    setProgram(START_PROGRAM);
    setSim(startState(prove.mission, prove.world));
    say("info", prove.mission.goal);
  };

  const editProgram = (next: Program) => {
    setProgram(next);
    if (sim.outcome || sim.ticks > 0) setSim(startState(mission, world));
  };

  /* -- Moving the lamp and the block ----------------------------------------- */

  const canMove = !challengeMode && !proving && !running;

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

  const onLocked = () =>
    say("info", challengeMode ? COPY.layout.lockedChallenge : proving ? COPY.layout.lockedProve : COPY.layout.lockedRunning);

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
  const missingSensor: SensorId | null =
    missing === "close" || missing === "closeTurn" ? "distance" : missing === "lightLeft" || missing === "lightRight" ? "light" : null;
  /** The challenge's hint (the clock has already taken the bonus): which rule is missing, and its sensor's card. */
  const takeHint = () => {
    setHintRound(challenge.round);
    if (missingSensor) setSensor(missingSensor);
    say("info", missingText);
  };
  /** "Show me", outside the challenge: the mission's hint on the stage, and the sensor it needs, opened. */
  const showMe = () => {
    if (proving) {
      if (missingSensor) setSensor(missingSensor);
      say("info", missingText);
      return;
    }
    setShowHint(true);
    setSensor(mission.id === "wall" ? "distance" : mission.id === "line" ? "lineLeft" : "light");
    say("info", mission.hint);
  };

  // What the run did, or the goal before a run.
  const runPanel = (
    <PanelText palette={palette} title={outcome ? outcome.title : running ? COPY.panel.running : mission.title}>
      <p style={outcome ? { color: outcome.ok ? palette.ok : palette.text } : undefined}>{outcome ? outcome.detail : mission.goal}</p>
      {challengeMode && outcome && !outcome.ok && <p>{COPY.challenge.wrongRun}</p>}
      {challengeMode ? hinting && <p style={{ color: palette.signal }}>{missingText}</p> : showHint && !proving && <p>{mission.hint}</p>}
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
    live,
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

  // The live readout sits in the side panel, just under the rules, which on a
  // narrow screen is right under the stage: nothing is drawn over the mat.
  // Each sensor in it is a button (a bigger target than the sensor on a small
  // robot), and opens the same card as tapping the sensor. The diagram has its
  // own readout beside it.
  const readout = support.ready && view === "3d" && (
    // It changes several times a second, so it's kept out of the panel's live region.
    <div aria-live="off" className="rounded-xl border px-3 py-2.5" style={{ borderColor: palette.line, background: palette.bg }}>
      <Readout {...viewProps} compact interactive />
    </div>
  );

  const P = COPY.predict;
  const showPredict = !challengeMode && !proving && (missionId === "wall" || revealed);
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

  // The rules come first: on a phone they sit right under the stage, with Run on the stage itself.
  const panel = (
    <>
      <RuleEditor
        program={program}
        firing={running || sim.ticks > 0 ? sim.rule : null}
        disabled={editorLocked}
        palette={palette}
        onChange={editProgram}
      />
      {readout}
      {status}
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
  const toolbar = !challengeMode && (
    <>
      {PRACTICE.map((id) => {
        const on = !proving && id === missionId;
        return (
          <SceneButton key={id} palette={palette} active={on} aria-pressed={on} onClick={() => pickMission(id)}>
            {done[TASK_OF[id]] && <span aria-hidden>✓</span>}
            {MISSIONS[id].title}
            {done[TASK_OF[id]] && <span className="sr-only"> (done)</span>}
          </SceneButton>
        );
      })}
      {proving && (
        <SceneButton palette={palette} active aria-pressed>
          {COPY.toolbar.prove}
        </SceneButton>
      )}
    </>
  );

  // After a mission's task ticks: the next one still to do, one tap away.
  const missionDone = !challengeMode && !proving && !!done[TASK_OF[missionId]];
  const nextMission = PRACTICE.find((id) => id !== missionId && !done[TASK_OF[id]]) ?? null;
  const offerNext = missionDone && !running && nextMission !== null;
  const hasRules = program.rules.some((r) => r.when && r.then);
  const P2 = COPY.prompt;
  const prompt = challengeMode
    ? challenge.phase === "running"
      ? P2.challengeRun
      : P2.challengeReady
    : proving
      ? P2.proving
      : needGuess
        ? P2.guess
        : missionDone
          ? nextMission
            ? P2.next
            : P2.allDone
          : sim.outcome && !sim.outcome.ok
            ? hasRules
              ? P2.tryAgain
              : P2.addRule
            : !hasRules && missionId !== "wall"
              ? P2.addRule
              : P2.run;

  const actions = (
    <>
      {offerNext && nextMission && (
        <SceneButton palette={palette} tone="primary" onClick={() => pickMission(nextMission)}>
          <ArrowRight className="h-4 w-4" aria-hidden />
          {COPY.toolbar.next(MISSIONS[nextMission].title)}
        </SceneButton>
      )}
      {challengeMode && challenge.phase !== "running" ? (
        <SceneButton palette={palette} tone="primary" onClick={challenge.start}>
          <Timer className="h-4 w-4" aria-hidden />
          {challenge.phase === "ready" ? COPY.toolbar.startClock : COPY.toolbar.newRound}
        </SceneButton>
      ) : (
        <>
          <SceneButton palette={palette} onClick={reset} disabled={!running && sim.ticks === 0 && (challengeMode || proving || world === DEFAULT_WORLD)}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            {COPY.toolbar.reset}
          </SceneButton>
          <SceneButton
            palette={palette}
            tone={offerNext ? "default" : "primary"}
            onClick={run}
            disabled={running || !canRun || needGuess}
            lockedReason={needGuess ? COPY.toolbar.predictFirst : !canRun ? COPY.toolbar.startFirst : null}
          >
            <Play className="h-4 w-4" aria-hidden />
            {running ? COPY.toolbar.running : sim.outcome ? COPY.toolbar.runAgain : COPY.toolbar.run}
          </SceneButton>
        </>
      )}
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
      toolbar={toolbar || undefined}
      panel={panel}
      tasks={tasks}
      share={{ headline: SHARE.headline }}
      why={challengeMode ? undefined : WHY}
      prompt={prompt}
      predict={predict || undefined}
      notice={notice}
      actions={actions}
      hint={challengeMode ? null : { onShow: showMe }}
      takeaway={challengeMode ? undefined : TAKEAWAY}
      proveIt={challengeMode || proving ? null : { onStart: startProving }}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? (
        <SceneLoading />
      ) : view === "3d" ? (
        <>
          <Robot3D {...viewProps} />
          <ChallengeHud palette={palette} challenge={challenge} onHint={takeHint} hintLabel={COPY.challenge.hint} />
          {/* The open sensor's card, or a nudge about what can be tapped and dragged. Marked as an
              on-stage panel, so the stage frames the mat above this strip instead of under it. */}
          {(sensorCard || !running) && (
            <div data-stage-hud className="pointer-events-none absolute left-2 right-14 top-2 sm:left-3 sm:right-16 sm:top-3">
              {sensorCard ? (
                <div className={`max-w-[420px] ${challengeMode && challenge.phase === "running" ? "pr-24" : ""}`}>{sensorCard}</div>
              ) : (
                <p
                  className={`inline-block max-w-full rounded-lg px-2.5 py-1.5 text-sm font-semibold ${challengeMode && challenge.phase === "running" ? "mr-24" : ""}`}
                  style={{ background: "rgba(0,0,0,0.55)", color: palette.muted }}
                >
                  {`${COPY.sensors.hint3d}${canMove ? ` ${COPY.layout.hint3d}` : ""}`}
                </p>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          <RobotFlat {...viewProps} notice={null} card={sensorCard || null} hudSpace={challengeMode && challenge.phase === "running"} />
          <ChallengeHud palette={palette} challenge={challenge} onHint={takeHint} hintLabel={COPY.challenge.hint} />
        </>
      )}
    </SceneFrame>
  );
}
