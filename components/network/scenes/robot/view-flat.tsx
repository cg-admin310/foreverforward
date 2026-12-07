"use client";

// The arena from above, as an SVG, with the same simulation as the 3D view,
// and a live readout of every sensor and the rule the robot is following.
// Everything the 3D view does by pointer works here by keyboard: each sensor
// in the readout is a button that opens its card, and the lamp and the block
// can be focused and nudged with the arrow keys (or dragged).

import { useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { arenaColors } from "./colors";
import { COPY } from "./copy";
import {
  ACTIONS,
  ARENA,
  BLOCK_HALF,
  CONDITIONS,
  HZ,
  LIGHT_REACH,
  LINE,
  LINE_END,
  LINE_HALF,
  ROBOT,
  SENSOR_IDS,
  WALL,
  blockCenter,
  lampShadow,
  readingOf,
  sensorSpots,
  type Movable,
  type Readings,
  type SensorId,
} from "./model";
import type { RobotViewProps } from "./index";

const actionMid = (id: string) => ACTIONS.find((a) => a.id === id)?.mid ?? id;

/** How far one press of an arrow key moves the lamp or the block, in meters. */
const NUDGE = 0.05;

export function Readout({
  sim,
  program,
  running,
  palette,
  sensor,
  hover,
  onSensor,
  onHover,
  compact = false,
  interactive = false,
}: RobotViewProps & {
  compact?: boolean;
  /** Each sensor row becomes a button that opens that sensor's card. */
  interactive?: boolean;
}) {
  const r = sim.readings;
  const started = running || sim.ticks > 0;
  const rule = sim.rule >= 0 ? program.rules[sim.rule] : null;
  const cond = rule ? CONDITIONS.find((c) => c.id === rule.when) : null;
  return (
    <div className={compact ? "space-y-2 text-sm" : "space-y-3 text-sm"}>
      <div>
        <p className="mb-1 font-semibold" style={{ color: palette.text }}>
          {COPY.readout.sense}
        </p>
        {interactive && (
          <p className="mb-1.5 text-xs" style={{ color: palette.muted }}>
            {compact ? COPY.sensors.list : COPY.sensors.hintDiagram}
          </p>
        )}
        <ul className={interactive ? "space-y-1" : "space-y-0.5"}>
          {SENSOR_IDS.map((id) => {
            const { text, on } = readingOf(id, r);
            const open = sensor === id;
            const lit = open || hover === id;
            const row = (
              <>
                <span className="flex items-center gap-1.5" style={{ color: lit ? palette.text : palette.muted }}>
                  <span
                    className="inline-block h-2 w-2 shrink-0 rounded-full"
                    style={{ background: on ? palette.signal : palette.line }}
                    aria-hidden
                  />
                  {COPY.sensors[id].name}
                </span>
                <span className="text-right tabular-nums" style={{ color: on ? palette.signal : palette.text }}>
                  {text}
                </span>
              </>
            );
            return (
              <li key={id}>
                {interactive ? (
                  <button
                    type="button"
                    aria-pressed={open}
                    onClick={() => onSensor(id)}
                    onFocus={() => onHover(id, true)}
                    onBlur={() => onHover(id, false)}
                    onMouseEnter={() => onHover(id, true)}
                    onMouseLeave={() => onHover(id, false)}
                    className="flex w-full items-center justify-between gap-2 rounded-md border px-2 py-1.5 text-left [@media(pointer:coarse)]:min-h-11"
                    style={{ borderColor: lit ? palette.signal : palette.line, background: open ? palette.raised : "transparent" }}
                  >
                    {row}
                  </button>
                ) : (
                  <div className="flex items-baseline justify-between gap-2">{row}</div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <div>
        <p className="mb-0.5 font-semibold" style={{ color: palette.text }}>
          {COPY.readout.think}
        </p>
        {/* Room for two lines and the loop count from the start, so nothing below jumps as the wording changes mid-run. */}
        <p style={{ color: palette.muted, minHeight: compact ? "2rem" : "2.5rem" }}>
          {!started
            ? COPY.readout.waiting
            : rule && cond
              ? COPY.readout.ruleFired(sim.rule + 1, cond.mid, actionMid(sim.action))
              : COPY.readout.noRule(actionMid(sim.action))}
        </p>
        <p className="mt-0.5 tabular-nums" style={{ color: palette.muted }}>
          {COPY.readout.loop(sim.ticks.toLocaleString(), (sim.ticks / HZ).toFixed(1))}
        </p>
      </div>
    </div>
  );
}

/**
 * One sensor, explained: what it measures, what it reads at this moment, and
 * a rule that uses it. Shown over the 3D view and under the diagram. The
 * arrows step through the sensors, which helps when the robot is small on a
 * phone and its sensors sit close together.
 */
export function SensorCard({
  sensor,
  readings,
  palette,
  overlay = false,
  onClose,
  onStep,
}: {
  sensor: SensorId;
  readings: Readings;
  palette: RobotViewProps["palette"];
  /** Over the 3D canvas: darker, and it has to ask for pointer events back. */
  overlay?: boolean;
  onClose: () => void;
  onStep: (by: number) => void;
}) {
  const copy = COPY.sensors[sensor];
  const now = readingOf(sensor, readings);
  // Over the stage the card stays short: how the sensor works opens on request.
  const [more, setMore] = useState(!overlay);
  const iconButton =
    "inline-flex items-center justify-center rounded p-1.5 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11";
  return (
    <div
      className={`rounded-xl border p-3 ${overlay ? "pointer-events-auto backdrop-blur-md" : ""}`}
      style={{ borderColor: palette.signal, background: overlay ? "rgba(0,0,0,0.74)" : palette.panel }}
    >
      <div className="flex items-start gap-2">
        {/* Read out when the card opens or changes sensor; the live reading below is not, or it would never stop talking. */}
        <p aria-live="polite" className="min-w-0 flex-1 text-base font-bold leading-snug" style={{ color: palette.text }}>
          {copy.name}
        </p>
        <span className="-mr-1 -mt-1 flex shrink-0" style={{ color: palette.muted }}>
          <button type="button" onClick={() => onStep(-1)} aria-label={COPY.sensors.previous} className={iconButton}>
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </button>
          <button type="button" onClick={() => onStep(1)} aria-label={COPY.sensors.next} className={iconButton}>
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
          <button type="button" onClick={onClose} aria-label={COPY.sensors.close} className={iconButton}>
            <X className="h-4 w-4" aria-hidden />
          </button>
        </span>
      </div>
      <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2 text-sm">
        <span className="font-semibold" style={{ color: palette.muted }}>
          {COPY.sensors.now}
        </span>
        <span className="font-semibold tabular-nums" style={{ color: now.on ? palette.signal : palette.text }}>
          {now.text}
        </span>
      </p>
      <dl aria-live="polite" className="mt-1.5 space-y-1.5 text-sm leading-snug">
        <div>
          <dt className="font-semibold" style={{ color: palette.muted }}>
            {COPY.sensors.idea}
          </dt>
          <dd style={{ color: palette.text }}>{copy.idea}</dd>
        </div>
        {more && (
          <div>
            <dt className="font-semibold" style={{ color: palette.muted }}>
              {COPY.sensors.measures}
            </dt>
            <dd style={{ color: palette.text }}>{copy.measures}</dd>
          </div>
        )}
      </dl>
      {overlay && (
        <button
          type="button"
          aria-expanded={more}
          onClick={() => setMore((m) => !m)}
          className="mt-1 inline-flex items-center text-sm font-semibold underline underline-offset-2 [@media(pointer:coarse)]:min-h-11"
          style={{ color: palette.signal }}
        >
          {more ? COPY.sensors.less : COPY.sensors.more}
        </button>
      )}
    </div>
  );
}

// SVG units are centimeters, with y flipped so the arena reads the same as from the 3D camera.
const cm = (m: number) => m * 100;
const sx = (x: number) => cm(x);
const sy = (y: number) => cm(ARENA.h - y);

/** Where each sensor sits on the robot, in centimeters: x is ahead, y is to its right. */
const SENSOR_AT: Record<SensorId, [number, number]> = {
  distance: [8, 0],
  lineLeft: [cm(ROBOT.lineAhead), -cm(ROBOT.lineSide)],
  lineRight: [cm(ROBOT.lineAhead), cm(ROBOT.lineSide)],
  light: [3, 0],
  bump: [cm(ROBOT.radius) + 2.5, 0],
};

export function RobotFlat(
  props: RobotViewProps & {
    notice: string | null;
    card: React.ReactNode;
    /** Room at the top for the challenge clock, which sits top-right on the stage while a round runs. */
    hudSpace?: boolean;
  }
) {
  const { sim, mission, world, palette, brand, canMove, sensor, hover, onSensor, onHover, onMove, onLocked, notice, card, hudSpace } = props;
  const { pose, readings } = sim;
  const colors = useMemo(() => arenaColors(palette), [palette]);
  const svg = useRef<SVGSVGElement>(null);
  /** The lamp or block being dragged, and how far its middle is from the pointer. */
  const drag = useRef<{ what: Movable; pointer: number; dx: number; dy: number } | null>(null);
  /** The thing last moved or focused, so its position can be read out. */
  const [spoken, setSpoken] = useState<{ what: Movable; blocked: boolean } | null>(null);

  const spots = sensorSpots(pose);
  const deg = (-pose.heading * 180) / Math.PI;
  const pad = cm(WALL);
  const linePath = LINE.map(([x, y], i) => `${i ? "L" : "M"} ${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`).join(" ");
  const trail = sim.trail.map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(" ");
  const beamLen = readings.distance ?? ROBOT.range;
  const [dx, dy] = spots.dir;
  const cone = ROBOT.lightCone;
  const coneLen = cm(0.7);
  const coneA = pose.heading + cone;
  const coneB = pose.heading - cone;
  const showLine = mission.id === "line";
  const showLight = mission.id === "light" || mission.id === "challenge";
  const block = blockCenter(world);
  const lamp = world.light;
  const where = (what: Movable) => (what === "block" ? block : lamp);
  // The patch of mat the block hides from the lamp.
  const shadow = useMemo(() => lampShadow(world).map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(" "), [world]);
  const R = cm(ROBOT.radius);
  const bumpArc = 0.9;

  /** A pointer position in the arena's own meters. */
  const toArena = (e: React.PointerEvent): { x: number; y: number } | null => {
    const m = svg.current?.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x / 100, y: ARENA.h - p.y / 100 };
  };

  /** Everything the lamp or the block needs to be moved by keyboard or by dragging. */
  const movable = (what: Movable) => {
    if (!canMove) return { onPointerDown: () => onLocked() };
    return {
      role: "application" as const,
      tabIndex: 0,
      "aria-roledescription": COPY.layout.movable,
      "aria-label": COPY.layout.moveWithKeys(COPY.layout[what]),
      style: { cursor: "grab", outline: "none", touchAction: "none" } as React.CSSProperties,
      onFocus: () => {
        onHover(what, true);
        setSpoken({ what, blocked: false });
      },
      onBlur: () => onHover(what, false),
      onMouseEnter: () => onHover(what, true),
      onMouseLeave: () => onHover(what, false),
      onKeyDown: (e: React.KeyboardEvent) => {
        const step: Record<string, [number, number]> = {
          ArrowLeft: [-NUDGE, 0],
          ArrowRight: [NUDGE, 0],
          ArrowUp: [0, NUDGE],
          ArrowDown: [0, -NUDGE],
        };
        const by = step[e.key];
        if (!by) return;
        e.preventDefault();
        const at = where(what);
        const moved = onMove(what, at.x + by[0], at.y + by[1]);
        setSpoken({ what, blocked: !moved });
      },
      onPointerDown: (e: React.PointerEvent<SVGGElement>) => {
        const p = toArena(e);
        if (!p) return;
        const at = where(what);
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { what, pointer: e.pointerId, dx: at.x - p.x, dy: at.y - p.y };
      },
      onPointerMove: (e: React.PointerEvent<SVGGElement>) => {
        const d = drag.current;
        if (!d || d.what !== what || d.pointer !== e.pointerId) return;
        const p = toArena(e);
        if (!p) return;
        if (onMove(what, p.x + d.dx, p.y + d.dy)) setSpoken({ what, blocked: false });
      },
      onPointerUp: () => {
        drag.current = null;
      },
      onPointerCancel: () => {
        drag.current = null;
      },
    };
  };

  /** A two-tone ring that shows on the pale mat and on the dark robot alike. */
  const ringCircle = (cx: number, cy: number, r: number, strong: boolean) => (
    <>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={palette.bg} strokeWidth={strong ? 3.2 : 2.6} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={palette.signal} strokeWidth={strong ? 1.8 : 1.2} />
    </>
  );

  const said = spoken
    ? `${spoken.blocked ? `${COPY.layout.blocked(COPY.layout[spoken.what])} ` : ""}${COPY.layout.position(
        COPY.layout[spoken.what],
        Math.round(cm(where(spoken.what).x)),
        Math.round(cm(where(spoken.what).y))
      )}`
    : null;

  return (
    <div
      className={`grid gap-4 md:grid-cols-[minmax(0,1fr)_250px] ${hudSpace ? "px-3 pb-3 pt-20 sm:px-4 sm:pb-4" : "p-3 sm:p-4"}`}
      style={{ background: palette.bg }}
    >
      <div className="min-w-0">
        <svg
          ref={svg}
          viewBox={`${-pad} ${-pad} ${cm(ARENA.w) + pad * 2} ${cm(ARENA.h) + pad * 2}`}
          className="mx-auto block h-auto w-full max-w-[640px]"
          role="group"
          aria-label={COPY.view.aria.arena(Math.round(cm(pose.x)), Math.round(cm(pose.y)), sim.outcome ? sim.outcome.title : null)}
        >
          {/* Walls and mat */}
          <rect x={-pad} y={-pad} width={cm(ARENA.w) + pad * 2} height={cm(ARENA.h) + pad * 2} rx={4} fill={palette.body} />
          <rect x={-pad + 1.5} y={-pad + 1.5} width={cm(ARENA.w) + pad * 2 - 3} height={cm(ARENA.h) + pad * 2 - 3} rx={3} fill="none" stroke={brand.primary} strokeWidth={1} opacity={0.7} />
          <rect x={0} y={0} width={cm(ARENA.w)} height={cm(ARENA.h)} fill={colors.mat} />

          {/* Tape line, with its finish */}
          <path d={linePath} fill="none" stroke={colors.tape} strokeWidth={cm(LINE_HALF * 2)} strokeLinecap="butt" strokeLinejoin="round" />
          <circle
            cx={sx(LINE_END[0])}
            cy={sy(LINE_END[1])}
            r={12}
            fill="none"
            stroke={showLine ? palette.ok : colors.mark}
            strokeWidth={2.5}
            strokeDasharray="4 3"
          />
          {showLine && <circle cx={sx(LINE_END[0])} cy={sy(LINE_END[1])} r={12} fill="none" stroke={colors.tape} strokeWidth={0.6} opacity={0.5} />}

          {/* Start */}
          <circle
            cx={sx(mission.start.x)}
            cy={sy(mission.start.y)}
            r={R}
            fill="none"
            stroke={colors.mark}
            strokeWidth={1.5}
            strokeDasharray="4 4"
          />

          {/* The lamp's pool of light. Its post is drawn further down, above the robot's trail. */}
          <circle cx={sx(lamp.x)} cy={sy(lamp.y)} r={cm(LIGHT_REACH)} fill={colors.lamp} opacity={showLight ? 0.45 : 0.22} />

          {/* The block's shadow: from inside it, the light sensor can't see the lamp. */}
          {shadow && <polygon points={shadow} fill={colors.tape} opacity={showLight ? 0.14 : 0.06} />}

          {/* Where it's been */}
          {sim.trail.length > 1 && (
            <polyline points={trail} fill="none" stroke={brand.primary} strokeWidth={2.5} strokeLinejoin="round" opacity={0.85} />
          )}

          {/* Block */}
          <g {...movable("block")}>
            <rect
              x={sx(block.x - BLOCK_HALF)}
              y={sy(block.y + BLOCK_HALF)}
              width={cm(BLOCK_HALF * 2)}
              height={cm(BLOCK_HALF * 2)}
              rx={2}
              fill={colors.block}
              stroke={colors.blockEdge}
              strokeWidth={1.5}
            />
            {canMove && hover === "block" && (
              <>
                <rect x={sx(block.x - BLOCK_HALF) - 4} y={sy(block.y + BLOCK_HALF) - 4} width={cm(BLOCK_HALF * 2) + 8} height={cm(BLOCK_HALF * 2) + 8} rx={5} fill="none" stroke={palette.bg} strokeWidth={3.2} />
                <rect x={sx(block.x - BLOCK_HALF) - 4} y={sy(block.y + BLOCK_HALF) - 4} width={cm(BLOCK_HALF * 2) + 8} height={cm(BLOCK_HALF * 2) + 8} rx={5} fill="none" stroke={palette.signal} strokeWidth={1.8} />
              </>
            )}
          </g>

          {/* Lamp */}
          <g {...movable("lamp")}>
            {/* A roomy target: the lamp itself is small */}
            <circle cx={sx(lamp.x)} cy={sy(lamp.y)} r={13} fill="transparent" />
            <circle cx={sx(lamp.x)} cy={sy(lamp.y)} r={7} fill={colors.lamp} stroke={colors.lampEdge} strokeWidth={1.5} />
            <circle cx={sx(lamp.x)} cy={sy(lamp.y)} r={2.4} fill={colors.lampEdge} opacity={0.55} />
            {canMove && hover === "lamp" && ringCircle(sx(lamp.x), sy(lamp.y), 12, true)}
          </g>

          {/* Light sensor's view */}
          <path
            d={`M ${sx(pose.x)} ${sy(pose.y)} L ${sx(pose.x) + Math.cos(coneA) * coneLen} ${sy(pose.y) - Math.sin(coneA) * coneLen} L ${
              sx(pose.x) + Math.cos(coneB) * coneLen
            } ${sy(pose.y) - Math.sin(coneB) * coneLen} Z`}
            fill={palette.signal}
            stroke={colors.tape}
            strokeWidth={0.4}
            strokeOpacity={0.35}
            opacity={readings.light ? 0.45 : 0.16}
          />

          {/* Distance beams */}
          {spots.beams.map(([bx, by], i) => (
            <line
              key={i}
              x1={sx(bx)}
              y1={sy(by)}
              x2={sx(bx + dx * beamLen)}
              y2={sy(by + dy * beamLen)}
              stroke={readings.close ? palette.danger : colors.tape}
              strokeWidth={i === 1 ? 1.6 : 0.9}
              strokeDasharray={readings.close ? undefined : "3 2"}
              opacity={readings.close ? 0.9 : 0.55}
            />
          ))}

          {/* The robot, drawn facing +x and turned to its heading */}
          <g transform={`translate(${sx(pose.x)} ${sy(pose.y)}) rotate(${deg})`}>
            {[-1, 1].map((s) => (
              <rect key={s} x={-6} y={s * R - (s > 0 ? 4 : 0)} width={12} height={4} rx={1} fill={colors.wheel} />
            ))}
            <circle r={R - 1} fill={colors.robot} stroke={colors.robotEdge} strokeWidth={1.6} />
            <rect x={-8} y={-5} width={8} height={10} rx={2} fill={brand.primary} />
            {/* Bump switch: the bar across the front */}
            <path
              d={`M ${Math.cos(-bumpArc) * (R + 1.2)} ${Math.sin(-bumpArc) * (R + 1.2)} A ${R + 1.2} ${R + 1.2} 0 0 1 ${Math.cos(bumpArc) * (R + 1.2)} ${
                Math.sin(bumpArc) * (R + 1.2)
              }`}
              fill="none"
              stroke={readings.bump ? palette.danger : colors.robotEdge}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            {/* Distance sensor: a small board with two round openings */}
            <rect x={6.6} y={-5} width={2.6} height={10} rx={0.6} fill={palette.muted} />
            {[-2.6, 2.6].map((y) => (
              <circle key={y} cx={8.6} cy={y} r={1.5} fill={readings.close ? palette.danger : palette.text} />
            ))}
            {/* Light sensor */}
            <circle cx={SENSOR_AT.light[0]} cy={0} r={2} fill={readings.light ? palette.signal : colors.idle} stroke={palette.text} strokeWidth={0.6} />
            {/* Line sensors */}
            {(["lineLeft", "lineRight"] as const).map((id) => (
              <circle
                key={id}
                cx={SENSOR_AT[id][0]}
                cy={SENSOR_AT[id][1]}
                r={2.2}
                fill={readings[id] ? palette.ok : colors.idle}
                stroke={palette.text}
                strokeWidth={0.8}
              />
            ))}
            {/* Which sensor is open or pointed at, and a target on each for a mouse or a finger */}
            {SENSOR_IDS.map((id) =>
              sensor === id || hover === id ? <g key={id}>{ringCircle(SENSOR_AT[id][0], SENSOR_AT[id][1], 4, sensor === id)}</g> : null
            )}
            {SENSOR_IDS.map((id) => (
              <circle
                key={id}
                cx={SENSOR_AT[id][0]}
                cy={SENSOR_AT[id][1]}
                r={3}
                fill="transparent"
                style={{ cursor: "pointer" }}
                onClick={() => onSensor(id)}
                onMouseEnter={() => onHover(id, true)}
                onMouseLeave={() => onHover(id, false)}
              />
            ))}
          </g>
        </svg>
        <p aria-live="polite" className="mx-auto mt-2 min-h-[1.25rem] max-w-[640px] text-sm" style={{ color: notice ? palette.text : palette.muted }}>
          {notice ?? said ?? (canMove ? COPY.layout.hintDiagram : "")}
        </p>
      </div>

      <div className="self-start rounded-xl border p-3" style={{ borderColor: palette.line, background: palette.panel }}>
        <Readout {...props} interactive />
      </div>

      {card && <div className="md:col-span-2">{card}</div>}
    </div>
  );
}
