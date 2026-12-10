"use client";

// The device as a drawn side view: every layer is a row of shapes, each part
// sits roughly where it does inside (left to right as you face it), and every
// part is a button, so the whole scene works with a keyboard or a screen
// reader. Closed, the layers sit tight inside the case outline; pulled apart,
// they spread out along dashed assembly lines, the way an exploded diagram is
// drawn. The rebuild challenge uses the same drawing: empty slots are dashed
// buttons in place, and the loose parts wait on a bench above it.

import { Check } from "lucide-react";
import { loose, type DeviceSet, type Part } from "./model";
import type { ComputerViewProps } from "./index";
import { COPY } from "./copy";

/* ----------------------------------------------------------------------------
 * Layout: one row per layer, parts packed left to right by where they sit
 * ------------------------------------------------------------------------- */

/** Every row is at least a fingertip tall. */
const ROW = 56;
const GAP_CLOSED = 4;
const GAP_OPEN = 30;
/** Narrowest a part can be drawn, as a share of the device's width. */
const MIN_W = 0.2;
const PAD = 0.012;

interface Placed {
  part: Part;
  left: number;
  width: number;
}

function sideSpan(p: Part) {
  let x0 = Infinity;
  let x1 = -Infinity;
  for (const h of p.hits) {
    const cx = p.home[0] + (h.at?.[0] ?? 0);
    x0 = Math.min(x0, cx - h.size[0] / 2);
    x1 = Math.max(x1, cx + h.size[0] / 2);
  }
  return { x0, x1 };
}

/**
 * Parts in a layer overlap when seen from the front (they sit at different
 * depths), so keep their left-to-right order and true widths where there's
 * room, and nudge them apart where there isn't.
 */
function layout(set: DeviceSet): Placed[][] {
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of set.parts) {
    const s = sideSpan(p);
    lo = Math.min(lo, s.x0);
    hi = Math.max(hi, s.x1);
  }
  const span = Math.max(0.001, hi - lo);
  return set.layers.map((_, layer) => {
    const boxes = set.parts
      .filter((p) => p.layer === layer)
      .map((part) => {
        const s = sideSpan(part);
        return { part, left: (s.x0 - lo) / span, width: Math.max(MIN_W, (s.x1 - s.x0) / span) };
      })
      .sort((a, b) => a.left + a.width / 2 - (b.left + b.width / 2));
    const n = boxes.length;
    const need = boxes.reduce((sum, b) => sum + b.width, 0) + PAD * Math.max(0, n - 1);
    if (need > 1) {
      const k = (1 - PAD * Math.max(0, n - 1)) / boxes.reduce((sum, b) => sum + b.width, 0);
      boxes.forEach((b) => (b.width *= k));
    }
    // Push right past the one before, then pull back inside the right edge.
    boxes.forEach((b, i) => {
      const prev = boxes[i - 1];
      b.left = Math.max(0, prev ? Math.max(b.left, prev.left + prev.width + PAD) : b.left);
    });
    for (let i = n - 1; i >= 0; i--) {
      const limit = i === n - 1 ? 1 : boxes[i + 1].left - PAD;
      if (boxes[i].left + boxes[i].width > limit) boxes[i].left = Math.max(0, limit - boxes[i].width);
    }
    return boxes;
  });
}

/** Real material colors for each part, with ink that reads on them. */
const SWATCH: Record<string, { fill: string; ink: string }> = {
  "laptop:screen": { fill: "#15171C", ink: "#EDEFF2" },
  "laptop:keyboard": { fill: "#C6CACF", ink: "#1B1C1F" },
  "laptop:cooler": { fill: "#C7834A", ink: "#1B1C1F" },
  "laptop:fan": { fill: "#2A2C30", ink: "#EDEFF2" },
  "laptop:cpu": { fill: "#9AA0A8", ink: "#1B1C1F" },
  "laptop:ram": { fill: "#1F5A3E", ink: "#EDEFF2" },
  "laptop:ssd": { fill: "#1A1C22", ink: "#EDEFF2" },
  "laptop:wifi": { fill: "#2A2D33", ink: "#EDEFF2" },
  "laptop:board": { fill: "#1D4A3A", ink: "#EDEFF2" },
  "laptop:ports": { fill: "#3A3D42", ink: "#EDEFF2" },
  "laptop:battery": { fill: "#2B3440", ink: "#EDEFF2" },
  "laptop:bottom": { fill: "#A2A7AD", ink: "#1B1C1F" },
  "phone:screen": { fill: "#15171C", ink: "#EDEFF2" },
  "phone:soc": { fill: "#2E3138", ink: "#EDEFF2" },
  "phone:memory": { fill: "#1B1C20", ink: "#EDEFF2" },
  "phone:storage": { fill: "#1B1C20", ink: "#EDEFF2" },
  "phone:cameras": { fill: "#3A3D42", ink: "#EDEFF2" },
  "phone:board": { fill: "#16392D", ink: "#EDEFF2" },
  "phone:battery": { fill: "#2A2D33", ink: "#EDEFF2" },
  "phone:antennas": { fill: "#B08D57", ink: "#1B1C1F" },
  "phone:back": { fill: "#2A303A", ink: "#EDEFF2" },
  "desktop:intake": { fill: "#2A2C30", ink: "#EDEFF2" },
  "desktop:exhaust": { fill: "#2A2C30", ink: "#EDEFF2" },
  "desktop:cooler": { fill: "#3A3D44", ink: "#EDEFF2" },
  "desktop:gpu": { fill: "#25282D", ink: "#EDEFF2" },
  "desktop:ram": { fill: "#D9DCE1", ink: "#1B1C1F" },
  "desktop:ssd": { fill: "#1A1C22", ink: "#EDEFF2" },
  "desktop:cpu": { fill: "#B8BDC4", ink: "#1B1C1F" },
  "desktop:board": { fill: "#1B1E23", ink: "#EDEFF2" },
  "desktop:psu": { fill: "#16171A", ink: "#EDEFF2" },
  "desktop:case": { fill: "#202227", ink: "#EDEFF2" },
};

function swatchOf(set: DeviceSet, p: Part, palette: ComputerViewProps["palette"]) {
  return SWATCH[`${set.device}:${p.id}`] ?? { fill: palette.raised, ink: palette.text };
}

type Vars = React.CSSProperties & Record<`--${string}`, string>;

/* ----------------------------------------------------------------------------
 * The drawing
 * ------------------------------------------------------------------------- */

export function ComputerFlat(props: ComputerViewProps) {
  const { challenge } = props;
  // A round that ran out of time shows where it got to.
  if (challenge && (challenge.phase === "running" || challenge.phase === "failed")) return <RebuildFlat {...props} />;
  return <StackFlat {...props} />;
}

/** The rows, the case outline and the assembly lines, with whatever each part slot holds. */
function Drawing({
  set,
  open,
  palette,
  label,
  renderPart,
}: {
  set: DeviceSet;
  open: boolean;
  palette: ComputerViewProps["palette"];
  label: string;
  renderPart: (b: Placed, style: React.CSSProperties) => React.ReactNode;
}) {
  const rows = layout(set);
  const gap = open ? GAP_OPEN : GAP_CLOSED;
  const height = rows.length * ROW + (rows.length - 1) * gap;
  const top = (r: number) => r * (ROW + gap);
  const base = top(rows.length - 1);
  return (
    <div className="mx-auto flex max-w-[640px] gap-3">
      <div className="hidden w-20 shrink-0 flex-col sm:flex" style={{ gap }} aria-hidden>
        {set.layers.map((name) => (
          <span key={name} className="flex items-center text-[12px] leading-tight" style={{ height: ROW, color: palette.muted }}>
            {name}
          </span>
        ))}
      </div>
      <div role="group" aria-label={label} className="relative min-w-0 flex-1" style={{ height }}>
        {/* Case outline when closed; assembly lines down to the base when apart */}
        <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden>
          {!open && (
            <rect x={-1.2} y={-5} width={102.4} height={height + 10} rx={1.5} fill="none" stroke={palette.line} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
          )}
          {open &&
            rows.slice(0, -1).flatMap((row, r) =>
              row.map((b) => {
                const x = (b.left + b.width / 2) * 100;
                return (
                  <line
                    key={b.part.id}
                    x1={x}
                    x2={x}
                    y1={top(r) + ROW}
                    y2={base}
                    stroke={palette.line}
                    strokeWidth={1}
                    strokeDasharray="3 4"
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })
            )}
        </svg>
        {rows.map((row, r) => (
          <div key={set.layers[r]} role="group" aria-label={set.layers[r]}>
            {row.map((b) =>
              renderPart(b, {
                position: "absolute",
                left: `${b.left * 100}%`,
                width: `${b.width * 100}%`,
                top: top(r),
                height: ROW,
              })
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function StackFlat({ set, exploded, selected, highlight, named, challenge, palette, brand, reducedMotion, onPart }: ComputerViewProps) {
  // In the challenge, before the clock and after a win, the device is on show only.
  const interactive = !challenge;
  const open = exploded && interactive;
  const ease = reducedMotion ? undefined : "top 350ms cubic-bezier(0.65, 0, 0.35, 1), height 350ms";
  const desktop = set.device === "desktop";
  const caption = challenge
    ? challenge.phase === "won"
      ? COPY.diagram.won(set.noun)
      : COPY.diagram.ready(set.noun)
    : open
      ? desktop
        ? COPY.desktop.diagram.open
        : COPY.diagram.open(set.noun)
      : desktop
        ? COPY.desktop.diagram.closed
        : COPY.diagram.closed(set.noun);
  return (
    <div className="p-4" style={{ background: palette.bg }}>
      <p className="mx-auto mb-4 max-w-[640px] text-sm" style={{ color: palette.muted }}>
        {caption}
      </p>
      <Drawing
        set={set}
        open={open}
        palette={palette}
        label={COPY.diagram.group(set.noun)}
        renderPart={(b, style) => {
          const p = b.part;
          const sw = swatchOf(set, p, palette);
          const on = selected === p.id;
          const lit = highlight === p.id;
          const edge = on ? brand.primary : lit ? palette.signal : palette.line;
          // While the finds are open, a part has no name on screen until it's been tapped.
          const known = !named || named.includes(p.id);
          const n = set.parts.indexOf(p) + 1;
          const vars: Vars = {
            ...style,
            transition: ease,
            background: sw.fill,
            color: sw.ink,
            // The hint's glow also gets a dashed ring, so it doesn't rely on color alone.
            outline: lit && !on ? `2px dashed ${palette.signal}` : undefined,
            outlineOffset: lit && !on ? 3 : undefined,
            "--edge": edge,
            "--ring": palette.signal,
            borderWidth: on || lit ? 2 : 1,
            boxShadow: on || lit ? `0 0 0 3px ${edge}40, inset 0 1px 0 rgba(255,255,255,0.12)` : "inset 0 1px 0 rgba(255,255,255,0.12)",
          };
          const name = known ? (
            <span className="line-clamp-3 px-1.5 text-center text-[12px] font-semibold leading-tight sm:text-[13px]">{p.name}</span>
          ) : (
            <span className="px-1.5 text-center text-[13px] font-semibold leading-tight opacity-80" aria-hidden>
              {COPY.unknownShort(n)} ?
            </span>
          );
          if (!interactive) {
            return (
              <div key={p.id} className="flex items-center justify-center rounded-md border border-[color:var(--edge)]" style={vars}>
                {name}
              </div>
            );
          }
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onPart(p.id)}
              aria-pressed={on}
              aria-label={known ? p.name : COPY.unknown(n)}
              // A slim part still gets a fingertip-wide tap area.
              className="relative flex items-center justify-center rounded-md border border-[color:var(--edge)] before:absolute before:inset-y-0 before:-inset-x-1 before:content-[''] hover:border-[color:var(--ring)] hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ring)]"
              style={vars}
            >
              {name}
            </button>
          );
        }}
      />
    </div>
  );
}

function RebuildFlat({ set, challenge, palette, brand, onPart, onSlot }: ComputerViewProps) {
  const placed = challenge?.placed ?? [];
  const pending = challenge?.pending ?? null;
  const flash = challenge?.flash ?? null;
  const live = challenge?.phase === "running";
  // After a hint: the held part's outline, or a part on the bench that can go in now.
  const hintSlot = live && pending ? (challenge?.hint ?? null) : null;
  const hintPart = live && !pending ? (challenge?.hint ?? null) : null;
  const order = challenge?.bench.length ? challenge.bench : loose(set).map((p) => p.id);
  const bench = order
    .map((id) => set.parts.find((p) => p.id === id))
    .filter((p): p is Part => !!p && !placed.includes(p.id));
  const holding = pending ? set.parts.find((p) => p.id === pending) : null;
  return (
    // Room at the top for the challenge clock, which sits in the stage's top-right corner.
    <div className="grid gap-5 p-4 pt-24" style={{ background: palette.bg }}>
      <div className="mx-auto w-full max-w-[640px]">
        <p className="mb-2 text-sm font-semibold" style={{ color: palette.text }}>
          {COPY.diagram.bench}
          {holding && (
            <span className="ml-2 font-normal" style={{ color: palette.signal }}>
              {COPY.diagram.holding(holding.name)}
            </span>
          )}
        </p>
        {bench.length === 0 ? (
          <p className="text-sm" style={{ color: palette.muted }}>
            {COPY.diagram.benchEmpty}
          </p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {bench.map((p) => {
              const on = pending === p.id || hintPart === p.id;
              const sw = swatchOf(set, p, palette);
              const vars: Vars = {
                background: sw.fill,
                color: sw.ink,
                "--edge": on ? palette.signal : palette.line,
                "--ring": palette.signal,
                boxShadow: on ? `0 0 0 3px ${palette.signal}55` : undefined,
              };
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    aria-pressed={pending === p.id}
                    disabled={!live}
                    onClick={() => onPart(p.id)}
                    className="min-h-11 rounded-lg border-2 border-[color:var(--edge)] px-3 py-1.5 text-sm font-semibold hover:border-[color:var(--ring)] hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ring)]"
                    style={vars}
                  >
                    {p.name}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div>
        <p className="mx-auto mb-3 max-w-[640px] text-sm" style={{ color: palette.muted }}>
          {set.device === "desktop" ? COPY.desktop.diagram.rebuild : COPY.diagram.rebuild(set.noun)}
        </p>
        <Drawing
          set={set}
          open
          palette={palette}
          label={COPY.diagram.group(set.noun)}
          renderPart={(b, style) => {
            const p = b.part;
            const isIn = placed.includes(p.id) || !!p.base;
            if (isIn) {
              const sw = swatchOf(set, p, palette);
              return (
                <div
                  key={p.id}
                  role="img"
                  aria-label={COPY.diagram.placedPart(p.name)}
                  className="flex items-center justify-center gap-1 rounded-md border"
                  style={{ ...style, background: sw.fill, color: sw.ink, borderColor: p.base ? palette.line : brand.primary }}
                >
                  {!p.base && <Check className="h-3.5 w-3.5 shrink-0" style={{ color: palette.ok }} aria-hidden />}
                  <span className="line-clamp-3 text-center text-[12px] font-semibold leading-tight sm:text-[13px]">{p.name}</span>
                </div>
              );
            }
            const bad = flash === p.id;
            const hinted = hintSlot === p.id;
            const vars: Vars = {
              ...style,
              "--edge": bad ? palette.danger : hinted ? palette.ok : pending ? palette.signal : palette.line,
              "--ring": palette.signal,
              color: bad ? palette.danger : pending ? palette.text : palette.muted,
              background: hinted ? `${palette.ok}30` : pending ? `${palette.signal}14` : "transparent",
            };
            return (
              <button
                key={p.id}
                type="button"
                disabled={!live}
                onClick={() => onSlot(p.id)}
                aria-label={COPY.diagram.emptySlot(p.clue)}
                className="flex items-center justify-center rounded-md border-2 border-dashed border-[color:var(--edge)] px-1.5 text-center text-[12px] leading-tight hover:border-[color:var(--ring)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ring)] sm:text-[13px]"
                style={vars}
              >
                <span className="line-clamp-3">{p.clue}</span>
              </button>
            );
          }}
        />
      </div>
    </div>
  );
}
