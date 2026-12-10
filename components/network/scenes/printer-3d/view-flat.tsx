"use client";

// The printer as flat drawings: a side view of the layers stacking up (drawn
// inside the printer itself while it prints) and a top view of one layer's
// path. Same data and actions as the 3D view, and fully usable with a
// keyboard: the layer slider, and the four printer parts as buttons.

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { COPY } from "./copy";
import { SAG_MM, archUnderside, pathProgress, type Band, type Box, type PartId, type Pt, type Seg } from "./model";
import type { PrinterViewProps } from "./index";
import { bandColor, type PrinterLook } from "./look";

/** Brass, the one real-world color the diagram keeps: nozzles are brass. */
const BRASS = "#C9A246";

const segPath = (segs: Seg[]) => segs.map(([a, b, c, d]) => `M${a.toFixed(2)} ${(-b).toFixed(2)}L${c.toFixed(2)} ${(-d).toFixed(2)}`).join("");
const loopPath = (loops: Pt[][]) =>
  loops.map((l) => `M${l.map(([x, y]) => `${x.toFixed(2)} ${(-y).toFixed(2)}`).join("L")}Z`).join("");

/**
 * A font size, in viewBox units, that still comes out at 12px or more when the
 * drawing is shown on a 375px-wide phone (about 340px of drawing, and never
 * taller than its max height).
 */
function minFont(want: number, width: number, height: number, maxHeight: number): number {
  const pxPerUnit = Math.min(340 / width, maxHeight / height);
  return Math.max(want, 12 / pxPerUnit);
}

/** One layer seen from above: outline walls, infill lines and support columns. */
export function TopView({
  object,
  stage,
  bands,
  path,
  pathFrac,
  status,
  palette,
  brand,
  compact = false,
}: PrinterViewProps & { compact?: boolean }) {
  const { w, d } = object.size;
  const pad = 3;
  const printing = stage === "printer";
  const showPath = stage !== "model" && !(printing && status === "idle");
  const { done, at } = pathProgress(path, printing ? pathFrac : 1);
  const limit = printing ? done : path.order.length;
  const wallCount = path.walls.reduce((n, l) => n + l.length, 0);
  const infillCount = path.infill.length;
  const walls = path.order.slice(0, Math.min(limit, wallCount));
  const infill = path.order.slice(wallCount, Math.min(limit, wallCount + infillCount));
  const support = path.order.slice(wallCount + infillCount, limit);
  const lineScale = compact ? 1.2 : 1;
  const each = Math.min(0.5, 3 / Math.max(1, bands.length));
  return (
    <svg
      viewBox={`${-w / 2 - pad} ${-d / 2 - pad} ${w + pad * 2} ${d + pad * 2}`}
      className="block h-auto w-full"
      style={{ maxHeight: compact ? 130 : 280 }}
      role="img"
      aria-label={
        showPath
          ? COPY.view.aria.topLayer(path.walls.length, path.infill.length, path.support.length)
          : COPY.view.aria.topModel(object.short)
      }
    >
      <rect x={-w / 2 - pad} y={-d / 2 - pad} width={w + pad * 2} height={d + pad * 2} rx={1.5} fill={palette.panel} />
      {showPath ? (
        // The shape of this layer, faintly
        <path d={loopPath(path.walls)} fill={brand.primary} fillOpacity={0.14} fillRule="evenodd" />
      ) : (
        // The whole part from above: every slice stacked, brighter where it's taller
        bands.map((b) => (
          <g key={b.index}>
            {b.shapes.map((s, k) => (
              <path key={`s${k}`} d={loopPath([s.outer, ...s.holes])} fill={brand.primary} fillOpacity={each} fillRule="evenodd" />
            ))}
            {b.boxes.map((x, k) => (
              <rect key={k} x={x.x0} y={-x.y1} width={x.x1 - x.x0} height={x.y1 - x.y0} fill={brand.primary} fillOpacity={each} />
            ))}
          </g>
        ))
      )}
      {showPath && (
        <>
          <path d={segPath(infill)} stroke={palette.signal} strokeWidth={0.4 * lineScale} strokeLinecap="round" fill="none" />
          <path d={segPath(support)} stroke={palette.muted} strokeWidth={0.4 * lineScale} fill="none" />
          <path d={segPath(walls)} stroke={palette.text} strokeWidth={0.8 * lineScale} strokeLinejoin="round" strokeLinecap="round" fill="none" />
          {printing && status === "running" && <circle cx={at[0]} cy={-at[1]} r={1.2} fill={palette.danger} stroke={palette.text} strokeWidth={0.3} />}
        </>
      )}
    </svg>
  );
}

type Span = Pick<Box, "x0" | "x1" | "drop" | "risk"> & { z0: number; z1: number };

/** A slice seen from the side: one flat bar per solid piece. */
function spansOf(b: Band, drooped: boolean): Span[] {
  const out: Span[] = [];
  for (const s of b.shapes) {
    const xs = s.outer.map((p) => p[0]);
    out.push({ x0: Math.min(...xs), x1: Math.max(...xs), drop: 0, risk: false, z0: s.z0, z1: s.z1 });
  }
  for (const x of b.boxes) out.push({ x0: x.x0, x1: x.x1, drop: drooped ? x.drop : 0, risk: x.risk, z0: x.z0, z1: x.z1 });
  return out;
}

/** The part from the side, whole or pulled apart into slices. */
export function SideView({ object, stage, bands, selBand, palette, brand }: PrinterViewProps) {
  const { w, h } = object.size;
  const exploded = stage === "sliced";
  const t = bands[0] ? bands[0].z1 - bands[0].z0 : 1;
  const gap = exploded ? Math.max(0.12, Math.min(0.8, t * 0.35)) : 0;
  const top = h + bands.length * gap + 6;
  const padX = 6;
  const yOf = (z: number) => top - z;
  const lift = (i: number) => i * gap;
  return (
    <svg
      viewBox={`${-w / 2 - padX} 0 ${w + padX * 2} ${top + 3}`}
      className="block h-auto w-full"
      style={{ maxHeight: 280 }}
      role="img"
      aria-label={COPY.view.aria.sideSlices(object.short, bands.length, exploded)}
    >
      {/* The bed */}
      <rect x={-w / 2 - padX} y={yOf(0)} width={w + padX * 2} height={3} fill={palette.raised} />
      {bands.map((b, i) => {
        const ghost = exploded && i > selBand;
        const sel = exploded && i === selBand;
        const shade = i % 2 ? 0.82 : 1;
        return (
          <g key={i} opacity={ghost ? 0.22 : 1}>
            {b.supports.map((s, k) => (
              <rect key={`s${k}`} x={s.x0} y={yOf(s.z1 + lift(i))} width={s.x1 - s.x0} height={s.z1 - s.z0} fill={palette.muted} opacity={0.7} />
            ))}
            {spansOf(b, false).map((r, k) => (
              <rect
                key={k}
                x={r.x0}
                y={yOf(r.z1 + lift(i))}
                width={r.x1 - r.x0}
                height={r.z1 - r.z0}
                fill={r.risk ? palette.danger : sel ? palette.signal : brand.primary}
                fillOpacity={r.risk ? 0.9 : sel ? 1 : shade}
              />
            ))}
          </g>
        );
      })}
    </svg>
  );
}

/**
 * The printer from the front while it prints: frame, bed, gantry, print head
 * and spool, with the part building up on the bed. The nozzle, bed, spool and
 * control screen are buttons that open the same cards as tapping them in 3D.
 * Units are millimeters, at the part's own scale.
 */
export function PrinterFront({
  object,
  bands,
  progress,
  status,
  failAt,
  path,
  pathFrac,
  palette,
  brand,
  part,
  hoverPart,
  onPart,
  onHoverPart,
}: PrinterViewProps) {
  const { w, h } = object.size;
  const running = status === "running";
  const shown = status === "done" ? bands.length : running ? Math.floor(progress) : 0;
  const cur = Math.max(0, Math.min(bands.length - 1, Math.floor(progress)));

  // The frame is drawn around the part, so a small part still gets a whole printer.
  const bedHalf = Math.max(w / 2 + 14, 42);
  const frameX = bedHalf + 9;
  const topZ = Math.max(h + 54, 86);
  const padTop = 16;
  const yOf = (z: number) => padTop + topZ - z;
  const bedY = yOf(0);
  const left = -(frameX + 12);
  const width = frameX * 2 + 48;
  const height = bedY + 22;

  // Where the nozzle is: tracing the layer, parked at the side, or lifted clear at the end.
  const at = running ? pathProgress(path, pathFrac).at : null;
  const nx = at ? at[0] : status === "done" ? 0 : -(bedHalf - 8);
  const nz = running && bands[cur] ? bands[cur].z1 : status === "done" ? h + 16 : 12;
  const ny = yOf(nz);

  const spool = { x: frameX + 18, y: padTop + 12, r: 13 };
  const box = { x: frameX + 7, y: bedY - 6, w: 26, h: 22 };
  const frac = bands.length ? (status === "done" ? 1 : running ? progress / bands.length : 0) : 0;

  /** Everything a part needs to behave as a button, by mouse, touch or keyboard. */
  const button = (id: PartId) => ({
    role: "button" as const,
    tabIndex: 0,
    "aria-label": COPY.parts.open(COPY.parts[id].name),
    "aria-pressed": part === id,
    onClick: () => onPart(id),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onPart(id);
      }
    },
    onFocus: () => onHoverPart(id, true),
    onBlur: () => onHoverPart(id, false),
    onMouseEnter: () => onHoverPart(id, true),
    onMouseLeave: () => onHoverPart(id, false),
    style: { cursor: "pointer", outline: "none" } as React.CSSProperties,
  });
  /** The highlight around a part that's open, hovered or focused. */
  const ringProps = (id: PartId) => {
    const open = part === id;
    const on = open || hoverPart === id;
    return {
      fill: on ? palette.signal : "transparent",
      fillOpacity: on ? 0.08 : 0,
      stroke: on ? palette.signal : "none",
      strokeWidth: open ? 1.2 : 0.8,
      strokeDasharray: open ? undefined : "2.4 1.4",
    };
  };

  return (
    <svg
      viewBox={`${left} 0 ${width} ${height}`}
      className="block h-auto w-full"
      style={{ maxHeight: 380 }}
      role="group"
      aria-label={COPY.view.aria.printer(shown, bands.length)}
    >
      {/* Floor, feet and base */}
      <line x1={left} y1={bedY + 18.6} x2={left + width} y2={bedY + 18.6} stroke={palette.line} strokeWidth={0.5} />
      {[-(frameX - 3), frameX - 3].map((x) => (
        <rect key={x} x={x - 4.5} y={bedY + 16} width={9} height={2.6} rx={1} fill={palette.raised} stroke={palette.line} strokeWidth={0.3} />
      ))}
      <rect x={-(frameX + 5)} y={bedY + 9} width={(frameX + 5) * 2} height={7} rx={1} fill={palette.body} />
      {/* Uprights and the top bar */}
      {[-frameX, frameX].map((x) => (
        <rect key={x} x={x - 3} y={padTop} width={6} height={bedY + 9 - padTop} fill={palette.body} />
      ))}
      <rect x={-(frameX + 3)} y={padTop} width={(frameX + 3) * 2} height={5} rx={0.6} fill={palette.body} />
      {/* A Z motor and lead screw on each side: they lift the gantry a layer at a time */}
      {[-(frameX - 6.5), frameX - 6.5].map((x) => (
        <g key={x}>
          <line x1={x} y1={padTop + 5} x2={x} y2={bedY + 5} stroke={palette.muted} strokeWidth={1.2} strokeDasharray="0.7 0.7" />
          <rect x={x - 3} y={bedY + 4.5} width={6} height={5.5} rx={0.6} fill={palette.raised} stroke={palette.line} strokeWidth={0.3} />
        </g>
      ))}

      {/* Spool on its arm */}
      <line x1={frameX + 3} y1={spool.y} x2={spool.x} y2={spool.y} stroke={palette.muted} strokeWidth={1.4} />
      <g {...button("spool")}>
        <circle cx={spool.x} cy={spool.y} r={spool.r} fill={palette.raised} stroke={palette.line} strokeWidth={0.6} />
        <circle cx={spool.x} cy={spool.y} r={spool.r - 2} fill={brand.primary} />
        <circle cx={spool.x} cy={spool.y} r={spool.r - 4.2} fill="none" stroke={palette.bg} strokeWidth={0.3} opacity={0.5} />
        <circle cx={spool.x} cy={spool.y} r={spool.r - 6.4} fill="none" stroke={palette.bg} strokeWidth={0.3} opacity={0.5} />
        <circle cx={spool.x} cy={spool.y} r={4} fill={palette.raised} stroke={palette.line} strokeWidth={0.5} />
        <circle cx={spool.x} cy={spool.y} r={1.1} fill={palette.muted} />
        <circle cx={spool.x} cy={spool.y} r={spool.r + 2} {...ringProps("spool")} />
      </g>

      {/* The bed: build sheet, plate, leveling knobs and the carriage it slides on */}
      <rect x={-6} y={bedY + 5.2} width={12} height={3.8} fill={palette.raised} stroke={palette.line} strokeWidth={0.3} />
      <g {...button("bed")}>
        <rect x={-bedHalf + 10} y={bedY + 3.6} width={bedHalf * 2 - 20} height={1.6} fill={palette.raised} />
        {[-(bedHalf - 7), bedHalf - 7].map((x) => (
          <rect key={x} x={x - 2.5} y={bedY + 3.8} width={5} height={2.2} rx={0.6} fill={brand.accent} />
        ))}
        <rect x={-bedHalf} y={bedY + 1.1} width={bedHalf * 2} height={2.5} fill={palette.muted} />
        <rect x={-bedHalf} y={bedY} width={bedHalf * 2} height={1.1} fill={palette.raised} stroke={palette.line} strokeWidth={0.25} />
        <rect x={-bedHalf - 2} y={bedY - 2} width={bedHalf * 2 + 4} height={9.5} rx={1.5} {...ringProps("bed")} />
      </g>

      {/* The part: what's printed, a faint outline of what's coming, and the layer going down now */}
      {bands.map((b, i) => {
        if (i >= shown) {
          return spansOf(b, false).map((r, k) => (
            <rect
              key={`${i}-${k}`}
              x={r.x0}
              y={yOf(r.z1)}
              width={r.x1 - r.x0}
              height={r.z1 - r.z0}
              fill="none"
              stroke={palette.line}
              strokeWidth={0.15}
              opacity={0.6}
            />
          ));
        }
        const shade = i % 2 ? 0.82 : 1;
        return (
          <g key={i}>
            {b.supports.map((s, k) => (
              <rect key={`s${k}`} x={s.x0} y={yOf(s.z1)} width={s.x1 - s.x0} height={s.z1 - s.z0} fill={palette.muted} opacity={0.7} />
            ))}
            {spansOf(b, true).map((r, k) => (
              <rect
                key={k}
                x={r.x0}
                y={yOf(r.z1 - r.drop)}
                width={r.x1 - r.x0}
                height={r.z1 - r.z0}
                fill={r.risk ? palette.danger : brand.primary}
                fillOpacity={r.risk ? 0.9 : shade}
              />
            ))}
          </g>
        );
      })}
      {running &&
        bands[cur] &&
        spansOf(bands[cur], true).map((r, k) => (
          <rect key={k} x={r.x0} y={yOf(r.z1)} width={(r.x1 - r.x0) * pathFrac} height={r.z1 - r.z0} fill={brand.primary} opacity={0.55} />
        ))}

      {/* Filament in its guide tube, from the spool to the print head */}
      <path
        d={`M${spool.x - 6} ${spool.y - 11.5}Q${(spool.x + nx) / 2} 0 ${nx} ${ny - 32}`}
        fill="none"
        stroke={palette.text}
        strokeOpacity={0.28}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
      <path
        d={`M${spool.x - 6} ${spool.y - 11.5}Q${(spool.x + nx) / 2} 0 ${nx} ${ny - 32}`}
        fill="none"
        stroke={brand.primary}
        strokeWidth={0.8}
      />

      {/* The gantry: beam, drive belt, X motor, and the nuts that ride the lead screws */}
      <rect x={-(frameX - 3)} y={ny - 28.5} width={(frameX - 3) * 2} height={5} fill={palette.body} stroke={palette.line} strokeWidth={0.3} />
      <line x1={-(frameX - 8)} y1={ny - 26} x2={frameX - 5} y2={ny - 26} stroke={palette.bg} strokeWidth={1.1} strokeDasharray="1 0.8" />
      <rect x={-(frameX - 2)} y={ny - 30.5} width={7} height={9} rx={0.8} fill={palette.raised} stroke={palette.line} strokeWidth={0.3} />
      {[-(frameX - 6.5), frameX - 6.5].map((x) => (
        <rect key={x} x={x - 2} y={ny - 23.5} width={4} height={2.6} rx={0.4} fill={BRASS} />
      ))}

      {/* The print head: extruder, heat sink, heater block, fan with its duct, and the brass nozzle */}
      <g {...button("nozzle")}>
        <rect x={nx - 7} y={ny - 32} width={14} height={12} rx={1} fill={palette.raised} stroke={palette.line} strokeWidth={0.4} />
        <rect x={nx + 2.6} y={ny - 30} width={2.2} height={7} rx={0.4} fill={brand.accent} />
        <rect x={nx - 3} y={ny - 20} width={6} height={9} fill={palette.body} />
        {[18.4, 16.6, 14.8, 13].map((dy) => (
          <line key={dy} x1={nx - 4.2} y1={ny - dy} x2={nx + 4.2} y2={ny - dy} stroke={palette.muted} strokeWidth={0.7} />
        ))}
        <rect x={nx + 4.8} y={ny - 20.5} width={5.4} height={9.5} rx={0.8} fill={palette.raised} stroke={palette.line} strokeWidth={0.3} />
        <circle cx={nx + 7.5} cy={ny - 15.8} r={1.9} fill="none" stroke={palette.muted} strokeWidth={0.5} />
        <path
          d={`M${nx + 4.8} ${ny - 11}L${nx + 10.2} ${ny - 11}L${nx + 4.8} ${ny - 2.2}L${nx + 2.9} ${ny - 3.4}Z`}
          fill={palette.raised}
          stroke={palette.line}
          strokeWidth={0.3}
        />
        <rect x={nx - 4.2} y={ny - 11} width={8.4} height={5.4} rx={0.4} fill={palette.muted} />
        {running && <circle cx={nx} cy={ny - 0.6} r={2.6} fill={palette.danger} opacity={0.35} />}
        <path
          d={`M${nx - 0.8} ${ny}L${nx + 0.8} ${ny}L${nx + 2.6} ${ny - 3}L${nx + 2.6} ${ny - 5.6}L${nx - 2.6} ${ny - 5.6}L${nx - 2.6} ${ny - 3}Z`}
          fill={BRASS}
        />
        <rect x={nx - 9.5} y={ny - 34} width={22} height={36.5} rx={2} {...ringProps("nozzle")} />
      </g>

      {/* Control box with its screen */}
      <g {...button("screen")}>
        <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={2} fill={palette.raised} stroke={palette.line} strokeWidth={0.5} />
        <rect x={box.x + 2.5} y={box.y + 3} width={16} height={14} rx={0.8} fill={palette.bg} stroke={palette.line} strokeWidth={0.3} />
        <text x={box.x + 10.5} y={box.y + 10.6} textAnchor="middle" fontSize={minFont(5, width, height, 380)} fontWeight={700} fill={palette.signal}>
          {COPY.units.percent(Math.round(frac * 100))}
        </text>
        <rect x={box.x + 4.5} y={box.y + 13} width={12} height={1.4} rx={0.7} fill={palette.line} />
        <rect x={box.x + 4.5} y={box.y + 13} width={12 * frac} height={1.4} rx={0.7} fill={brand.primary} />
        <circle cx={box.x + 22.2} cy={box.y + 10} r={2.3} fill={palette.muted} />
        <rect x={box.x - 1.5} y={box.y - 1.5} width={box.w + 3} height={box.h + 3} rx={3} {...ringProps("screen")} />
      </g>

      {/* Where the arch gave way: named inside the opening, clear of the plastic */}
      {failAt >= 0 && shown > failAt && (
        <g>
          <line
            x1={0}
            y1={yOf(archUnderside(0) - SAG_MM - 5)}
            x2={0}
            y2={yOf(archUnderside(0) - SAG_MM - 1.2)}
            stroke={palette.danger}
            strokeWidth={0.6}
          />
          <text
            x={0}
            y={yOf(archUnderside(0) - SAG_MM - 9.4)}
            textAnchor="middle"
            fontSize={minFont(4.4, width, height, 380)}
            fontWeight={700}
            fill={palette.danger}
            stroke={palette.bg}
            strokeWidth={1.1}
            paintOrder="stroke"
          >
            {COPY.view.sagging}
          </text>
        </g>
      )}
    </svg>
  );
}

/** What a tapped part of the printer does. Shown over the 3D view and under the diagram. */
export function PartCard({
  part,
  palette,
  look,
  overlay = false,
  collapsed = false,
  onClose,
}: {
  part: PartId;
  palette: PrinterViewProps["palette"];
  /** The enclosed printer words its bed and spool differently. */
  look?: PrinterLook;
  /** Over the 3D canvas: darker, and it has to ask for pointer events back. */
  overlay?: boolean;
  /** Start with only the name showing (on a phone, over the stage), with the words a tap away. */
  collapsed?: boolean;
  onClose: () => void;
}) {
  const copy = partCopy(part, look);
  const [open, setOpen] = useState(!collapsed);
  return (
    <div
      role="status"
      className={`rounded-xl border p-3 ${overlay ? "pointer-events-auto backdrop-blur-md" : ""}`}
      style={{ borderColor: palette.signal, background: overlay ? "rgba(0,0,0,0.72)" : palette.panel }}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold" style={{ color: palette.muted }}>
            {COPY.parts.heading}
          </p>
          <p className="text-base font-bold leading-snug" style={{ color: palette.text }}>
            {copy.name}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={COPY.parts.close}
          className="-mr-1 -mt-1 inline-flex items-center justify-center rounded p-1.5 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
          style={{ color: palette.muted }}
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
      {open && (
        <p className="mt-1 text-sm leading-snug" style={{ color: palette.text }}>
          {copy.text}
        </p>
      )}
      {collapsed && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="mt-1 inline-flex items-center text-sm font-semibold underline underline-offset-2 [@media(pointer:coarse)]:min-h-11"
          style={{ color: palette.signal }}
        >
          {open ? COPY.view.partLess : COPY.view.partMore}
        </button>
      )}
    </div>
  );
}

export function LayerSlider({ layers, layer, settings, palette, onLayer }: PrinterViewProps) {
  const z = ((layer + 1) * settings.layerHeight).toFixed(1);
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-semibold" style={{ color: palette.text }}>
          {COPY.view.layer(layer + 1, layers)}
        </span>
        <span style={{ color: palette.muted }}>{COPY.view.heightUp(z)}</span>
      </span>
      <input
        type="range"
        min={0}
        max={layers - 1}
        step={1}
        value={layer}
        onChange={(e) => onLayer(Number(e.target.value))}
        className="mt-1 block w-full [@media(pointer:coarse)]:h-11"
        style={{ accentColor: palette.signal }}
        aria-valuetext={COPY.view.sliderValue(layer + 1, layers, z)}
      />
    </label>
  );
}

export function PrintBar({ bands, layers, progress, status, speedUp, palette, brand, live }: PrinterViewProps) {
  const frac = bands.length ? progress / bands.length : 0;
  // The scene re-renders only as each band starts; in between, the bar fills from the live progress.
  const fill = useRef<HTMLSpanElement>(null);
  const count = bands.length;
  useEffect(() => {
    if (status !== "running" || !count) return;
    let raf = 0;
    const tick = () => {
      if (fill.current) fill.current.style.width = `${Math.min(100, (live.current / count) * 100)}%`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [status, count, live]);
  const layerNow = status === "done" ? layers : Math.min(layers, Math.floor(frac * layers) + (status === "running" ? 1 : 0));
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-semibold" style={{ color: palette.text }}>
          {status === "done" ? COPY.view.printFinished : status === "running" ? COPY.view.layer(layerNow, layers) : COPY.view.readyToPrint}
        </span>
        {status === "running" && (
          <span className="text-sm" style={{ color: palette.muted }}>
            {COPY.view.speedUp(Math.round(speedUp / 10) * 10 || Math.round(speedUp))}
          </span>
        )}
      </div>
      <div
        className="mt-1 h-2 overflow-hidden rounded-full"
        style={{ background: palette.raised }}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(frac * 100)}
        aria-label={COPY.view.progress}
      >
        <span ref={fill} className="block h-full rounded-full" style={{ width: `${frac * 100}%`, background: brand.primary }} />
      </div>
    </div>
  );
}

function Legend({ sag, supports, palette }: { sag: boolean; supports: boolean; palette: PrinterViewProps["palette"] }) {
  const items: [string, string, number][] = [
    [COPY.view.legend.walls, palette.text, 3],
    [COPY.view.legend.infill, palette.signal, 1.5],
    ...(supports ? ([[COPY.view.legend.supports, palette.muted, 1.5]] as [string, string, number][]) : []),
    ...(sag ? ([[COPY.view.legend.overhang, palette.danger, 6]] as [string, string, number][]) : []),
  ];
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" style={{ color: palette.muted }}>
      {items.map(([label, color, weight]) => (
        <li key={label} className="inline-flex items-center gap-1.5">
          <span className="inline-block w-4 rounded-full" style={{ height: weight, background: color }} aria-hidden />
          {label}
        </li>
      ))}
    </ul>
  );
}

export function PrinterFlat(props: PrinterViewProps) {
  const { stage, layer, bands, progress, status, object, settings, sag, palette, part, onPart } = props;
  const cur = Math.max(0, Math.min(bands.length - 1, Math.floor(progress)));
  const printing = stage === "printer";
  const topCaption =
    printing && status === "running"
      ? COPY.view.layerBeingDrawn(bands[cur].lastLayer + 1)
      : stage === "sliced"
        ? COPY.view.layerFromAbove(layer + 1)
        : COPY.view.fromAbove;
  return (
    <div className="grid gap-4 p-4 md:grid-cols-2" style={{ background: palette.bg }}>
      <figure className="min-w-0">
        <figcaption className="mb-1.5 text-sm font-semibold" style={{ color: palette.muted }}>
          {printing ? COPY.view.printerFront : stage === "sliced" ? COPY.view.fromSideSliced : COPY.view.fromSide}
        </figcaption>
        {printing ? props.look.style === "enclosed" ? <PrinterFrontEnclosed {...props} /> : <PrinterFront {...props} /> : <SideView {...props} />}
      </figure>
      <figure className="min-w-0">
        <figcaption className="mb-1.5 text-sm font-semibold" style={{ color: palette.muted }}>
          {topCaption}
        </figcaption>
        <TopView {...props} />
      </figure>
      <div className="space-y-3 md:col-span-2">
        {printing &&
          (part ? (
            <PartCard part={part} palette={palette} look={props.look} onClose={() => onPart(part)} />
          ) : (
            <p className="text-sm" style={{ color: palette.muted }}>
              {COPY.parts.hint}
            </p>
          ))}
        {stage === "sliced" && <LayerSlider {...props} />}
        {printing && <PrintBar {...props} />}
        {stage === "model" ? (
          <p className="text-sm" style={{ color: palette.muted }}>
            {COPY.view.modelNote(object.short)}
          </p>
        ) : (
          <Legend sag={sag} supports={settings.supports && object.supports.length > 0} palette={palette} />
        )}
      </div>
    </div>
  );
}

/** A part's name and words: the enclosed printer's bed and filament unit work differently. */
export function partCopy(part: PartId, look?: PrinterLook): { name: string; label: string; text: string } {
  if (look?.style === "enclosed") {
    if (part === "bed") return COPY.enclosed.bed;
    if (part === "spool" && look.unitLabel) return COPY.enclosed.spool(look.unitLabel);
  }
  return COPY.parts[part];
}

/**
 * The enclosed printer from the front: the cabinet, the head riding near the
 * top, and the bed that lowers a layer at a time. Same parts to tap as the
 * open printer's diagram.
 */
export function PrinterFrontEnclosed({
  object,
  bands,
  progress,
  status,
  failAt,
  path,
  pathFrac,
  palette,
  brand,
  part,
  hoverPart,
  onPart,
  onHoverPart,
  look,
}: PrinterViewProps) {
  const { w, h } = object.size;
  const running = status === "running";
  const shown = status === "done" ? bands.length : running ? Math.floor(progress) : 0;
  const cur = Math.max(0, Math.min(bands.length - 1, Math.floor(progress)));

  const bedHalf = Math.max(w / 2 + 14, 42);
  const halfW = bedHalf + 12;
  const unitH = 20;
  const top = 6 + unitH;
  const headY = top + 34;
  // The bed sits under the nozzle by the height printed so far: it lowers as the print grows.
  const nz = running && bands[cur] ? bands[cur].z1 : status === "done" ? h + 16 : 12;
  const bedY = headY + nz;
  const floor = headY + Math.max(h + 30, 60);
  const baseH = 16;
  const height = floor + baseH + 4;
  const yOf = (z: number) => bedY - z;

  const at = running ? pathProgress(path, pathFrac).at : null;
  const nx = at ? at[0] : status === "done" ? 0 : -(bedHalf - 10);
  const frac = bands.length ? (status === "done" ? 1 : running ? progress / bands.length : 0) : 0;
  const feeding = (() => {
    const c = running ? bandColor(look, cur, bands.length) : null;
    return Math.max(0, c ? look.colors.indexOf(c) : 0);
  })();

  const button = (id: PartId) => ({
    role: "button" as const,
    tabIndex: 0,
    "aria-label": COPY.parts.open(partCopy(id, look).name),
    "aria-pressed": part === id,
    onClick: () => onPart(id),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onPart(id);
      }
    },
    onFocus: () => onHoverPart(id, true),
    onBlur: () => onHoverPart(id, false),
    onMouseEnter: () => onHoverPart(id, true),
    onMouseLeave: () => onHoverPart(id, false),
    style: { cursor: "pointer", outline: "none" } as React.CSSProperties,
  });
  const ringProps = (id: PartId) => {
    const open = part === id;
    const on = open || hoverPart === id;
    return {
      fill: on ? palette.signal : "transparent",
      fillOpacity: on ? 0.08 : 0,
      stroke: on ? palette.signal : "none",
      strokeWidth: open ? 1.2 : 0.8,
      strokeDasharray: open ? undefined : "2.4 1.4",
    };
  };

  const slotW = 16;
  const unitW = look.slots * slotW + 10;
  const unitX = -unitW / 2;

  return (
    <svg
      viewBox={`${-halfW - 6} 0 ${halfW * 2 + 12} ${height}`}
      className="block h-auto w-full"
      style={{ maxHeight: 400 }}
      role="group"
      aria-label={COPY.view.aria.printer(shown, bands.length)}
    >
      {/* The multicolor unit on top, a spool behind each window */}
      <g {...button("spool")}>
        <rect x={unitX} y={6} width={unitW} height={unitH} rx={3} fill={palette.raised} stroke={palette.line} strokeWidth={0.5} />
        {look.colors.map((c, i) => (
          <g key={i}>
            <circle cx={unitX + 5 + slotW / 2 + i * slotW} cy={6 + unitH / 2} r={6} fill={c} stroke={i === feeding && running ? palette.signal : palette.line} strokeWidth={i === feeding && running ? 1 : 0.4} />
            <circle cx={unitX + 5 + slotW / 2 + i * slotW} cy={6 + unitH / 2} r={1.6} fill={palette.raised} />
          </g>
        ))}
        <rect x={unitX - 2} y={4} width={unitW + 4} height={unitH + 4} rx={4} {...ringProps("spool")} />
      </g>

      {/* The cabinet: walls, top and the glass door */}
      <rect x={-halfW} y={top} width={halfW * 2} height={floor - top} rx={2} fill={palette.bg} stroke={palette.body} strokeWidth={2.4} />
      <rect x={-halfW + 4} y={top + 4} width={halfW * 2 - 8} height={floor - top - 8} rx={1.5} fill={palette.signal} fillOpacity={0.03} stroke={palette.line} strokeWidth={0.4} />
      {/* The light strip under the top */}
      <line x1={-halfW + 10} y1={top + 3} x2={halfW - 10} y2={top + 3} stroke={palette.signal} strokeOpacity={0.6} strokeWidth={0.8} />

      {/* Filament: from the feeding spool, down through the top, into the head */}
      <path
        d={`M${unitX + 5 + slotW / 2 + feeding * slotW} ${6 + unitH}Q${nx} ${top + 4} ${nx} ${headY - 14}`}
        fill="none"
        stroke={look.colors[feeding] ?? brand.primary}
        strokeWidth={0.9}
      />

      {/* The beam the head rides on */}
      <rect x={-halfW + 6} y={headY - 22} width={halfW * 2 - 12} height={4} rx={0.6} fill={palette.body} stroke={palette.line} strokeWidth={0.3} />

      {/* The part on the bed */}
      {bands.map((b, i) => {
        if (i >= shown) return null;
        const color = bandColor(look, i, bands.length) ?? brand.primary;
        return (
          <g key={i}>
            {b.supports.map((sp, k) => (
              <rect key={`s${k}`} x={sp.x0} y={yOf(sp.z1)} width={sp.x1 - sp.x0} height={sp.z1 - sp.z0} fill={palette.muted} opacity={0.7} />
            ))}
            {spansOf(b, true).map((r, k) => (
              <rect key={k} x={r.x0} y={yOf(r.z1 - r.drop)} width={r.x1 - r.x0} height={r.z1 - r.z0} fill={r.risk ? palette.danger : color} fillOpacity={r.risk ? 0.9 : i % 2 ? 0.85 : 1} />
            ))}
          </g>
        );
      })}

      {/* The bed: build sheet and plate, lowered by the screws at the back */}
      {[-(bedHalf - 6), bedHalf - 6].map((x) => (
        <line key={x} x1={x} y1={top + 6} x2={x} y2={floor - 4} stroke={palette.muted} strokeWidth={1} strokeDasharray="0.7 0.7" />
      ))}
      <g {...button("bed")}>
        <rect x={-bedHalf} y={bedY} width={bedHalf * 2} height={1.2} fill={palette.raised} stroke={palette.line} strokeWidth={0.25} />
        <rect x={-bedHalf} y={bedY + 1.2} width={bedHalf * 2} height={2.6} fill={palette.muted} />
        <rect x={-bedHalf - 2} y={bedY - 2} width={bedHalf * 2 + 4} height={8} rx={1.5} {...ringProps("bed")} />
      </g>

      {/* The print head */}
      <g {...button("nozzle")}>
        <rect x={nx - 7} y={headY - 26} width={14} height={12} rx={1} fill={palette.raised} stroke={palette.line} strokeWidth={0.4} />
        <rect x={nx + 2.6} y={headY - 24} width={2.2} height={7} rx={0.4} fill={brand.accent} />
        <rect x={nx - 3} y={headY - 14} width={6} height={8} fill={palette.body} />
        <rect x={nx - 4.2} y={headY - 7} width={8.4} height={4} rx={0.4} fill={palette.muted} />
        {running && <circle cx={nx} cy={headY - 0.6} r={2.6} fill={palette.danger} opacity={0.35} />}
        <path d={`M${nx - 0.8} ${headY}L${nx + 0.8} ${headY}L${nx + 2.4} ${headY - 3}L${nx - 2.4} ${headY - 3}Z`} fill={BRASS} />
        <rect x={nx - 9.5} y={headY - 28} width={19} height={30.5} rx={2} {...ringProps("nozzle")} />
      </g>

      {/* Base: the name, and the screen */}
      <rect x={-halfW} y={floor} width={halfW * 2} height={baseH} rx={2} fill={palette.raised} stroke={palette.line} strokeWidth={0.5} />
      {look.wordmark && (
        <g>
          <rect x={-halfW + 6} y={floor + 5} width={2.2} height={6} fill={brand.primary} />
          <text x={-halfW + 11} y={floor + 10.2} fontSize={minFont(6, halfW * 2 + 12, height, 400)} fontWeight={700} fill={palette.text}>
            {look.wordmark}
          </text>
        </g>
      )}
      <g {...button("screen")}>
        <rect x={halfW - 30} y={floor + 3} width={24} height={10} rx={1} fill={palette.bg} stroke={palette.line} strokeWidth={0.3} />
        <text x={halfW - 18} y={floor + 9.6} textAnchor="middle" fontSize={minFont(5, halfW * 2 + 12, height, 400)} fontWeight={700} fill={palette.signal}>
          {COPY.units.percent(Math.round(frac * 100))}
        </text>
        <rect x={halfW - 32} y={floor + 1} width={28} height={14} rx={2} {...ringProps("screen")} />
      </g>

      {failAt >= 0 && shown > failAt && (
        <text
          x={0}
          y={yOf(archUnderside(0) - SAG_MM - 9.4)}
          textAnchor="middle"
          fontSize={minFont(4.4, halfW * 2 + 12, height, 400)}
          fontWeight={700}
          fill={palette.danger}
          stroke={palette.bg}
          strokeWidth={1.1}
          paintOrder="stroke"
        >
          {COPY.view.sagging}
        </text>
      )}
    </svg>
  );
}
