"use client";

// Internet from orbit as a flat cross-section, for keyboards, screen readers
// and devices without 3D. Everything can be reached with Tab and Enter: the
// three customers (pick one to serve), the low-orbit satellites and the
// high-orbit satellite (use that orbit for them), and the ground station.
// Every target is at least 44 pixels across. Each satellite's reach is drawn
// as a glowing stretch of ground under it.

import { useEffect, useState } from "react";
import {
  CUSTOMERS,
  FLAT,
  FLAT_AT,
  FLAT_SPAN,
  ORBITS,
  SHIP_HOPS,
  SIM_MIN,
  along,
  beamUpTo,
  flatPoint,
  ringAngle,
  routeFlat,
  runProgress,
  servingSat,
  type OrbitRun,
  type Customer,
  type Target,
} from "./model";
import { orbitCopy as copy } from "./copy";
import type { OrbitViewProps } from "./index";

/** Side of the invisible square around each target, in drawing units (about 44 pixels on a small phone). */
const HIT = 56;
const FOIL = "#D6A03C";
const CELL = "#1F3A6E";
const FRAME = "#AEB6C4";
const FONT = "var(--font-public-sans), system-ui, sans-serif";
/**
 * Text size in drawing units. The drawing is 360 wide and fills about 350px
 * on a 375px phone, so 13 here stays above 12px there.
 */
const TEXT = 13.8;
/** Where the low-orbit satellites sit when no plan needs them anywhere in particular. */
const IDLE_SATS = [-38, -21, -4, 13, 30];

const poly = (points: number[][]) => points.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");

/** A stretch of a circle around the drawing's center, from one angle to another. */
function arcPath(r: number, from: number, to: number): string {
  const [x1, y1] = flatPoint(from, r);
  const [x2, y2] = flatPoint(to, r);
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

export function OrbitFlat({
  customer,
  plan,
  shown,
  t: settled,
  run,
  busy,
  served,
  seen,
  stationOpen,
  hovered,
  palette,
  brand,
  onCustomer,
  onOrbit,
  onStation,
  onHover,
}: OrbitViewProps) {
  // Which target the keyboard is on, for the focus ring.
  const [focus, setFocus] = useState<Target | null>(null);
  // A playing test's progress, from this drawing's own frame loop (so only the drawing redraws).
  const [live, setLive] = useState<{ run: OrbitRun | null; p: number }>({ run: null, p: 0 });
  useEffect(() => {
    if (!run) return;
    let raf = 0;
    const loop = () => {
      const p = runProgress(run);
      setLive({ run, p });
      if (p < 1) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [run]);
  const t = run ? (live.run === run ? live.p : 0) : settled;

  const finished = shown !== null && t >= 1;
  const high = plan.orbit === "high";
  const farmRing = customer === "farm" && plan.orbit === "low";
  const ringCount = shown?.ring ? shown.ring.count : plan.count;
  const minute = shown?.ring ? t * SIM_MIN : 0;
  const serving = farmRing ? servingSat(ringCount, minute) : null;
  const ringTesting = farmRing && !!shown?.ring;
  const reach = ORBITS.low.reach;

  // Where low-orbit satellites are drawn, as angles, and which of them is busy.
  type Sat = { a: number; lit: boolean; relay: boolean };
  let sats: Sat[];
  if (farmRing) {
    sats = Array.from({ length: ringCount }, (_, k) => ({ a: FLAT_AT.farm + ringAngle(k, ringCount, minute), lit: true, relay: serving === k })).filter(
      (s) => Math.abs(s.a) <= FLAT_SPAN + 6
    );
  } else if (customer === "ship" && plan.orbit === "low") {
    const laser = shown?.verdict === "ship-laser";
    const hops = laser ? SHIP_HOPS : 1;
    sats = Array.from({ length: hops }, (_, i) => ({ a: FLAT_AT.ship + ((FLAT_AT.station - FLAT_AT.ship) * i) / Math.max(1, hops - 1), lit: true, relay: laser }));
  } else if (customer === "tv" && plan.orbit === "low") {
    sats = [{ a: FLAT_AT.tv, lit: true, relay: false }];
  } else {
    sats = IDLE_SATS.map((a) => ({ a, lit: plan.orbit === "low", relay: false }));
  }

  // The stretches of ground a satellite serves, when the plan is about reach.
  const patches: { from: number; to: number; color: string; strong: boolean }[] = [];
  if (high) {
    const ok = customer === "tv" && finished && shown?.served;
    patches.push({ from: -ORBITS.high.reach, to: ORBITS.high.reach, color: ok ? palette.ok : palette.signal, strong: customer === "tv" });
  }
  if (farmRing) {
    sats.forEach((s) => patches.push({ from: s.a - reach, to: s.a + reach, color: s.relay ? palette.ok : palette.signal, strong: s.relay }));
  } else if (plan.orbit === "low" && customer !== "farm") {
    const bad = finished && (shown?.verdict === "ship-stranded" || shown?.verdict === "tv-low");
    const a = FLAT_AT[customer];
    patches.push({ from: a - reach, to: a + reach, color: bad ? palette.danger : palette.signal, strong: true });
  }

  // A signal travelling a path (every test but the farm's ring).
  const beam = shown && !shown.ring ? routeFlat(shown.customer, shown.plan) : null;
  const drawn = beam ? beamUpTo(beam, t) : null;
  const laser = beam && drawn && shown?.verdict === "ship-laser" ? drawn.slice(1, beam.length - 1) : null;
  const head = beam && t < 1 ? along(beam, t) : null;
  // The farm's live link, to whichever satellite is overhead.
  const farmLink = ringTesting && serving !== null ? routeFlat("farm", plan, ringAngle(serving, ringCount, minute)) : null;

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
    <text x={x} y={y} fontSize={TEXT} fontWeight={weight} fill={color} textAnchor={anchor}>
      {body.split("\n").map((line, i) => (
        <tspan key={i} x={x} dy={i === 0 ? 0 : TEXT + 1}>
          {line}
        </tspan>
      ))}
    </text>
  );

  /** A customer's ring color: how its last test went, or the signal color when it's picked. */
  const tone = (c: Customer): string | null => {
    if (c === customer) {
      if (ringTesting && c === "farm") return serving === null ? palette.danger : palette.ok;
      if (finished && shown?.customer === c) return shown.served ? palette.ok : palette.danger;
      return palette.signal;
    }
    return served[c] ? palette.ok : null;
  };

  const site = (c: Customer, art: React.ReactNode) => {
    const [x, y] = flatPoint(FLAT_AT[c], FLAT.earth);
    const color = tone(c);
    return (
      <g
        key={c}
        {...button(c, copy.diagram.buttons.customer(copy.customers[c].name, c === customer) + (served[c] ? ` ${copy.diagram.served}.` : ""), () => onCustomer(c))}
        aria-pressed={c === customer}
        aria-disabled={busy && c !== customer}
        transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${FLAT_AT[c]})`}
      >
        <rect x={-HIT / 2} y={-30} width={HIT} height={HIT} fill="transparent" pointerEvents="all" />
        {color && (
          <ellipse
            cx={0}
            cy={0}
            rx={22}
            ry={5}
            fill="none"
            stroke={color}
            strokeWidth={1.6}
            className={busy && c === customer ? "animate-pulse motion-reduce:animate-none" : undefined}
          />
        )}
        {ring(c, -21, -31, 42, 37)}
        {art}
      </g>
    );
  };

  const farmArt = (
    <>
      <rect x={-13} y={-9} width={14} height={9} fill="#E6DFD1" />
      <path d="M -15 -9 L -6 -16 L 3 -9 Z" fill="#7C4A39" />
      <rect x={-5} y={-6.5} width={3.5} height={3.5} fill="#FFD08A" />
      <rect x={4} y={-7} width={9} height={7} fill="#8E2F25" />
      <path d="M 3 -7 L 8.5 -11 L 14 -7 Z" fill="#5C2A22" />
      <rect x={14.5} y={-12} width={4} height={12} rx={2} fill={FRAME} />
      <path d="M -6 -9 V -19" stroke={FRAME} strokeWidth={1.2} />
      <path d="M -11 -22 Q -6 -15 -1 -22" fill={palette.bg} stroke={palette.text} strokeWidth={1.5} strokeLinecap="round" />
    </>
  );
  const shipArt = (
    <>
      <path d="M -17 -7 H 15 L 19 -7 L 13 0 H -14 Z" fill="#2A3442" stroke={FRAME} strokeWidth={0.6} />
      <rect x={-4} y={-12} width={6} height={5} fill="#C9572E" />
      <rect x={3} y={-12} width={6} height={5} fill="#2F6FD6" />
      <rect x={-14} y={-15} width={7} height={8} fill="#E9ECEF" />
      <rect x={-13} y={-13} width={5} height={1.6} fill="#FFD08A" />
      <path d="M -10.5 -15 V -20" stroke={FRAME} strokeWidth={0.9} />
      <circle cx={-10.5} cy={-22} r={3} fill="#D6D5D0" />
      <path d="M -24 2 Q -18 0 -12 2 T 0 2 T 12 2 T 24 2" fill="none" stroke={palette.signal} strokeOpacity={0.35} strokeWidth={1} />
    </>
  );
  const tvArt = (
    <>
      <rect x={-14} y={-10} width={15} height={10} fill="#D8DBE0" />
      <rect x={-14} y={-10} width={15} height={2} fill={brand.primary} />
      <rect x={-12} y={-6} width={11} height={2} fill="#FFD08A" />
      <path d="M -17 0 V -26" stroke={FRAME} strokeWidth={1.2} />
      <path d="M -20 -20 H -14 M -20 -14 H -14" stroke={FRAME} strokeWidth={0.8} />
      <circle cx={-17} cy={-27} r={1.4} fill={palette.danger} />
      <path d="M 9 0 V -7" stroke={FRAME} strokeWidth={1.4} />
      <path d="M 2 -13 Q 9 -3 16 -13" fill={palette.bg} stroke={palette.text} strokeWidth={1.8} strokeLinecap="round" />
    </>
  );

  const station = flatPoint(FLAT_AT.station, FLAT.earth);
  const geo = flatPoint(0, FLAT.geo);
  const shipSat = flatPoint(FLAT_AT.ship, FLAT.leo);
  const labelY = (c: Customer | "station") => flatPoint(FLAT_AT[c], FLAT.earth)[1] + 22;

  return (
    <div className="p-3 sm:p-4" style={{ background: palette.bg }}>
      <svg
        viewBox="0 0 360 326"
        className="mx-auto block h-auto w-full max-w-[520px]"
        role="group"
        aria-label={copy.diagram.label(copy.customers[customer].name)}
        style={{ fontFamily: FONT }}
      >
        <circle cx={FLAT.cx} cy={FLAT.cy} r={FLAT.earth} fill={palette.raised} stroke={palette.signal} strokeOpacity={0.4} />

        {/* What each satellite in the plan can reach, as a glow on the ground. */}
        {patches.map((p, i) => (
          <path
            key={i}
            d={arcPath(FLAT.earth + 3, p.from, p.to)}
            fill="none"
            stroke={p.color}
            strokeOpacity={p.strong ? 0.75 : 0.35}
            strokeWidth={p.strong ? 6 : 4}
            strokeLinecap="round"
          />
        ))}

        <path d={arcPath(FLAT.leo, -FLAT_SPAN, FLAT_SPAN)} fill="none" stroke={plan.orbit === "low" ? palette.signal : palette.line} strokeOpacity={plan.orbit === "low" ? 0.7 : 1} strokeDasharray="3 4" />
        <path d={arcPath(FLAT.geo, -FLAT_SPAN, FLAT_SPAN)} fill="none" stroke={high ? palette.signal : palette.line} strokeOpacity={high ? 0.7 : 1} strokeDasharray="3 4" />

        {/* Each orbit's name and height, with its delay once the learner has seen it. */}
        {text(180, 13, copy.diagram.high(ORBITS.high.altitudeKm.toLocaleString("en-US")), palette.text)}
        {seen.high && text(180, 28, copy.labels.each(ORBITS.high.shortMs), palette.signal, "middle", 700)}
        {text(6, 124, copy.diagram.low(ORBITS.low.altitudeKm.toLocaleString("en-US")), palette.text, "start")}
        {seen.low && text(6, 139, copy.labels.each(ORBITS.low.shortMs), palette.signal, "start", 700)}

        {/* The signal: the farm's live link, or a test travelling its path. */}
        {farmLink && <polyline points={poly(farmLink)} fill="none" stroke={palette.signal} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />}
        {drawn && drawn.length > 1 && (
          <polyline points={poly(drawn)} fill="none" stroke={palette.signal} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        )}
        {laser && laser.length > 1 && (
          <polyline points={poly(laser)} fill="none" stroke={palette.ok} strokeWidth={2.5} strokeDasharray="5 3" strokeLinejoin="round" strokeLinecap="round" />
        )}

        {/* Low orbit: one button for every low satellite drawn. */}
        <g {...button("low", copy.diagram.buttons.low, () => onOrbit("low"))} aria-pressed={plan.orbit === "low"}>
          {sats.map((s, i) => {
            const [x, y] = flatPoint(s.a, FLAT.leo);
            const body = s.relay ? palette.ok : s.lit ? palette.signal : palette.text;
            return (
              <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
                <rect x={-HIT / 2} y={-36} width={HIT} height={HIT} fill="transparent" pointerEvents="all" />
                <g transform={`rotate(${s.a.toFixed(2)})`}>
                  {ring("low", -13, -27, 26, 36)}
                  {/* The solar wing stands up, away from Earth. */}
                  <rect x={-3.5} y={-22} width={7} height={17} fill={CELL} stroke={FRAME} strokeWidth={0.7} />
                  <path d="M -3.5 -16.5 H 3.5 M -3.5 -11 H 3.5" stroke={FRAME} strokeWidth={0.5} />
                  <rect x={-7.5} y={-4} width={15} height={8} rx={1.5} fill={body} />
                  {/* The flat antenna faces down. */}
                  <rect x={-6} y={4} width={12} height={1.6} fill={s.lit ? palette.signal : palette.muted} />
                </g>
              </g>
            );
          })}
        </g>

        {/* High orbit: one satellite that stays over the same spot. */}
        <g {...button("high", copy.diagram.buttons.high, () => onOrbit("high"))} aria-pressed={high} transform={`translate(${geo[0]} ${geo[1]})`}>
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
          <path d="M -6.5 16 Q 0 7.5 6.5 16" fill={palette.bg} stroke={high ? palette.signal : palette.text} strokeWidth={1.6} strokeLinecap="round" />
          <circle cx={0} cy={18} r={1.4} fill={high ? palette.signal : palette.muted} />
        </g>

        {/* The three customers. */}
        {CUSTOMERS.map((c) => site(c, c === "farm" ? farmArt : c === "ship" ? shipArt : tvArt))}

        {/* The ground station: opens a card about what it does. */}
        <g
          {...button("station", copy.diagram.buttons.station, onStation)}
          aria-pressed={stationOpen}
          transform={`translate(${station[0].toFixed(1)} ${station[1].toFixed(1)}) rotate(${FLAT_AT.station})`}
        >
          <rect x={-HIT / 2} y={-28} width={HIT} height={HIT} fill="transparent" pointerEvents="all" />
          {ring("station", -21, -29, 44, 35)}
          <path d="M -15 0 V -20" stroke={FRAME} strokeWidth={1} />
          <circle cx={-15} cy={-21} r={1.3} fill={palette.danger} />
          <path d="M -3 0 L -1.5 -9 H 1.5 L 3 0 Z" fill={FRAME} />
          <path d="M -9.5 -16.5 L 0 -23 L 9.5 -16.5" fill="none" stroke={FRAME} strokeWidth={0.8} />
          <path d="M -11 -18 Q 0 -5 11 -18" fill={palette.bg} stroke={stationOpen ? palette.signal : palette.text} strokeWidth={2} strokeLinecap="round" />
          <circle cx={0} cy={-23} r={1.7} fill={brand.primary} />
          <rect x={9} y={-7} width={11} height={7} fill="#D8DBE0" />
          <rect x={9} y={-7} width={11} height={1.6} fill={brand.primary} />
        </g>

        {CUSTOMERS.map((c) => {
          const [x] = flatPoint(FLAT_AT[c], FLAT.earth);
          const color = c === customer ? palette.signal : served[c] ? palette.ok : palette.text;
          const name = served[c] ? `✓ ${copy.customers[c].site}` : copy.customers[c].site;
          return <g key={c}>{text(x, labelY(c), name, color, "middle", c === customer ? 700 : 600)}</g>;
        })}
        {/* Two lines, so it keeps clear of the TV channel's name at this size. */}
        {text(station[0] - 6, labelY("station"), copy.labels.station.replace(" ", "\n"), palette.muted, "middle", 500)}

        {/* What happened, in words on the drawing too. */}
        {ringTesting && text(6, 158, serving === null ? `✗ ${copy.labels.dropped}` : `✓ ${copy.labels.up}`, serving === null ? palette.danger : palette.ok, "start", 700)}
        {shown?.verdict === "ship-stranded" && finished && text(354, shipSat[1] - 52, `✗ ${copy.labels.noStation.replace(" in", "\nin")}`, palette.danger, "end", 700)}

        {head && <circle cx={head[0]} cy={head[1]} r={5} fill={palette.text} stroke={palette.signal} strokeWidth={2} pointerEvents="none" />}

        {/* What the line colors mean. */}
        {/* Two rows, so the words stay readable on a phone. */}
        <g fontSize={TEXT} fill={palette.muted}>
          <path d="M 8 294 H 24" stroke={palette.signal} strokeWidth={2.5} strokeLinecap="round" />
          <text x={29} y={298}>
            {copy.diagram.radio}
          </text>
          <path d="M 190 294 H 206" stroke={palette.ok} strokeWidth={2.5} strokeLinecap="round" strokeDasharray="5 3" />
          <text x={211} y={298}>
            {copy.diagram.laser}
          </text>
          <path d="M 8 315 H 24" stroke={palette.signal} strokeOpacity={0.5} strokeWidth={6} strokeLinecap="round" />
          <text x={29} y={319}>
            {copy.diagram.reach}
          </text>
        </g>
      </svg>
    </div>
  );
}
