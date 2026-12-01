"use client";

// Internet from orbit as a flat cross-section, for keyboards, screen readers
// and devices without 3D. Four things can be chosen with Tab and Enter: the
// low-orbit satellites, the high-orbit satellite, the home dish (which sends)
// and the ground station. Every target is at least 44 pixels across.

import { useEffect, useState } from "react";
import { along } from "../message-journey/model";
import {
  FLAT,
  FLAT_HOME,
  FLAT_SPACING,
  FLAT_STATION,
  LOW_HOPS,
  ORBITS,
  beamUpTo,
  flatPoint,
  flatSatAngles,
  routeFlat,
  wrapDrift,
  type Target,
} from "./model";
import { orbitCopy as copy } from "./copy";
import type { OrbitViewProps } from "./index";

/** Side of the invisible square around each target, in drawing units (about 44 pixels on a small phone). */
const HIT = 56;
/** How fast the low-orbit satellites slide along their arc. */
const DRIFT_DEG_PER_S = 1.2;
const FOIL = "#D6A03C";
const CELL = "#1F3A6E";
const FRAME = "#AEB6C4";
const FONT = "var(--font-public-sans), system-ui, sans-serif";

/**
 * How far the low-orbit satellites have moved, in degrees (kept within one
 * gap, since they all look alike). Stands still while `run` is false.
 */
function useDrift(run: boolean): number {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (!run) return;
    let raf = 0;
    let last: number | null = null;
    let owed = 0;
    const tick = (now: number) => {
      if (last !== null) owed += Math.min(100, now - last);
      last = now;
      // About twenty updates a second is plenty for something this slow.
      if (owed >= 50) {
        const step = (owed / 1000) * DRIFT_DEG_PER_S;
        owed = 0;
        setPhase((p) => (p + step) % FLAT_SPACING);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run]);
  return phase;
}

const poly = (points: number[][]) => points.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");

export function OrbitFlat({ route, t, chosen, card, sent, busy, hovered, palette, brand, reducedMotion, onChoose, onSend, onStation, onHover }: OrbitViewProps) {
  // Which target the keyboard is on, for the focus ring.
  const [focus, setFocus] = useState<Target | null>(null);
  // The satellites hold still while a signal is in the air, so its path doesn't shift under it.
  const phase = useDrift(!reducedMotion && !busy);
  const drift = wrapDrift(phase);

  const { cx, cy } = FLAT;
  const arc = (r: number) => {
    const [x1, y1] = flatPoint(-40, r);
    const [x2, y2] = flatPoint(40, r);
    return `M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`;
  };
  const home = flatPoint(FLAT_HOME, FLAT.earth);
  const station = flatPoint(FLAT_STATION, FLAT.earth);
  const geo = flatPoint(0, FLAT.geo);
  const sats = flatSatAngles(drift);

  const preview = routeFlat(chosen, drift);
  const beam = route ? routeFlat(route, drift) : null;
  // Draw the beam up to where the signal has reached.
  const drawn = beam ? beamUpTo(beam, t) : null;
  // The stretch between satellites is laser; the first and last legs are radio.
  const laser = beam && drawn && route === "low" ? drawn.slice(1, beam.length - 1) : null;
  const head = beam && t < 1 ? along(beam, t) : null;

  const button = (target: Target, label: string, act: () => void) => ({
    role: "button" as const,
    tabIndex: 0,
    "aria-label": label,
    className: "cursor-pointer",
    style: { outline: "none" },
    onClick: act,
    onKeyDown: (e: React.KeyboardEvent<SVGGElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        act();
      }
    },
    onFocus: (e: React.FocusEvent<SVGGElement>) => {
      if (e.currentTarget.matches(":focus-visible")) setFocus(target);
      onHover(target);
    },
    onBlur: () => {
      setFocus(null);
      onHover(null);
    },
    onPointerEnter: () => onHover(target),
    onPointerLeave: () => onHover(null),
  });

  /** A focus ring (bright, thick) or a hover outline (thinner), drawn around a target. */
  const ring = (target: Target, x: number, y: number, w: number, h: number) =>
    focus === target ? (
      <rect x={x} y={y} width={w} height={h} rx={7} fill="none" stroke={palette.text} strokeWidth={2.5} />
    ) : hovered === target ? (
      <rect x={x} y={y} width={w} height={h} rx={7} fill="none" stroke={palette.signal} strokeWidth={1.5} />
    ) : null;

  const text = (x: number, y: number, body: string, color: string, anchor: "start" | "middle" | "end" = "middle", weight = 600) => (
    <text x={x} y={y} fontSize={10.5} fontWeight={weight} fill={color} textAnchor={anchor}>
      {body}
    </text>
  );

  return (
    <div className="p-3 sm:p-4" style={{ background: palette.bg }}>
      <svg
        viewBox="0 0 360 300"
        className="mx-auto block h-auto w-full max-w-[520px]"
        role="group"
        aria-label={copy.diagram.label}
        style={{ fontFamily: FONT }}
      >
        <circle cx={cx} cy={cy} r={FLAT.earth} fill={palette.raised} stroke={palette.signal} strokeOpacity={0.4} />
        <path d={arc(FLAT.leo)} fill="none" stroke={chosen === "low" ? palette.signal : palette.line} strokeOpacity={chosen === "low" ? 0.7 : 1} strokeDasharray="3 4" />
        <path d={arc(FLAT.geo)} fill="none" stroke={chosen === "high" ? palette.signal : palette.line} strokeOpacity={chosen === "high" ? 0.7 : 1} strokeDasharray="3 4" />

        {/* Each orbit's name and height, with its delay once a signal has made the trip. */}
        {text(180, 13, copy.diagram.high(ORBITS.high.altitudeKm.toLocaleString()), palette.text)}
        {text(
          180,
          26,
          sent.high ? copy.diagram.shortest(ORBITS.high.shortMs) : copy.diagram.shortestUnknown,
          sent.high ? palette.signal : palette.muted,
          "middle",
          sent.high ? 700 : 500
        )}
        {text(8, 128, copy.diagram.low(ORBITS.low.altitudeKm.toLocaleString()), palette.text, "start")}
        {text(
          8,
          141,
          sent.low ? copy.diagram.shortest(ORBITS.low.shortMs) : copy.diagram.shortestUnknown,
          sent.low ? palette.signal : palette.muted,
          "start",
          sent.low ? 700 : 500
        )}

        {/* The road the next signal will take, and the one the last signal took. */}
        <polyline points={poly(preview)} fill="none" stroke={palette.muted} strokeOpacity={0.6} strokeWidth={1.2} strokeDasharray="2 4" />
        {drawn && drawn.length > 1 && (
          <polyline points={poly(drawn)} fill="none" stroke={palette.signal} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        )}
        {laser && laser.length > 1 && (
          <polyline points={poly(laser)} fill="none" stroke={palette.ok} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        )}

        {/* Low orbit: one button for the whole moving row of satellites. */}
        <g {...button("low", copy.diagram.buttons.low, () => onChoose("low"))} aria-pressed={chosen === "low"}>
          {sats.map((a, i) => {
            const [x, y] = flatPoint(a, FLAT.leo);
            const hop = i >= 1 && i <= LOW_HOPS;
            const body = route === "low" && hop ? palette.ok : chosen === "low" ? palette.signal : palette.text;
            return (
              <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
                <rect x={-HIT / 2} y={-36} width={HIT} height={HIT} fill="transparent" pointerEvents="all" />
                <g transform={`rotate(${a.toFixed(2)})`}>
                  {ring("low", -13, -27, 26, 36)}
                  {/* The solar wing stands up, away from Earth. */}
                  <rect x={-3.5} y={-22} width={7} height={17} fill={CELL} stroke={FRAME} strokeWidth={0.7} />
                  <path d="M -3.5 -16.5 H 3.5 M -3.5 -11 H 3.5" stroke={FRAME} strokeWidth={0.5} />
                  <rect x={-7.5} y={-4} width={15} height={8} rx={1.5} fill={body} />
                  {/* The flat antenna faces down. */}
                  <rect x={-6} y={4} width={12} height={1.6} fill={chosen === "low" ? palette.signal : palette.muted} />
                </g>
              </g>
            );
          })}
        </g>

        {/* High orbit: one satellite that stays over the same spot. */}
        <g {...button("high", copy.diagram.buttons.high, () => onChoose("high"))} aria-pressed={chosen === "high"} transform={`translate(${geo[0]} ${geo[1]})`}>
          <rect x={-36} y={-24} width={72} height={HIT} fill="transparent" pointerEvents="all" />
          {ring("high", -35, -13, 70, 35)}
          {[-1, 1].map((s) => (
            <g key={s}>
              <rect x={s === 1 ? 10 : -31} y={-4} width={21} height={8} fill={CELL} stroke={FRAME} strokeWidth={0.7} />
              <path d={`M ${s * 17} -4 V 4 M ${s * 24} -4 V 4`} stroke={FRAME} strokeWidth={0.5} />
              <path d={`M ${s * 7} 0 H ${s * 10}`} stroke={FRAME} strokeWidth={1.2} />
            </g>
          ))}
          <rect x={-7} y={-8} width={14} height={16} rx={1.5} fill={FOIL} />
          <rect x={-7} y={-5.5} width={14} height={2.2} fill={brand.primary} />
          {/* Its dish points down at Earth. */}
          <path d="M 0 8 V 11" stroke={FRAME} strokeWidth={1.2} />
          <path d="M -6.5 16 Q 0 7.5 6.5 16" fill={palette.bg} stroke={chosen === "high" ? palette.signal : palette.text} strokeWidth={1.6} strokeLinecap="round" />
          <circle cx={0} cy={18} r={1.4} fill={chosen === "high" ? palette.signal : palette.muted} />
        </g>

        {/* The home dish: sends a signal through whichever orbit is chosen. */}
        <g
          {...button("home", copy.diagram.buttons.home[chosen], onSend)}
          aria-disabled={busy}
          transform={`translate(${home[0].toFixed(1)} ${home[1].toFixed(1)}) rotate(${FLAT_HOME})`}
        >
          <rect x={-HIT / 2} y={-26} width={HIT} height={HIT} fill="transparent" pointerEvents="all" />
          {!busy && (
            <circle cx={1} cy={-9} r={19} fill="none" stroke={palette.signal} strokeWidth={1.5} className="animate-pulse motion-reduce:animate-none" />
          )}
          {ring("home", -19, -29, 40, 35)}
          <rect x={-11} y={-9} width={14} height={9} fill="#E6DFD1" />
          <path d="M -13 -9 L -4 -16 L 5 -9 Z" fill="#7C4A39" />
          <rect x={-3} y={-6.5} width={3.5} height={3.5} fill="#FFD08A" />
          <path d="M 10 0 V -11.5" stroke={FRAME} strokeWidth={1.3} />
          <path d="M 4.5 -15 Q 10 -8 15.5 -15" fill={palette.bg} stroke={palette.text} strokeWidth={1.6} strokeLinecap="round" />
          <circle cx={10} cy={-17.5} r={1.5} fill={brand.primary} />
        </g>

        {/* The ground station: opens a card about what it does. */}
        <g
          {...button("station", copy.diagram.buttons.station, onStation)}
          aria-pressed={card === "station"}
          transform={`translate(${station[0].toFixed(1)} ${station[1].toFixed(1)}) rotate(${FLAT_STATION})`}
        >
          <rect x={-HIT / 2} y={-28} width={HIT} height={HIT} fill="transparent" pointerEvents="all" />
          {ring("station", -21, -29, 44, 35)}
          <path d="M -15 0 V -20" stroke={FRAME} strokeWidth={1} />
          <circle cx={-15} cy={-21} r={1.3} fill={palette.danger} />
          <path d="M -3 0 L -1.5 -9 H 1.5 L 3 0 Z" fill={FRAME} />
          <path d="M -9.5 -16.5 L 0 -23 L 9.5 -16.5" fill="none" stroke={FRAME} strokeWidth={0.8} />
          <path d="M -11 -18 Q 0 -5 11 -18" fill={palette.bg} stroke={card === "station" ? palette.signal : palette.text} strokeWidth={2} strokeLinecap="round" />
          <circle cx={0} cy={-23} r={1.7} fill={brand.primary} />
          <rect x={9} y={-7} width={11} height={7} fill="#D8DBE0" />
          <rect x={9} y={-7} width={11} height={1.6} fill={brand.primary} />
        </g>

        {text(home[0] + 2, home[1] + 24, copy.labels.home, palette.text)}
        {!busy && text(home[0] + 2, home[1] + 36, copy.diagram.sendHint, palette.signal, "middle", 500)}
        {text(station[0] - 2, station[1] + 24, copy.labels.station, palette.text)}

        {head && <circle cx={head[0]} cy={head[1]} r={5} fill={palette.text} stroke={palette.signal} strokeWidth={2} pointerEvents="none" />}

        {/* What the two line colors mean. */}
        <g fontSize={9.5} fill={palette.muted}>
          <path d="M 44 289 H 60" stroke={palette.signal} strokeWidth={2.5} strokeLinecap="round" />
          <text x={65} y={292}>
            {copy.diagram.radio}
          </text>
          <path d="M 172 289 H 188" stroke={palette.ok} strokeWidth={2.5} strokeLinecap="round" />
          <text x={193} y={292}>
            {copy.diagram.laser}
          </text>
        </g>
      </svg>
    </div>
  );
}
