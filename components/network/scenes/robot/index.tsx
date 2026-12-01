"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Lightbulb, Play, RotateCcw, Timer } from "lucide-react";
import { PanelText, SceneButton, SceneFrame, SceneLoading, useSceneView, type SceneTask, wallClock, frameClock } from "../shared";
import type { SceneProps } from "../theme";
import { COPY } from "./copy";
import { RobotFlat, Readout, SensorCard } from "./view-flat";
import { RuleEditor } from "./rule-editor";
import {
  DEFAULT_WORLD,
  DT,
  HZ,
  MISSIONS,
  SENSOR_IDS,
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
/** The kinds of sensor the "use all three" task asks for. The bump switch is a bonus. */
const THREE_KINDS: SensorKind[] = ["distance", "line", "light"];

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

  const [missionId, setMissionId] = useState<MissionId>(first);
  const mission = MISSIONS[missionId];
  const [program, setProgram] = useState<Program>(START_PROGRAM);
  // The challenge never changes this, so its layout stays the one it was designed around.
  const [world, setWorld] = useState<World>(DEFAULT_WORLD);
  const [sim, setSim] = useState<SimState>(() => startState(MISSIONS[first], DEFAULT_WORLD));
  const [running, setRunning] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [done, setDone] = useState<Record<string, boolean>>({});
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

  const mark = (id: string) => {
    if (doneRef.current.has(id)) return;
    doneRef.current.add(id);
    setDone((d) => ({ ...d, [id]: true }));
    onEvent?.({ type: "task", id });
  };

  const stopLoop = () => {
    if (frame.current) cancelAnimationFrame(frame.current);
    frame.current = null;
    setRunning(false);
  };

  const finish = (end: SimState, m: Mission, clockStart: number) => {
    for (const k of end.fired) usedRef.current.add(k);
    setUsed([...usedRef.current]);
    if (challenge) {
      if (m.id === "challenge" && end.outcome?.ok) {
        const seconds = Math.max(1, Math.floor((wallClock() - clockStart) / 1000));
        setElapsed(seconds);
        setPhase("won");
        onEvent?.({ type: "challenge-complete", seconds });
      }
      return;
    }
    if (end.outcome?.ok) {
      if (m.id === "wall") mark("stop");
      if (m.id === "line") mark("line");
      if (m.id === "light") mark("light");
    }
    if (THREE_KINDS.every((k) => usedRef.current.has(k))) mark("sensors");
  };

  const run = () => {
    if (challenge && phase !== "running") return;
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
      finish(end, m, clockStart);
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
        finish(s, m, clockStart);
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  /** Back to the start: the robot at its mark, and the lamp and the block where they began. */
  const reset = () => {
    stopLoop();
    setWorld(DEFAULT_WORLD);
    setSim(startState(mission, DEFAULT_WORLD));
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

  const startChallenge = () => {
    stopLoop();
    setSim(startState(MISSIONS.challenge, DEFAULT_WORLD));
    setStartedAt(wallClock());
    setElapsed(0);
    setNotice(null);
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
    mark("move");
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
    if (!challenge) mark("inspect");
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

  let status: React.ReactNode;
  if (challenge && phase === "ready") {
    status = (
      <PanelText palette={palette} title={mission.title}>
        <p>
          {mission.goal} {COPY.challenge.blockHides}
        </p>
        <p>{COPY.challenge.clock(limit % 60 === 0 ? COPY.units.minutes(limit / 60) : COPY.units.seconds(limit))}</p>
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
        <PanelText palette={palette} title={COPY.challenge.wonTitle(elapsed)}>
          <p>{outcome?.detail}</p>
          <p>{COPY.challenge.wonBody(HZ)}</p>
        </PanelText>
        <div>
          <SceneButton palette={palette} onClick={startChallenge}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            {COPY.challenge.runAgain}
          </SceneButton>
        </div>
      </>
    );
  } else {
    status = (
      <>
        {challenge && (
          <p className="flex items-center gap-2 text-2xl font-bold tabular-nums" style={{ color: palette.signal }}>
            <Timer className="h-5 w-5" aria-hidden />
            {COPY.challenge.secondsLeft(Math.max(0, limit - elapsed))}
          </p>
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

  const panel = (
    <>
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
        { id: "stop", label: COPY.tasks.stop, done: !!done.stop },
        { id: "line", label: COPY.tasks.line, done: !!done.line },
        { id: "light", label: COPY.tasks.light, done: !!done.light },
        { id: "sensors", label: COPY.tasks.sensors, done: !!done.sensors },
        { id: "move", label: COPY.tasks.move, done: !!done.move },
        { id: "inspect", label: COPY.tasks.inspect, done: !!done.inspect },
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
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums" style={{ color: palette.signal }}>
          <Timer className="h-4 w-4" aria-hidden />
          {COPY.toolbar.secondsShort(Math.max(0, limit - elapsed))}
        </span>
      )}
      <span className="ml-auto flex gap-2">
        <SceneButton palette={palette} onClick={reset} disabled={!running && sim.ticks === 0 && world === DEFAULT_WORLD}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          {COPY.toolbar.reset}
        </SceneButton>
        <SceneButton palette={palette} tone="primary" onClick={run} disabled={running || !canRun}>
          <Play className="h-4 w-4" aria-hidden />
          {running ? COPY.toolbar.running : sim.outcome ? COPY.toolbar.runAgain : COPY.toolbar.run}
        </SceneButton>
      </span>
    </>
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
          {/* On a phone there isn't room for the readout and a sensor card at once, and the card has the live reading. */}
          <div
            className={`pointer-events-none absolute left-2 top-2 w-[min(250px,calc(100%-16px))] sm:left-3 sm:top-3 ${sensor ? "hidden sm:block" : ""}`}
          >
            <div className="rounded-xl border px-3 py-2.5 backdrop-blur-md" style={{ borderColor: palette.line, background: "rgba(0,0,0,0.55)" }}>
              <Readout {...viewProps} compact />
            </div>
          </div>
          {/* The open sensor's card, or a nudge about what can be tapped and dragged */}
          <div className="pointer-events-none absolute inset-x-2 bottom-2 sm:inset-x-3 sm:bottom-3">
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
