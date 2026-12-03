"use client";

// The data center as a floor plan: power yard on the left, the hall with its
// cold and hot aisles in the middle, cooling units (and the spare) on the
// right, and the meet-me room up top. Every part and every rack is a focusable
// button, so this is the keyboard and screen-reader version of the shift: the
// photo, the power cut, the cooling failure and the failed drive all play out
// here too. A rack that's opened shows its insides under the plan.

import { useId } from "react";
import { ELEMENTS, PHOTO_RACK, SPARE, elementOf, minutes, parseRack, rackId, rowName, type Row, type Unit } from "./model";
import type { DataCenterViewProps } from "./index";
import { AMBER, hallTones, withAlpha } from "./tones";
import { COPY } from "./copy";

const FONT = { fontFamily: "var(--font-public-sans), system-ui, sans-serif" };
const N = COPY.names;
const ST = COPY.diagramStatus;

const CELL_X = (i: number) => 226 + i * 44;
const CELL_W = 40;
const ROW_Y: Record<Row, number> = { a: 100, b: 182 };
const ROW_H = 32;
const TARGET = parseRack(PHOTO_RACK) ?? { row: "b" as Row, index: 3 };
/** Cold-air arrows stop short of the aisle's label, so they never run through it. */
const AIR_END = 284;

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
  const spot = (id: string) => ({ id, sel: selected === id, hint: hints.includes(id), onSelect, palette, accent: brand.primary });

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

  const cellCenter = CELL_X(TARGET.index) + CELL_W / 2;
  const cellMid = ROW_Y[TARGET.row] + ROW_H / 2;
  const openRack = parseRack(selected) ?? (photo === "store" ? TARGET : null);
  const openId = openRack ? rackId(openRack.row, openRack.index) : null;

  return (
    <div className="p-3 sm:p-4" style={{ background: palette.bg }}>
      <svg viewBox="0 0 700 420" className="mx-auto block h-auto w-full max-w-[640px]" role="group" aria-label={COPY.diagram.label}>
        <defs>
          <style>{`.ff-dc-flow{stroke-dasharray:6 5;animation:ffDcFlow 1.1s linear infinite}@keyframes ffDcFlow{to{stroke-dashoffset:-11}}@keyframes ffDcPulse{0%,55%{opacity:1}56%,100%{opacity:.3}}.ff-dc-pulse{animation:ffDcPulse 1.2s steps(1) infinite}`}</style>
          {(
            [
              ["cold", cold],
              ["hot", hot],
              ["sig", palette.signal],
            ] as const
          ).map(([k, c]) => (
            <marker key={k} id={`${uid}-${k}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill={c} />
            </marker>
          ))}
        </defs>

        {/* Hall outline */}
        <rect x={150} y={60} width={410} height={280} rx={10} fill={palette.panel} stroke={palette.line} />
        <text x={152} y={54} fontSize={10} fill={palette.muted} style={FONT}>
          {N.hall}
        </text>

        {/* Power path */}
        <path d="M 67 108 V 128" fill="none" strokeWidth={3} {...util} />
        <path d="M 12 319 H 5 V 147 H 12" fill="none" strokeWidth={3} {...gen} />
        <path d="M 67 166 V 186" fill="none" strokeWidth={3} {...swgUps} />
        <path d="M 122 209 H 158" fill="none" strokeWidth={3} {...upsHall} />

        <Spot {...spot("utility")} label={N.utility} status={gridUp ? ST.on : ST.out} x={12} y={70} w={110} h={38} stroke={gridUp ? undefined : palette.danger} />
        <Spot
          {...spot("switchgear")}
          label={N.switchgear}
          status={power === "normal" ? ST.onUtility : power === "ups" ? ST.onBatteries : power === "generator" ? ST.onGenerator : ST.dark}
          x={12}
          y={128}
          w={110}
          h={38}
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
          x={12}
          y={186}
          w={110}
          h={46}
          stroke={dark || lowBattery ? palette.danger : power === "ups" ? palette.signal : undefined}
        />
        <Spot
          {...spot("generator")}
          label={N.generator}
          status={
            generator === "loaded" ? ST.loaded : generator === "running" ? ST.ready : generator === "starting" ? ST.starting : ST.standby
          }
          x={12}
          y={300}
          w={110}
          h={38}
          stroke={generator === "loaded" ? palette.ok : generator === "running" ? palette.signal : undefined}
        />

        {/* Power to the racks: a bar down the side of the rows */}
        <Spot {...spot("power")} label={N.power} x={158} y={96} w={26} h={130} vertical />

        {/* Aisles */}
        <Spot {...spot("cold-a")} label={N.coldAisle} x={222} y={70} w={224} h={26} fill={withAlpha(cold, 0.15)} stroke={withAlpha(cold, 0.5)} small />
        <Spot {...spot("hot")} label={N.hotAisle} x={222} y={136} w={224} h={42} fill={withAlpha(hot, 0.13)} stroke={withAlpha(hot, 0.5)} small labelY={152} />
        <Spot {...spot("cold-b")} label={N.coldAisle} x={222} y={218} w={224} h={26} fill={withAlpha(cold, 0.15)} stroke={withAlpha(cold, 0.5)} small labelY={235} />

        {/* Rows of racks: every rack is its own button */}
        {(["a", "b"] as Row[]).map((r) => {
          const heat = temps ? Math.max(0, Math.min(1, (temps[r] - 72) / 18)) : 0;
          const idle = idleRow === r;
          const off = dark || downRow === r;
          return (
            <g key={r}>
              <text x={190} y={ROW_Y[r] + 20} fontSize={9.5} fontWeight={700} fill={palette.muted} style={FONT}>
                {rowName(r)}
              </text>
              {Array.from({ length: 5 }, (_, i) => {
                const id = rackId(r, i);
                const isSel = selected === id;
                const isOpen = openId === id;
                const writing = lit.rack && r === TARGET.row && i === TARGET.index;
                const faulty = fault?.rack === id;
                const hinted = hints.includes(id);
                const activate = () => onSelect(id);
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
                    <rect className="ring" x={CELL_X(i) - 3} y={ROW_Y[r] - 3} width={CELL_W + 6} height={ROW_H + 6} rx={5} fill="none" stroke={palette.signal} strokeWidth={2} strokeOpacity={hinted ? 1 : 0} />
                    <rect
                      x={CELL_X(i)}
                      y={ROW_Y[r]}
                      width={CELL_W}
                      height={ROW_H}
                      rx={3}
                      fill={isOpen ? palette.bg : palette.raised}
                      stroke={isSel ? brand.primary : writing ? palette.signal : palette.line}
                      strokeWidth={isSel || writing ? 2 : 1}
                      opacity={idle || off ? 0.55 : 1}
                    />
                    {heat > 0 && <rect x={CELL_X(i)} y={ROW_Y[r]} width={CELL_W} height={ROW_H} rx={3} fill={palette.danger} opacity={heat * 0.55} pointerEvents="none" />}
                    {/* Front lights face the cold aisle; an open rack shows its servers */}
                    {isOpen
                      ? [0, 1, 2, 3].map((k) => (
                          <rect key={k} x={CELL_X(i) + 5} y={ROW_Y[r] + 4 + k * 6.5} width={CELL_W - 10} height={4.5} rx={1} fill={palette.panel} stroke={palette.line} strokeWidth={0.6} />
                        ))
                      : [0, 1, 2].map((k) => (
                          <circle key={k} cx={CELL_X(i) + 9 + k * 11} cy={ROW_Y[r] + (r === "a" ? 6 : ROW_H - 6)} r={2} fill={idle || off ? palette.line : palette.ok} />
                        ))}
                    {/* The status light on top of the rack: amber for a fault, green while it rebuilds */}
                    {faulty && (
                      <circle
                        cx={CELL_X(i) + CELL_W / 2}
                        cy={ROW_Y[r] + ROW_H / 2}
                        r={5}
                        fill={rebuilding ? palette.ok : AMBER}
                        stroke={palette.bg}
                        strokeWidth={1.5}
                        className={animate ? "ff-dc-pulse" : undefined}
                        pointerEvents="none"
                      />
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* Airflow */}
        {([1, 2] as Unit[]).map((u) => {
          const y = u === 1 ? 77 : 239;
          return (
            <path
              key={u}
              d={`M 468 ${y} H ${AIR_END}`}
              fill="none"
              stroke={rowCold(u) ? cold : palette.line}
              strokeWidth={2}
              strokeDasharray={rowCold(u) ? undefined : "3 4"}
              className={rowCold(u) && animate ? "ff-dc-flow" : undefined}
              markerEnd={rowCold(u) ? `url(#${uid}-cold)` : undefined}
              pointerEvents="none"
            />
          );
        })}
        {Array.from({ length: 5 }, (_, i) => {
          const cx = CELL_X(i) + CELL_W / 2;
          return (
            <g key={i} pointerEvents="none">
              {rowCold(1) && <path d={`M ${cx} 92 V 99`} stroke={cold} strokeWidth={1.5} markerEnd={`url(#${uid}-cold)`} />}
              {rowCold(2) && <path d={`M ${cx} 223 V 216`} stroke={cold} strokeWidth={1.5} markerEnd={`url(#${uid}-cold)`} />}
              <path d={`M ${cx} 133 V 142`} stroke={hot} strokeWidth={1.5} markerEnd={`url(#${uid}-hot)`} />
              <path d={`M ${cx} 181 V 172`} stroke={hot} strokeWidth={1.5} markerEnd={`url(#${uid}-hot)`} />
            </g>
          );
        })}
        {/* Hot air returns overhead to the units (and to the spare once it runs) */}
        <path d="M 300 160 H 458" fill="none" stroke={hot} strokeWidth={2} className={animate ? "ff-dc-flow" : undefined} pointerEvents="none" />
        <path d="M 458 160 V 88 H 466" fill="none" stroke={hot} strokeWidth={2} markerEnd={`url(#${uid}-hot)`} pointerEvents="none" />
        <path d="M 458 160 V 228 H 466" fill="none" stroke={hot} strokeWidth={2} markerEnd={`url(#${uid}-hot)`} pointerEvents="none" />
        {spareOn && <path d="M 458 158 H 466" fill="none" stroke={hot} strokeWidth={2} markerEnd={`url(#${uid}-hot)`} pointerEvents="none" />}

        {/* Cooling units */}
        {([1, 2] as Unit[]).map((u) => (
          <Spot
            key={u}
            {...spot(`cooling-${u}`)}
            label={N.coolingShort(u)}
            status={unitOn(u) ? ST.running : ST.stopped}
            x={470}
            y={u === 1 ? 66 : 210}
            w={74}
            h={40}
            stroke={!unitOn(u) ? palette.danger : undefined}
          />
        ))}
        <Spot
          {...spot(`cooling-${SPARE}`)}
          label={N.spareShort}
          status={spareOn ? ST.running : ST.standby}
          x={470}
          y={130}
          w={74}
          h={54}
          stroke={spareOn ? palette.ok : undefined}
        />

        {/* Fiber: providers into the meet-me room, then a trunk to the rows */}
        {[320, 355, 390].map((x) => (
          <path key={x} d={`M ${x} 0 V 8`} stroke={fiber} strokeWidth={2.5} pointerEvents="none" />
        ))}
        <path d={`M ${cellCenter} 46 V ${ROW_Y.b}`} stroke={fiber} strokeWidth={1.5} opacity={0.55} pointerEvents="none" />
        <Spot {...spot("mmr")} label={N.mmr} status={ST.internetIn} x={300} y={8} w={110} h={38} stroke={lit.mmr ? palette.signal : undefined} />

        <Spot {...spot("security")} label={N.security} x={158} y={290} w={130} h={40} />
        <Spot
          {...spot("backup")}
          label={N.backup}
          status={lit.backup ? ST.photoHere : ST.farAway}
          x={568}
          y={6}
          w={124}
          h={50}
          stroke={lit.backup ? palette.signal : undefined}
        />
        <Spot {...spot("phone")} label={N.phone} x={588} y={372} w={100} h={40} />

        {/* The photo's trip */}
        {(() => {
          const up = photoSeg("up");
          const store = photoSeg("store");
          const copy = photoSeg("copy");
          return (
            <g pointerEvents="none">
              {up && <path d="M 638 372 V 300 H 556 V 27 H 410" fill="none" {...up} />}
              {store && <path d={`M ${cellCenter} 46 V ${cellMid}`} fill="none" {...store} />}
              {copy && <path d={`M ${cellCenter + 4} ${cellMid} V 46 M 410 16 H 568`} fill="none" {...copy} />}
              {(photo === "copy" || photo === "done") && (
                <rect x={cellCenter - 6} y={cellMid - 5} width={12} height={10} rx={1.5} fill={brand.accent} stroke={palette.bg} />
              )}
              {photo === "done" && <rect x={674} y={12} width={12} height={10} rx={1.5} fill={brand.accent} stroke={palette.bg} />}
            </g>
          );
        })()}
      </svg>
      <p className="mx-auto mt-2 max-w-[640px] text-xs" style={{ color: palette.muted }}>
        {COPY.diagram.legend}{" "}
        {selected ? COPY.diagram.selected(parseRack(selected) ? COPY.rack.title : ELEMENTS[elementOf(selected)].name) : COPY.diagram.everyBox}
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
        />
      )}
    </div>
  );
}

/**
 * An opened rack, drawn as an elevation: switch at the top, four servers,
 * power strip down the side. A server with a failed drive shows its amber
 * light (green and blinking while the new drive rebuilds).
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
    <section className="mx-auto mt-3 max-w-[640px] rounded-xl border p-3" style={{ borderColor: palette.line, background: palette.panel }} aria-label={COPY.rack.title}>
      <style>{`@keyframes ffDcBlink{0%,60%{opacity:1}61%,100%{opacity:.25}}.ff-dc-blink{animation:ffDcBlink .9s steps(1) infinite}`}</style>
      <p className="text-sm font-semibold" style={{ color: palette.text }}>
        {COPY.diagram.rackHeading(which)}
      </p>
      <div className="mt-2 flex items-stretch gap-3">
        <div className="flex w-[170px] shrink-0 gap-1.5 rounded-md border p-1.5" style={{ borderColor: palette.line, background: "#111215" }} aria-hidden>
          <div className="flex flex-1 flex-col gap-1">
            {units.map((u, k) => (
              <div key={u.label} className="flex items-center gap-1 rounded-sm px-1.5" style={{ height: u.kind === "switch" ? 16 : 24, background: "#24262B", borderLeft: `3px solid ${brand.primary}` }}>
                {u.kind === "switch"
                  ? Array.from({ length: 10 }, (_, p) => (
                      <span key={p} className="h-1.5 w-1.5 rounded-[1px]" style={{ background: "#060607", boxShadow: p < 7 && !off ? `inset 0 -1px 0 ${palette.ok}` : undefined }} />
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
                            width: bad ? 7 : 4,
                            height: bad ? 7 : 4,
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
        <ul className="flex flex-col justify-between py-0.5 text-xs" style={{ color: palette.muted }}>
          {units.map((u) => (
            <li key={u.label} style={u.server === fault && fault !== null ? { color: rebuilding ? palette.ok : AMBER, fontWeight: 600 } : undefined}>
              {u.label}
            </li>
          ))}
          <li style={{ color: palette.text }}>{COPY.diagram.pdu}</li>
        </ul>
      </div>
    </section>
  );
}

/** Splits a label over two lines when it won't fit its box. */
function fitLines(label: string, fontSize: number, room: number): string[] {
  if (label.length * fontSize * 0.6 <= room || !label.includes(" ")) return [label];
  const mid = label.length / 2;
  let cut = -1;
  for (let i = 0; i < label.length; i++) {
    if (label[i] === " " && (cut < 0 || Math.abs(i - mid) < Math.abs(cut - mid))) cut = i;
  }
  return [label.slice(0, cut), label.slice(cut + 1)];
}

function Spot({
  id,
  sel,
  hint = false,
  onSelect,
  palette,
  accent,
  label,
  status,
  x,
  y,
  w,
  h,
  fill,
  stroke,
  small = false,
  vertical = false,
  labelY,
}: {
  id: string;
  sel: boolean;
  /** Glows: this is where the incident is. */
  hint?: boolean;
  onSelect: (id: string | null) => void;
  palette: DataCenterViewProps["palette"];
  accent: string;
  label: string;
  status?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fill?: string;
  stroke?: string;
  small?: boolean;
  vertical?: boolean;
  labelY?: number;
}) {
  const activate = () => onSelect(id);
  const size = small ? 9 : 10.5;
  const lines = vertical || small ? [label] : fitLines(label, size, w - 14);
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={status ? `${label}: ${status}` : label}
      aria-pressed={sel}
      className="cursor-pointer outline-none [&:focus-visible>rect]:stroke-[3] [&:hover>rect]:stroke-[2]"
      onClick={activate}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activate();
        }
      }}
    >
      {hint && <rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx={9} fill="none" stroke={palette.signal} strokeWidth={2} strokeDasharray="5 3" />}
      <rect x={x} y={y} width={w} height={h} rx={6} fill={fill ?? palette.raised} stroke={sel ? accent : stroke ?? palette.line} strokeWidth={sel ? 2.5 : 1.25} />
      {vertical ? (
        <text
          x={x + w / 2 + 3.5}
          y={y + h / 2}
          fontSize={9.5}
          fontWeight={700}
          textAnchor="middle"
          fill={palette.text}
          transform={`rotate(-90 ${x + w / 2 + 3.5} ${y + h / 2})`}
          style={FONT}
        >
          {label}
        </text>
      ) : (
        <>
          <text x={x + 7} y={labelY ?? (small ? y + h / 2 + 4 : y + 16)} fontSize={size} fontWeight={700} fill={small ? palette.muted : palette.text} style={FONT}>
            {lines.map((line, i) => (
              <tspan key={i} x={x + 7} dy={i === 0 ? 0 : 12}>
                {line}
              </tspan>
            ))}
          </text>
          {status && !small && (
            <text x={x + 7} y={y + 30 + (lines.length - 1) * 12} fontSize={9} fill={stroke && stroke !== palette.line ? stroke : palette.muted} style={FONT}>
              {status}
            </text>
          )}
        </>
      )}
    </g>
  );
}
