"use client";

// The data center as a floor plan. Every part and every rack is a focusable
// button, so this is the keyboard and screen-reader version of the shift: the
// photo, the power cut, the cooling failure and the failed drive all play out
// here too. A rack that's opened shows its insides under the plan.
//
// Two layouts, picked by the width the plan actually gets, so no text is ever
// drawn under 12px:
// - Wide: power yard on the left, the hall with its cold and hot aisles in
//   the middle, cooling units (and the spare) on the right, the meet-me room
//   up top.
// - Narrow (a phone): the phone, meet-me room and second site along the top,
//   the hall under them, and the power yard stacked under the hall. Racks are
//   at least 44px across, so each one is easy to tap.

import { useEffect, useId, useRef, useState } from "react";
import { ELEMENTS, PHOTO_RACK, elementOf, minutes, parseRack, rackId, rowName, type Row, type Unit } from "./model";
import type { DataCenterViewProps } from "./index";
import { AMBER, hallTones, withAlpha } from "./tones";
import { COPY } from "./copy";

const FONT = { fontFamily: "var(--font-public-sans), system-ui, sans-serif" };
const N = COPY.names;
const ST = COPY.diagramStatus;
const TARGET = parseRack(PHOTO_RACK) ?? { row: "b" as Row, index: 3 };
/** Plan text, in viewBox units. Each layout is sized so this lands at 12px or more on screen. */
const TEXT = 13;
/** Below this width (in CSS pixels) the plan switches to the stacked phone layout. */
const NARROW_BELOW = 680;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

type BoxId =
  | "utility"
  | "switchgear"
  | "ups"
  | "generator"
  | "power"
  | "cold-a"
  | "hot"
  | "cold-b"
  | "cooling-1"
  | "cooling-2"
  | "cooling-3"
  | "mmr"
  | "security"
  | "backup"
  | "phone";

interface Layout {
  w: number;
  h: number;
  /** Largest width to draw it at, in CSS pixels. */
  maxPx: number;
  hall: Box;
  hallLabel: [number, number] | null;
  yardLabel: [number, number] | null;
  rowLabels: Record<Row, [number, number]> | null;
  boxes: Record<BoxId, Box>;
  powerVertical: boolean;
  cellX: (i: number) => number;
  cellW: number;
  rowY: Record<Row, number>;
  rowH: number;
  /** Where each aisle's own label sits, so arrows can keep clear of it. */
  aisleLabelEnd: number;
  power: { util: string; gen: string; swgUps: string; upsHall: string };
  air: Record<Unit, string>;
  /** Small arrows into and out of each rack, given its center x. */
  rackAir: (cx: number) => { coldA: string; hotA: string; hotB: string; coldB: string };
  hotReturn: string[];
  spareReturn: string;
  fiberIn: string[];
  trunk: (cx: number) => string;
  photo: { up: string; store: (cx: number, cy: number) => string; copy: (cx: number, cy: number) => string; atBackup: [number, number] };
}

/* Wide: 720 x 440, drawn about 650px and up, so 1 unit is at least 0.9px and the text is 12px or more. */
const WIDE: Layout = (() => {
  const cellX = (i: number) => 244 + i * 48;
  const rowY: Record<Row, number> = { a: 104, b: 196 };
  return {
    w: 720,
    h: 440,
    maxPx: 820,
    hall: { x: 152, y: 62, w: 428, h: 290 },
    hallLabel: [154, 56],
    yardLabel: [8, 56],
    rowLabels: { a: [196, rowY.a + 25], b: [196, rowY.b + 25] },
    boxes: {
      utility: { x: 8, y: 66, w: 130, h: 46 },
      switchgear: { x: 8, y: 128, w: 130, h: 46 },
      ups: { x: 8, y: 190, w: 130, h: 50 },
      generator: { x: 8, y: 318, w: 130, h: 46 },
      power: { x: 160, y: 92, w: 28, h: 156 },
      "cold-a": { x: 240, y: 70, w: 244, h: 30 },
      hot: { x: 240, y: 148, w: 244, h: 44 },
      "cold-b": { x: 240, y: 240, w: 244, h: 30 },
      "cooling-1": { x: 494, y: 62, w: 82, h: 50 },
      "cooling-3": { x: 494, y: 128, w: 82, h: 66 },
      "cooling-2": { x: 494, y: 210, w: 82, h: 50 },
      mmr: { x: 300, y: 6, w: 136, h: 46 },
      security: { x: 160, y: 296, w: 150, h: 46 },
      backup: { x: 592, y: 6, w: 122, h: 62 },
      phone: { x: 600, y: 386, w: 112, h: 46 },
    },
    powerVertical: true,
    cellX,
    cellW: 44,
    rowY,
    rowH: 40,
    aisleLabelEnd: 330,
    power: {
      util: "M 73 112 V 128",
      gen: "M 8 341 H 3 V 151 H 8",
      swgUps: "M 73 174 V 190",
      upsHall: "M 138 215 H 160",
    },
    air: { 1: "M 494 85 H 340", 2: "M 494 255 H 340" },
    rackAir: (cx) => ({
      coldA: `M ${cx} 94 V 103`,
      hotA: `M ${cx} 146 V 157`,
      hotB: `M ${cx} 194 V 183`,
      coldB: `M ${cx} 246 V 237`,
    }),
    hotReturn: ["M 340 170 H 486", "M 486 170 V 92 H 492", "M 486 170 V 235 H 492"],
    spareReturn: "M 486 161 H 492",
    fiberIn: ["M 330 0 V 6", "M 368 0 V 6", "M 406 0 V 6"],
    trunk: (cx) => `M ${cx} 52 V ${rowY.b}`,
    photo: {
      up: "M 656 386 V 300 H 586 V 29 H 436",
      store: (cx, cy) => `M ${cx} 52 V ${cy}`,
      copy: (cx, cy) => `M ${cx + 4} ${cy} V 52 M 436 18 H 592`,
      atBackup: [696, 12],
    },
  };
})();

/* Narrow: 330 wide, drawn edge to edge on a phone (about 1 unit per pixel). Racks are 44 units across. */
const NARROW: Layout = (() => {
  const cellX = (i: number) => 8 + i * 46;
  const rowY: Record<Row, number> = { a: 118, b: 206 };
  return {
    w: 330,
    h: 482,
    maxPx: 420,
    hall: { x: 2, y: 76, w: 326, h: 270 },
    hallLabel: null,
    yardLabel: [8, 366],
    rowLabels: null,
    boxes: {
      phone: { x: 6, y: 6, w: 84, h: 60 },
      mmr: { x: 104, y: 6, w: 118, h: 60 },
      backup: { x: 236, y: 6, w: 88, h: 60 },
      "cold-a": { x: 8, y: 84, w: 228, h: 30 },
      hot: { x: 8, y: 168, w: 228, h: 34 },
      "cold-b": { x: 8, y: 256, w: 228, h: 30 },
      "cooling-1": { x: 244, y: 84, w: 80, h: 56 },
      "cooling-3": { x: 244, y: 146, w: 80, h: 76 },
      "cooling-2": { x: 244, y: 228, w: 80, h: 58 },
      power: { x: 8, y: 294, w: 228, h: 44 },
      security: { x: 244, y: 294, w: 80, h: 44 },
      switchgear: { x: 6, y: 374, w: 154, h: 46 },
      ups: { x: 170, y: 374, w: 154, h: 46 },
      utility: { x: 6, y: 430, w: 154, h: 46 },
      generator: { x: 170, y: 430, w: 154, h: 46 },
    },
    powerVertical: false,
    cellX,
    cellW: 44,
    rowY,
    rowH: 46,
    aisleLabelEnd: 100,
    power: {
      util: "M 83 430 V 420",
      gen: "M 170 453 H 165 V 408 H 160",
      swgUps: "M 160 390 H 170",
      upsHall: "M 220 374 V 338",
    },
    air: { 1: "M 244 99 H 110", 2: "M 244 271 H 110" },
    rackAir: (cx) => ({
      coldA: `M ${cx} 108 V 117`,
      hotA: `M ${cx} 162 V 172`,
      hotB: `M ${cx} 208 V 198`,
      coldB: `M ${cx} 262 V 253`,
    }),
    hotReturn: ["M 100 185 H 238", "M 238 185 V 112 H 243", "M 238 185 V 257 H 243"],
    spareReturn: "M 238 185 H 243",
    fiberIn: [],
    trunk: (cx) => `M ${cx} 66 V ${rowY.b}`,
    photo: {
      up: "M 90 36 H 104",
      store: (cx, cy) => `M ${cx} 66 V ${cy}`,
      copy: (cx, cy) => `M ${cx + 4} ${cy} V 66 M 222 22 H 236`,
      atBackup: [311, 47],
    },
  };
})();

/** The width the plan gets, so it can pick a layout and keep its text readable. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof ResizeObserver === "undefined") {
      const raf = requestAnimationFrame(() => setWidth(el.clientWidth));
      return () => cancelAnimationFrame(raf);
    }
    // Reports the starting width as soon as it's observed, then every change.
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, width };
}

export function DataCenterFlat({
  palette,
  brand,
  reducedMotion,
  selected,
  photo,
  power,
  gridUp,
  generator,
  batteryLeft,
  failedUnit,
  spareOn,
  temps,
  idleRow,
  downRow,
  fault,
  rebuilding,
  hints,
  onSelect,
}: DataCenterViewProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { ref, width } = useWidth();
  const narrow = width > 0 && width < NARROW_BELOW;
  const L = narrow ? NARROW : WIDE;
  // On a very small screen the plan can still land under a pixel per unit: grow the text to match.
  const drawn = Math.min(Math.max((width || L.maxPx) - (narrow ? 12 : 32), 1), L.maxPx);
  const fs = Math.max(TEXT, Math.round((122 * L.w) / drawn) / 10);
  const animate = !reducedMotion;
  const tones = hallTones(palette);
  const { cold, hot, fiber } = tones;
  const liveLine = brand.primary;

  const lineFor = (state: "live" | "idle" | "dead") => ({
    stroke: state === "live" ? liveLine : state === "dead" ? palette.danger : palette.line,
    strokeDasharray: state === "dead" ? "5 4" : undefined,
    className: state === "live" && animate ? "ff-dc-flow" : undefined,
  });

  const dark = power === "dark";
  const util = lineFor(gridUp ? "live" : "dead");
  const gen = lineFor(power === "generator" ? "live" : "idle");
  const swgUps = lineFor(power === "normal" || power === "generator" ? "live" : "dead");
  const upsHall = lineFor(dark ? "dead" : "live");
  const lowBattery = batteryLeft !== null && batteryLeft < 60;

  const unitOn = (u: Unit) => failedUnit !== u;
  // A row gets cold air from its own unit, or from the spare once it's running.
  const rowCold = (u: Unit) => unitOn(u) || spareOn;
  const spot = (id: BoxId) => ({ id, box: L.boxes[id], sel: selected === id, hint: hints.includes(id), onSelect, palette, accent: brand.primary, fs });

  // The photo lights its path node by node, as in 3D.
  const order = ["idle", "up", "store", "copy", "done"];
  const step = order.indexOf(photo);
  const lit = { mmr: step >= 1, rack: step >= 2, backup: step >= 3 };

  const photoSeg = (seg: "up" | "store" | "copy") => {
    const me = order.indexOf(seg);
    if (photo === "idle" || step < me) return null;
    const active = step === me;
    return {
      stroke: active ? palette.signal : palette.ok,
      strokeWidth: active ? 3 : 2,
      strokeDasharray: active ? "6 5" : undefined,
      className: active && animate ? "ff-dc-flow" : undefined,
      opacity: active ? 1 : 0.7,
    };
  };

  const cellCenter = L.cellX(TARGET.index) + L.cellW / 2;
  const cellMid = L.rowY[TARGET.row] + L.rowH / 2;
  const openRack = parseRack(selected) ?? (photo === "store" ? TARGET : null);
  const openId = openRack ? rackId(openRack.row, openRack.index) : null;

  return (
    <div ref={ref} className={narrow ? "px-1.5 py-3" : "p-3 sm:p-4"} style={{ background: palette.bg }}>
      {width > 0 && (
        <svg
          viewBox={`0 0 ${L.w} ${L.h}`}
          className="mx-auto block h-auto w-full"
          style={{ maxWidth: L.maxPx }}
          role="group"
          aria-label={COPY.diagram.label}
        >
          <defs>
            <style>{`.ff-dc-flow{stroke-dasharray:6 5;animation:ffDcFlow 1.1s linear infinite}@keyframes ffDcFlow{to{stroke-dashoffset:-11}}@keyframes ffDcPulse{0%,55%{opacity:1}56%,100%{opacity:.35}}.ff-dc-pulse{animation:ffDcPulse 1.2s steps(1) infinite}`}</style>
            {(
              [
                ["cold", cold],
                ["hot", hot],
              ] as const
            ).map(([k, c]) => (
              <marker key={k} id={`${uid}-${k}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill={c} />
              </marker>
            ))}
          </defs>

          {/* Hall outline */}
          <rect x={L.hall.x} y={L.hall.y} width={L.hall.w} height={L.hall.h} rx={10} fill={palette.panel} stroke={palette.line} />
          {L.hallLabel && (
            <text x={L.hallLabel[0]} y={L.hallLabel[1]} fontSize={fs} fill={palette.muted} style={FONT}>
              {N.hall}
            </text>
          )}
          {L.yardLabel && (
            <text x={L.yardLabel[0]} y={L.yardLabel[1]} fontSize={fs} fill={palette.muted} style={FONT}>
              {COPY.diagram.powerYard}
            </text>
          )}

          {/* Power path */}
          <path d={L.power.util} fill="none" strokeWidth={3} {...util} />
          <path d={L.power.gen} fill="none" strokeWidth={3} {...gen} />
          <path d={L.power.swgUps} fill="none" strokeWidth={3} {...swgUps} />
          <path d={L.power.upsHall} fill="none" strokeWidth={3} {...upsHall} />

          <Spot {...spot("utility")} label={N.utility} status={gridUp ? ST.on : ST.out} stroke={gridUp ? undefined : palette.danger} />
          <Spot
            {...spot("switchgear")}
            label={N.switchgear}
            status={power === "normal" ? ST.onUtility : power === "ups" ? ST.onBatteries : power === "generator" ? ST.onGenerator : ST.dark}
            stroke={dark ? palette.danger : undefined}
          />
          <Spot
            {...spot("ups")}
            label={N.ups}
            status={
              power === "ups"
                ? ST.carrying(minutes(batteryLeft ?? 0))
                : power === "generator"
                  ? ST.recharging
                  : dark
                    ? ST.empty
                    : ST.charged
            }
            stroke={dark || lowBattery ? palette.danger : power === "ups" ? palette.signal : undefined}
          />
          <Spot
            {...spot("generator")}
            label={N.generator}
            status={
              generator === "loaded" ? ST.loaded : generator === "running" ? ST.ready : generator === "starting" ? ST.starting : ST.standby
            }
            stroke={generator === "loaded" ? palette.ok : generator === "running" ? palette.signal : undefined}
          />

          {/* Power to the racks */}
          <Spot {...spot("power")} label={N.power} vertical={L.powerVertical} />

          {/* Aisles */}
          <Spot {...spot("cold-a")} label={N.coldAisle} fill={withAlpha(cold, 0.15)} stroke={withAlpha(cold, 0.5)} small />
          <Spot {...spot("hot")} label={N.hotAisle} fill={withAlpha(hot, 0.13)} stroke={withAlpha(hot, 0.5)} small />
          <Spot {...spot("cold-b")} label={N.coldAisle} fill={withAlpha(cold, 0.15)} stroke={withAlpha(cold, 0.5)} small />

          {/* The fiber trunk from the meet-me room runs overhead, under the racks in this plan */}
          <path d={L.trunk(cellCenter)} stroke={fiber} strokeWidth={1.5} opacity={0.55} pointerEvents="none" />

          {/* Rows of racks: every rack is its own button */}
          {(["a", "b"] as Row[]).map((r) => {
            const heat = temps ? Math.max(0, Math.min(1, (temps[r] - 72) / 18)) : 0;
            const idle = idleRow === r;
            const off = dark || downRow === r;
            const y = L.rowY[r];
            return (
              <g key={r}>
                {L.rowLabels && (
                  <text x={L.rowLabels[r][0]} y={L.rowLabels[r][1]} fontSize={fs} fontWeight={700} fill={palette.muted} style={FONT}>
                    {rowName(r)}
                  </text>
                )}
                {Array.from({ length: 5 }, (_, i) => {
                  const id = rackId(r, i);
                  const x = L.cellX(i);
                  const isSel = selected === id;
                  const isOpen = openId === id;
                  const writing = lit.rack && r === TARGET.row && i === TARGET.index;
                  const faulty = fault?.rack === id;
                  const hinted = hints.includes(id);
                  const activate = () => onSelect(id);
                  const cx = x + L.cellW / 2;
                  return (
                    <g
                      key={i}
                      role="button"
                      tabIndex={0}
                      aria-label={COPY.diagram.rackAria(rowName(r), i + 1, temps ? temps[r] : null, isOpen, faulty && !rebuilding)}
                      aria-pressed={isSel}
                      className="cursor-pointer outline-none [&:focus-visible>.ring]:[stroke-opacity:1] [&:hover>.ring]:[stroke-opacity:0.6]"
                      onClick={activate}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          activate();
                        }
                      }}
                    >
                      <rect
                        className="ring"
                        x={x - 3}
                        y={y - 3}
                        width={L.cellW + 6}
                        height={L.rowH + 6}
                        rx={5}
                        fill="none"
                        stroke={palette.signal}
                        strokeWidth={2}
                        strokeDasharray={hinted ? "5 3" : undefined}
                        strokeOpacity={hinted ? 1 : 0}
                      />
                      <rect
                        x={x}
                        y={y}
                        width={L.cellW}
                        height={L.rowH}
                        rx={3}
                        fill={isOpen ? palette.bg : palette.raised}
                        stroke={isSel ? brand.primary : writing ? palette.signal : palette.line}
                        strokeWidth={isSel || writing ? 2.5 : 1}
                        opacity={idle || off ? 0.55 : 1}
                      />
                      {heat > 0 && <rect x={x} y={y} width={L.cellW} height={L.rowH} rx={3} fill={palette.danger} opacity={heat * 0.55} pointerEvents="none" />}
                      {/* Front lights face the cold aisle; an open rack shows its servers as bars */}
                      {isOpen
                        ? [0, 1, 2, 3].map((k) => (
                            <rect
                              key={k}
                              x={x + 5}
                              y={y + 4 + k * ((L.rowH - 8) / 4)}
                              width={L.cellW - 10}
                              height={(L.rowH - 8) / 4 - 2}
                              rx={1}
                              fill={palette.panel}
                              stroke={fault?.rack === id && fault.server === k ? AMBER : palette.line}
                              strokeWidth={fault?.rack === id && fault.server === k ? 1.5 : 0.6}
                            />
                          ))
                        : [0, 1, 2].map((k) => (
                            <circle
                              key={k}
                              cx={x + 9 + k * ((L.cellW - 18) / 2)}
                              cy={y + (r === "a" ? 5 : L.rowH - 5)}
                              r={2}
                              fill={idle || off ? palette.line : palette.ok}
                            />
                          ))}
                      {/* Its short name, unless the fault mark takes its place */}
                      {!isOpen && !faulty && (
                        <text x={cx} y={y + L.rowH / 2 + fs * 0.36} fontSize={fs} fontWeight={700} textAnchor="middle" fill={palette.text} style={FONT} pointerEvents="none">
                          {COPY.diagram.rackShort(rowName(r), i + 1)}
                        </text>
                      )}
                      {/* The status light on top of the rack: amber with "!" for a fault, green with a tick while it rebuilds */}
                      {faulty && (
                        <g pointerEvents="none" className={animate && !rebuilding ? "ff-dc-pulse" : undefined}>
                          <circle cx={cx} cy={y + L.rowH / 2} r={fs * 0.72} fill={rebuilding ? palette.ok : AMBER} stroke={palette.bg} strokeWidth={1.5} />
                          <text x={cx} y={y + L.rowH / 2 + fs * 0.36} fontSize={fs} fontWeight={800} textAnchor="middle" fill="#111" style={FONT}>
                            {rebuilding ? "✓" : "!"}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* Airflow */}
          {([1, 2] as Unit[]).map((u) => (
            <path
              key={u}
              d={L.air[u]}
              fill="none"
              stroke={rowCold(u) ? cold : palette.line}
              strokeWidth={2}
              strokeDasharray={rowCold(u) ? undefined : "3 4"}
              className={rowCold(u) && animate ? "ff-dc-flow" : undefined}
              markerEnd={rowCold(u) ? `url(#${uid}-cold)` : undefined}
              pointerEvents="none"
            />
          ))}
          {Array.from({ length: 5 }, (_, i) => {
            const a = L.rackAir(L.cellX(i) + L.cellW / 2);
            return (
              <g key={i} pointerEvents="none">
                {rowCold(1) && <path d={a.coldA} stroke={cold} strokeWidth={1.5} markerEnd={`url(#${uid}-cold)`} />}
                {rowCold(2) && <path d={a.coldB} stroke={cold} strokeWidth={1.5} markerEnd={`url(#${uid}-cold)`} />}
                <path d={a.hotA} stroke={hot} strokeWidth={1.5} markerEnd={`url(#${uid}-hot)`} />
                <path d={a.hotB} stroke={hot} strokeWidth={1.5} markerEnd={`url(#${uid}-hot)`} />
              </g>
            );
          })}
          {/* Hot air returns overhead to the units (and to the spare once it runs) */}
          {L.hotReturn.map((d, i) => (
            <path
              key={d}
              d={d}
              fill="none"
              stroke={hot}
              strokeWidth={2}
              className={i === 0 && animate ? "ff-dc-flow" : undefined}
              markerEnd={i > 0 ? `url(#${uid}-hot)` : undefined}
              pointerEvents="none"
            />
          ))}
          {spareOn && <path d={L.spareReturn} fill="none" stroke={hot} strokeWidth={2} markerEnd={`url(#${uid}-hot)`} pointerEvents="none" />}

          {/* Cooling units */}
          {([1, 2] as Unit[]).map((u) => (
            <Spot
              key={u}
              {...spot(u === 1 ? "cooling-1" : "cooling-2")}
              label={N.coolingShort(u)}
              status={unitOn(u) ? ST.running : ST.stopped}
              stroke={!unitOn(u) ? palette.danger : undefined}
            />
          ))}
          <Spot {...spot("cooling-3")} label={N.spareShort} status={spareOn ? ST.running : ST.standby} stroke={spareOn ? palette.ok : undefined} />

          {/* Fiber: providers into the meet-me room, then a trunk to the rows */}
          {L.fiberIn.map((d) => (
            <path key={d} d={d} stroke={fiber} strokeWidth={2.5} pointerEvents="none" />
          ))}
          <Spot {...spot("mmr")} label={N.mmr} status={ST.internetIn} stroke={lit.mmr ? palette.signal : undefined} />

          <Spot {...spot("security")} label={N.security} />
          <Spot {...spot("backup")} label={N.backup} status={lit.backup ? ST.photoHere : ST.farAway} stroke={lit.backup ? palette.signal : undefined} />
          <Spot {...spot("phone")} label={N.phone} />

          {/* The photo's trip */}
          {(() => {
            const up = photoSeg("up");
            const store = photoSeg("store");
            const copy = photoSeg("copy");
            return (
              <g pointerEvents="none">
                {up && <path d={L.photo.up} fill="none" {...up} />}
                {store && <path d={L.photo.store(cellCenter, cellMid)} fill="none" {...store} />}
                {copy && <path d={L.photo.copy(cellCenter, cellMid)} fill="none" {...copy} />}
                {(photo === "copy" || photo === "done") && (
                  <rect x={cellCenter - 6} y={cellMid - 5} width={12} height={10} rx={1.5} fill={brand.accent} stroke={palette.bg} />
                )}
                {photo === "done" && (
                  <rect x={L.photo.atBackup[0]} y={L.photo.atBackup[1]} width={12} height={10} rx={1.5} fill={brand.accent} stroke={palette.bg} />
                )}
              </g>
            );
          })()}
        </svg>
      )}
      <p className="mx-auto mt-2 text-sm" style={{ color: palette.muted, maxWidth: L.maxPx }}>
        {COPY.diagram.legend}{" "}
        {selected ? COPY.diagram.selected(parseRack(selected) ? COPY.rack.which(rowName(parseRack(selected)!.row), parseRack(selected)!.index + 1) : ELEMENTS[elementOf(selected)].name) : COPY.diagram.everyBox}
      </p>
      {openRack && (
        <RackInside
          row={openRack.row}
          index={openRack.index}
          fault={fault && fault.rack === openId ? fault.server : null}
          rebuilding={rebuilding}
          off={dark || downRow === openRack.row}
          palette={palette}
          brand={brand}
          animate={animate}
          maxPx={L.maxPx}
        />
      )}
    </div>
  );
}

/**
 * An opened rack, drawn as an elevation: switch at the top, four servers,
 * power strip down the side. A server with a failed drive shows its amber
 * light and says so in words (green and blinking while the new drive rebuilds).
 */
function RackInside({
  row,
  index,
  fault,
  rebuilding,
  off,
  palette,
  brand,
  animate,
  maxPx,
}: {
  row: Row;
  index: number;
  /** The server (0 = top) with the failed drive, if any. */
  fault: number | null;
  rebuilding: boolean;
  /** No power (or shut down by heat): every light is out. */
  off: boolean;
  palette: DataCenterViewProps["palette"];
  brand: DataCenterViewProps["brand"];
  animate: boolean;
  maxPx: number;
}) {
  const which = COPY.rack.which(rowName(row), index + 1);
  const D = COPY.diagram;
  const units = [
    { label: D.switchUnit, kind: "switch" as const, server: -1 },
    ...[0, 1, 2, 3].map((k) => ({
      label: fault === k ? (rebuilding ? D.serverRebuild(k + 1) : D.serverFault(k + 1)) : D.serverUnit(k + 1),
      kind: "server" as const,
      server: k,
    })),
  ];
  return (
    <section className="mx-auto mt-3 rounded-xl border p-3" style={{ borderColor: palette.line, background: palette.panel, maxWidth: maxPx }} aria-label={COPY.diagram.rackHeading(which)}>
      <style>{`@keyframes ffDcBlink{0%,60%{opacity:1}61%,100%{opacity:.25}}.ff-dc-blink{animation:ffDcBlink .9s steps(1) infinite}`}</style>
      <p className="text-sm font-semibold" style={{ color: palette.text }}>
        {COPY.diagram.rackHeading(which)}
      </p>
      <div className="mt-2 flex items-stretch gap-3">
        <div className="flex w-[150px] shrink-0 gap-1.5 rounded-md border p-1.5" style={{ borderColor: palette.line, background: "#111215" }} aria-hidden>
          <div className="flex flex-1 flex-col gap-1">
            {units.map((u, k) => (
              <div key={u.label} className="flex items-center gap-1 rounded-sm px-1.5" style={{ height: u.kind === "switch" ? 18 : 26, background: "#24262B", borderLeft: `3px solid ${brand.primary}` }}>
                {u.kind === "switch"
                  ? Array.from({ length: 9 }, (_, p) => (
                      <span key={p} className="h-1.5 w-1.5 rounded-[1px]" style={{ background: "#060607", boxShadow: p < 6 && !off ? `inset 0 -1px 0 ${palette.ok}` : undefined }} />
                    ))
                  : Array.from({ length: 5 }, (_, p) => {
                      // The second drive bay of the failed server holds the bad drive.
                      const bad = u.server === fault && p === 1;
                      const color = off ? "#2B2D33" : bad ? (rebuilding ? palette.ok : AMBER) : p === 4 ? brand.accent : palette.ok;
                      return (
                        <span
                          key={p}
                          className={animate && !off && (!bad || rebuilding) ? "ff-dc-blink" : undefined}
                          style={{
                            width: bad ? 8 : 4,
                            height: bad ? 8 : 4,
                            borderRadius: 1,
                            background: color,
                            animationDelay: `${(k * 5 + p) * 0.13}s`,
                          }}
                        />
                      );
                    })}
              </div>
            ))}
          </div>
          <div className="w-2 rounded-sm" style={{ background: "#1B1C1F", boxShadow: `inset 0 0 0 1px ${palette.line}` }} />
        </div>
        <ul className="flex flex-col justify-between py-0.5 text-[13px]" style={{ color: palette.muted }}>
          {units.map((u) => (
            <li key={u.label} style={u.server === fault && fault !== null ? { color: rebuilding ? palette.ok : AMBER, fontWeight: 700 } : undefined}>
              {u.server === fault && fault !== null ? (rebuilding ? "✓ " : "! ") : ""}
              {u.label}
            </li>
          ))}
          <li style={{ color: palette.text }}>{COPY.diagram.pdu}</li>
        </ul>
      </div>
    </section>
  );
}

/** Splits text over two lines when it won't fit its box. */
function fitLines(label: string, fontSize: number, room: number): string[] {
  if (label.length * fontSize * 0.56 <= room || !label.includes(" ")) return [label];
  const mid = label.length / 2;
  let cut = -1;
  for (let i = 0; i < label.length; i++) {
    if (label[i] === " " && (cut < 0 || Math.abs(i - mid) < Math.abs(cut - mid))) cut = i;
  }
  return [label.slice(0, cut), label.slice(cut + 1)];
}

function Spot({
  id,
  box,
  sel,
  hint = false,
  onSelect,
  palette,
  accent,
  fs,
  label,
  status,
  fill,
  stroke,
  small = false,
  vertical = false,
}: {
  id: string;
  box: Box;
  sel: boolean;
  /** Glows: this is where the incident is. */
  hint?: boolean;
  onSelect: (id: string | null) => void;
  palette: DataCenterViewProps["palette"];
  accent: string;
  /** Text size in plan units. */
  fs: number;
  label: string;
  status?: string;
  fill?: string;
  stroke?: string;
  /** An aisle: one quiet line of text, vertically centered. */
  small?: boolean;
  vertical?: boolean;
}) {
  const { x, y, w, h } = box;
  const activate = () => onSelect(id);
  const line = Math.round(fs * 1.18);
  const lines = vertical || small ? [label] : fitLines(label, fs, w - 12);
  const statusLines = status && !small ? fitLines(status, fs, w - 12) : [];
  const top = y + 6 + fs;
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={status ? `${label}: ${status}` : label}
      aria-pressed={sel}
      className="cursor-pointer outline-none [&:focus-visible>rect.face]:stroke-[3] [&:focus-visible>rect.face]:[stroke:var(--ff-focus)] [&:hover>rect.face]:stroke-[2]"
      style={{ "--ff-focus": palette.signal } as React.CSSProperties}
      onClick={activate}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activate();
        }
      }}
    >
      {hint && <rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx={9} fill="none" stroke={palette.signal} strokeWidth={2} strokeDasharray="5 3" />}
      <rect className="face" x={x} y={y} width={w} height={h} rx={6} fill={fill ?? palette.raised} stroke={sel ? accent : stroke ?? palette.line} strokeWidth={sel ? 2.5 : 1.25} />
      {vertical ? (
        <text
          x={x + w / 2 + fs * 0.36}
          y={y + h / 2}
          fontSize={fs}
          fontWeight={700}
          textAnchor="middle"
          fill={palette.text}
          transform={`rotate(-90 ${x + w / 2 + fs * 0.36} ${y + h / 2})`}
          style={FONT}
        >
          {label}
        </text>
      ) : (
        <>
          <text x={x + 6} y={small ? y + h / 2 + fs * 0.36 : top} fontSize={fs} fontWeight={700} fill={small ? palette.muted : palette.text} style={FONT}>
            {lines.map((l, i) => (
              <tspan key={i} x={x + 6} dy={i === 0 ? 0 : line}>
                {l}
              </tspan>
            ))}
          </text>
          {statusLines.length > 0 && (
            <text
              x={x + 6}
              y={top + lines.length * line + 1}
              fontSize={fs}
              fill={stroke && stroke !== palette.line ? stroke : palette.muted}
              style={FONT}
            >
              {statusLines.map((l, i) => (
                <tspan key={i} x={x + 6} dy={i === 0 ? 0 : line}>
                  {l}
                </tspan>
              ))}
            </text>
          )}
        </>
      )}
    </g>
  );
}
