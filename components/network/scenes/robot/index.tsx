"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Lightbulb, Play, RotateCcw, Timer } from "lucide-react";
import { BOSS_PAR_SECONDS } from "@/lib/network/game";
import {
  PanelText,
  PredictCard,
  SceneButton,
  SceneFrame,
  SceneLoading,
  predictionProof,
  useSceneView,
  type SceneTask,
  wallClock,
  frameClock,
} from "../shared";
import type { SceneProps } from "../theme";
import { COPY } from "./copy";
import { RobotFlat, Readout, SensorCard } from "./view-flat";
import { RuleEditor } from "./rule-editor";
import {
  CHALLENGE_LAYOUTS,
  DEFAULT_WORLD,
  DT,
  HZ,
  MISSIONS,
  SENSOR_IDS,
  SENSOR_OF,
  fmtDistance,
  lampHidden,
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

type Phase = "ready" | "running" | "won" | "lost";

const PRACTICE: MissionId[] = ["wall", "line", "light"];
const START_PROGRAM: Program = { rules: [], otherwise: "forward" };

/** A challenge layout for the next attempt: any one but the one on the mat now. */
function nextLayout(current: World): World {
  const others = CHALLENGE_LAYOUTS.filter((w) => w !== current);
  return others[Math.floor(Math.random() * others.length)] ?? current;
}

export default function RobotScene({ config, brand, palette, onEvent }: SceneProps) {
  const challenge = config.challenge === true;
  const limit =
    typeof config.timeLimit === "number" && config.timeLimit >= 30 ? Math.round(config.timeLimit) : 240;
  const first: MissionId = challenge
    ? "challenge"
    : PRACTICE.includes(config.mission as MissionId)
      ? (config.mission as MissionId)
      : "wall";
  const { view, setView, support } = useSceneView();
  // Only a course that keeps points sends events, so only there is a speed bonus to talk about.
  const scored = !!onEvent;

  const [missionId, setMissionId] = useState<MissionId>(first);
  const mission = MISSIONS[missionId];
  const [program, setProgram] = useState<Program>(START_PROGRAM);
  // In the challenge the learner can't move things: each attempt gets one of its own layouts.
  const [world, setWorld] = useState<World>(challenge ? CHALLENGE_LAYOUTS[0] : DEFAULT_WORLD);
  const [sim, setSim] = useState<SimState>(() => startState(MISSIONS[first], challenge ? CHALLENGE_LAYOUTS[0] : DEFAULT_WORLD));
  const [running, setRunning] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [done, setDone] = useState<Record<string, boolean>>({});
  /** What the run that ticked each task showed, for the "What you just proved" card. */
  const [proofs, setProofs] = useState<Record<string, string>>({});
  // The guess before the first run on "Stop before the wall", and whether a run has shown the answer.
  const [guess, setGuess] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  // The first run on "Stop before the wall" waits for a guess. Nothing else does.
  const needGuess = !challenge && missionId === "wall" && guess === null;
  const [used, setUsed] = useState<SensorKind[]>([]);
  const [sensor, setSensor] = useState<SensorId | null>(null);
  const [hover, setHover] = useState<HoverId | null>(null);
  /** Why the lamp or the block wouldn't move, after someone tried. */
  const [notice, setNotice] = useState<string | null>(null);
  const frame = useRef<number | null>(null);
  // Mirrors of `done` and `used` for the animation loop, which outlives the render that started it.
  const doneRef = useRef<Set<string>>(new Set());
  const usedRef = useRef<Set<SensorKind>>(new Set());

  // Challenge
  const [phase, setPhase] = useState<Phase>("ready");
  const [startedAt, setStartedAt] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  // The first clear is the one that's reported, and so the one that decides the speed bonus.
  const [firstClear, setFirstClear] = useState<number | null>(null);
  const [clears, setClears] = useState(0);
  const clearedRef = useRef(false);

  useEffect(() => () => void (frame.current && cancelAnimationFrame(frame.current)), []);

  useEffect(() => {
    if (phase !== "running") return;
    const timer = setInterval(() => {
      const s = Math.floor((Date.now() - startedAt) / 1000);
      setElapsed(s);
      if (s >= limit) {
        if (frame.current) cancelAnimationFrame(frame.current);
        frame.current = null;
        setRunning(false);
        setPhase("lost");
      }
    }, 250);
    return () => clearInterval(timer);
  }, [phase, startedAt, limit]);

  const mark = (id: string, proof: string) => {
    if (doneRef.current.has(id)) return;
    doneRef.current.add(id);
    setDone((d) => ({ ...d, [id]: true }));
    setProofs((p) => ({ ...p, [id]: proof }));
    onEvent?.({ type: "task", id });
  };

  const stopLoop = () => {
    if (frame.current) cancelAnimationFrame(frame.current);
    frame.current = null;
    setRunning(false);
  };

  const finish = (end: SimState, m: Mission, clockStart: number, prog: Program, layout: World) => {
    for (const k of end.fired) usedRef.current.add(k);
    setUsed([...usedRef.current]);
    if (challenge) {
      if (m.id === "challenge" && end.outcome?.ok) {
        // Time since "Start the clock", across every run of this attempt.
        const seconds = Math.max(1, Math.floor((wallClock() - clockStart) / 1000));
        setElapsed(seconds);
        setPhase("won");
        setClears((n) => n + 1);
        if (!clearedRef.current) {
          clearedRef.current = true;
          setFirstClear(seconds);
          onEvent?.({ type: "challenge-complete", seconds });
        }
      }
      return;
    }
    const seconds = (end.ticks / HZ).toFixed(1);
    // The prediction: a run that drove into the wall with no distance rule firing is the answer, seen.
    if (m.id === "wall" && end.touched === "wall" && !end.fired.includes("distance")) setRevealed(true);
    if (!end.outcome?.ok) return;
    if (m.id === "wall" && end.readings.ahead) {
      const when = end.rule >= 0 ? prog.rules[end.rule]?.when : null;
      const rule = when && SENSOR_OF[when] === "distance" ? end.rule + 1 : null;
      mark("stop", COPY.proofs.stop(fmtDistance(end.readings.distance), COPY.outcomes.things[end.readings.ahead], rule));
    }
    if (m.id === "line") {
      const lineRules = prog.rules.filter((r, i) => r.when && r.then && SENSOR_OF[r.when] === "line" && (end.ruleTicks[i] ?? 0) > 0).length;
      mark("line", COPY.proofs.line(seconds, Math.max(1, lineRules)));
    }
    // Only a run that steered by the light counts: one that bumbled into it doesn't.
    if (m.id === "light" && end.fired.includes("light")) mark("light", COPY.proofs.light(seconds, layout.light !== DEFAULT_WORLD.light));
  };

  const run = () => {
    if (challenge && phase !== "running") return;
    if (needGuess) return;
    stopLoop();
    setShowHint(false);
    setNotice(null);
    const m = mission;
    const prog = program;
    const layout = world;
    const clockStart = startedAt;
    if (support.reducedMotion) {
      // No animation: run the whole thing at once and show where it went.
      const end = runToEnd(prog, m, layout);
      setSim(end);
      finish(end, m, clockStart, prog, layout);
      return;
    }
    let s = startState(m, layout);
    setSim(s);
    setRunning(true);
    let last = frameClock();
    let acc = 0;
    const tick = (now: number) => {
      // A fixed timestep, so a run is the same on every device.
      acc += Math.min(0.25, (now - last) / 1000);
      last = now;
      while (acc >= DT && !s.outcome) {
        s = step(s, prog, m, layout);
        acc -= DT;
      }
      setSim(s);
      if (s.outcome) {
        frame.current = null;
        setRunning(false);
        finish(s, m, clockStart, prog, layout);
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  /** Back to the start: the robot at its mark, and the lamp and the block where they began. */
  const reset = () => {
    stopLoop();
    // A challenge attempt keeps its layout until the next attempt.
    const home = challenge ? world : DEFAULT_WORLD;
    setWorld(home);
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

  /**
   * A new attempt. The lamp goes somewhere new and the program is emptied, so
   * the time on the clock is the time it took to solve this layout from
   * nothing: a program kept from an earlier attempt can't buy a faster time.
   */
  const startChallenge = () => {
    stopLoop();
    const layout = nextLayout(world);
    setWorld(layout);
    setProgram(START_PROGRAM);
    setSim(startState(MISSIONS.challenge, layout));
    setStartedAt(wallClock());
    setElapsed(0);
    setNotice(null);
    setShowHint(false);
    setPhase("running");
  };

  /* -- Moving the lamp and the block ----------------------------------------- */

  const canMove = !challenge && !running;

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

  const onLocked = () => setNotice(challenge ? COPY.layout.lockedChallenge : COPY.layout.lockedRunning);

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
  const editorLocked = running || (challenge && phase !== "running");

  const loopNote = (
    <PanelText palette={palette} title={COPY.panel.loopTitle}>
      <p>{COPY.panel.loopBody(HZ)}</p>
      <p>{COPY.panel.loopWhere}</p>
    </PanelText>
  );

  // Time left on the challenge clock, and time left to finish inside the speed-bonus par.
  const timeLeft = Math.max(0, limit - elapsed);
  const bonusLeft = BOSS_PAR_SECONDS - elapsed;
  const showPar = scored && firstClear === null;
  const par = COPY.units.clock(BOSS_PAR_SECONDS);

  let status: React.ReactNode;
  if (challenge && phase === "ready") {
    status = (
      <PanelText palette={palette} title={mission.title}>
        <p>
          {mission.goal}
          {lampHidden(mission.start.x, mission.start.y, world) ? ` ${COPY.challenge.blockHides}` : ""}
        </p>
        <p>{COPY.challenge.clock(limit % 60 === 0 ? COPY.units.minutes(limit / 60) : COPY.units.seconds(limit))}</p>
        <p>{COPY.challenge.fresh}</p>
        {showPar && <p>{COPY.challenge.readyPar(par)}</p>}
        <div className="pt-2">
          <SceneButton palette={palette} tone="primary" onClick={startChallenge}>
            <Play className="h-4 w-4" aria-hidden />
            {COPY.challenge.start}
          </SceneButton>
        </div>
      </PanelText>
    );
  } else if (challenge && phase === "lost") {
    status = (
      <PanelText palette={palette} title={COPY.challenge.lostTitle}>
        <p>{mission.hint}</p>
        <p>{COPY.challenge.fresh}</p>
        <div className="pt-1">
          <SceneButton palette={palette} tone="primary" onClick={startChallenge}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            {COPY.challenge.tryAgain}
          </SceneButton>
        </div>
      </PanelText>
    );
  } else if (challenge && phase === "won") {
    status = (
      <>
        <PanelText palette={palette} title={COPY.challenge.wonTitle(COPY.units.clock(elapsed))}>
          {scored && firstClear !== null && (
            <p style={{ color: palette.text }}>
              {clears > 1
                ? COPY.challenge.wonRepeat(COPY.units.clock(firstClear))
                : firstClear <= BOSS_PAR_SECONDS
                  ? COPY.challenge.wonBonus(par)
                  : COPY.challenge.wonNoBonus(par)}
            </p>
          )}
          <p>{outcome?.detail}</p>
          <p>{COPY.challenge.wonBody(HZ)}</p>
          <p>{COPY.challenge.fresh}</p>
        </PanelText>
        <div>
          <SceneButton palette={palette} onClick={startChallenge}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            {COPY.challenge.playAgain}
          </SceneButton>
        </div>
      </>
    );
  } else {
    status = (
      <>
        {challenge && (
          <div>
            <p className="flex items-center gap-2 text-2xl font-bold tabular-nums" style={{ color: palette.signal }}>
              <Timer className="h-5 w-5" aria-hidden />
              {COPY.challenge.left(COPY.units.clock(timeLeft))}
            </p>
            {showPar && (
              <p className="mt-0.5 text-sm" style={{ color: palette.muted }}>
                {bonusLeft >= 0 ? (
                  <>
                    {COPY.challenge.par(par)}:{" "}
                    <span className="font-semibold tabular-nums" style={{ color: palette.text }}>
                      {COPY.challenge.parToGo(COPY.units.clock(bonusLeft))}
                    </span>
                  </>
                ) : (
                  COPY.challenge.parGone
                )}
              </p>
            )}
          </div>
        )}
        <PanelText palette={palette} title={outcome ? outcome.title : running ? COPY.panel.running : mission.title}>
          <p style={outcome ? { color: outcome.ok ? palette.ok : palette.danger } : undefined}>
            {outcome ? outcome.detail : mission.goal}
          </p>
          {showHint ? (
            <p>{mission.hint}</p>
          ) : (
            !running && (
              <button
                type="button"
                onClick={() => setShowHint(true)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-2"
                style={{ color: palette.signal }}
              >
                <Lightbulb className="h-4 w-4" aria-hidden />
                {COPY.panel.showHint}
              </button>
            )
          )}
        </PanelText>
      </>
    );
  }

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
  const showPredict = !challenge && (missionId === "wall" || revealed);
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
      {!challenge && used.length > 0 && (
        <p className="text-sm" style={{ color: palette.muted }}>
          {COPY.panel.used(used.map((k) => COPY.kinds[k]).join(", "))}
        </p>
      )}
      {loopNote}
    </>
  );

  const tasks: SceneTask[] = challenge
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

  const canRun = !challenge || phase === "running";
  const toolbar = (
    <>
      {!challenge &&
        PRACTICE.map((id) => (
          <SceneButton key={id} palette={palette} active={id === missionId} aria-pressed={id === missionId} onClick={() => pickMission(id)}>
            {MISSIONS[id].title}
          </SceneButton>
        ))}
      {challenge && phase === "running" && (
        <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm tabular-nums">
          <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: palette.signal }}>
            <Timer className="h-4 w-4" aria-hidden />
            {COPY.challenge.left(COPY.units.clock(timeLeft))}
          </span>
          {showPar && bonusLeft >= 0 && <span style={{ color: palette.muted }}>{COPY.challenge.parShort(COPY.units.clock(bonusLeft))}</span>}
        </span>
      )}
      <span className="ml-auto flex flex-wrap items-center justify-end gap-2">
        {needGuess && (
          <span className="text-sm" style={{ color: palette.muted }}>
            {COPY.toolbar.predictFirst}
          </span>
        )}
        <SceneButton palette={palette} onClick={reset} disabled={!running && sim.ticks === 0 && (challenge || world === DEFAULT_WORLD)}>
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
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? (
        <SceneLoading />
      ) : view === "3d" ? (
        <>
          <Robot3D {...viewProps} />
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
        <RobotFlat {...viewProps} notice={notice} card={sensorCard || null} />
      )}
    </SceneFrame>
  );
}
