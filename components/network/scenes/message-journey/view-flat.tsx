"use client";

// Where a request goes, as a flat diagram for keyboards, screen readers and
// devices without 3D. The lines and the moving packets are a drawing; every
// stop is a real button laid over it, so labels wrap instead of being cut
// off, focus is always visible, and each one opens the same "What this stop
// knows" card as a tap does in 3D.

import { useEffect, useState } from "react";
import type { JourneyViewProps, Run } from "./index";
import { journeyCopy as copy, stopName } from "./copy";
import { StopCard } from "./stop-card";
import {
  DOCK_SLOT,
  FLAT_SIZE,
  LINKS,
  SITE,
  along,
  lookupPath,
  nodesFor,
  packetPaths,
  packetPointsFlat,
  packetProgress,
  type JourneyNodeId,
} from "./model";

/** The order the packets arrive in, read from their places in the row: "1, 3, 2". */
const ARRIVAL = DOCK_SLOT.map((slot, i) => ({ slot, n: i + 1 }))
  .sort((a, b) => a.slot - b.slot)
  .map((p) => p.n)
  .join(", ");

/** The order Tab moves through the stops: the way a request travels. */
const TAB_ORDER: JourneyNodeId[] = ["phone", "wifi", "spy", "isp", "dns", "r1", "r2", "vpn", "site"];

/** How wide each stop's button is, as a percentage of the diagram. */
const WIDTH: Record<JourneyNodeId, number> = {
  phone: 36,
  wifi: 36,
  spy: 44,
  isp: 36,
  dns: 30,
  r1: 30,
  r2: 30,
  vpn: 30,
  site: 38,
};

const poly = (points: number[][]) => points.map((p) => p.join(",")).join(" ");

/**
 * How far the current run has played, 0 to 1, ticking every frame while it
 * plays. Only this small drawing re-renders; the lab itself doesn't.
 */
function useRunProgress(run: Run | null): number {
  const [state, setState] = useState<{ run: Run | null; t: number }>({ run: null, t: 0 });
  useEffect(() => {
    if (!run) return;
    let id = 0;
    const tick = () => {
      const t = Math.min(1, Math.max(0, (performance.now() - run.start) / run.duration));
      setState({ run, t });
      if (t < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [run]);
  return run && state.run === run ? state.t : 0;
}

export function JourneyFlat({ place, tunnel, phase, run, selected, hovered, pointAt, palette, brand, onSelect, onHover }: JourneyViewProps) {
  const t = useRunProgress(run);
  const nodes = nodesFor(place, tunnel);
  const at = new Map(nodes.map((n) => [n.id, n]));
  const ordered = TAB_ORDER.flatMap((id) => {
    const n = at.get(id);
    return n ? [n] : [];
  });
  const pts = (path: JourneyNodeId[]) => path.map((id) => at.get(id)!.flat as number[]);
  const roads = packetPaths(tunnel).map((path, i) => packetPointsFlat(at, path, i));
  const sending = phase === "sending" || phase === "arrived";
  const tt = phase === "arrived" ? 1 : t;
  const { w: W, h: H } = FLAT_SIZE;

  return (
    // Room at the bottom for the stage's buttons and verdicts, which sit over it.
    <div className="p-3 pb-28 sm:p-4 sm:pb-28" style={{ background: palette.bg }}>
      <div
        role="group"
        aria-label={copy.diagram.label}
        className="relative mx-auto w-full max-w-[520px]"
        style={{ aspectRatio: `${W} / ${H}`, fontFamily: "var(--font-public-sans), system-ui, sans-serif" }}
      >
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden>
          {LINKS.filter(([a, b]) => at.has(a) && at.has(b)).map(([a, b]) => {
            const A = at.get(a)!.flat;
            const B = at.get(b)!.flat;
            const spy = a === "wifi" && b === "spy";
            return (
              <line
                key={`${a}-${b}`}
                x1={A[0]}
                y1={A[1]}
                x2={B[0]}
                y2={B[1]}
                stroke={spy ? palette.danger : palette.line}
                strokeWidth={1.5}
                strokeDasharray={spy ? "4 4" : undefined}
              />
            );
          })}
          {/* The tunnel: a wide soft band from the phone to the VPN server. */}
          {tunnel && (
            <polyline
              points={poly(pts(["phone", "wifi", "isp", "r1", "vpn"]))}
              fill="none"
              stroke={palette.signal}
              strokeOpacity={0.22}
              strokeWidth={18}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {phase === "lookup" &&
            (() => {
              const [x, y] = along(pts(lookupPath(tunnel)), t);
              return <circle cx={x} cy={y} r={7} fill={palette.signal} />;
            })()}

          {/* Packets pass behind the stops they go through, and line up beside the site in the order they arrive. */}
          {sending &&
            roads.map((road, i) => {
              const u = packetProgress(tt, i);
              if (u <= 0) return null;
              const [x, y] = along(road, u);
              return (
                <g key={i}>
                  {u < 1 &&
                    [0.025, 0.045].map((back, k) => {
                      const [tx, ty] = along(road, Math.max(0, u - back));
                      return <circle key={k} cx={tx} cy={ty} r={4 - k * 1.5} fill={palette.signal} fillOpacity={0.45 - k * 0.2} />;
                    })}
                  <rect
                    x={x - 13}
                    y={y - 11}
                    width={26}
                    height={22}
                    rx={4}
                    fill={tunnel ? palette.panel : brand.accent}
                    stroke={tunnel ? palette.signal : palette.bg}
                    strokeWidth={tunnel ? 2 : 1}
                  />
                  <text x={x} y={y + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill={tunnel ? palette.signal : palette.bg}>
                    {i + 1}
                  </text>
                </g>
              );
            })}
        </svg>

        {ordered.map((n) => {
          const spy = n.id === "spy";
          const open = selected === n.id;
          const pointed = pointAt === n.id && !open;
          const lit = open || hovered === n.id || pointed;
          const edge = spy ? palette.danger : lit ? palette.signal : n.id === "site" || n.id === "dns" ? brand.primary : palette.line;
          return (
            <button
              key={n.id}
              type="button"
              aria-pressed={open}
              onClick={() => onSelect(n.id)}
              onPointerEnter={() => onHover(n.id)}
              onPointerLeave={() => onHover(null)}
              onFocus={() => onHover(n.id)}
              onBlur={() => onHover(null)}
              className="absolute flex min-h-[44px] flex-col items-center justify-center rounded-lg px-1.5 py-1 text-center focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                left: `${(n.flat[0] / W) * 100}%`,
                top: `${(n.flat[1] / H) * 100}%`,
                width: `${WIDTH[n.id]}%`,
                transform: "translate(-50%, -50%)",
                background: open ? palette.panel : palette.raised,
                border: `${lit ? 2 : 1}px ${pointed ? "dashed" : "solid"} ${edge}`,
                outlineColor: palette.text,
                color: palette.text,
              }}
            >
              <span className="block text-[13px] font-semibold leading-tight [overflow-wrap:anywhere]">{stopName(n.id, place, SITE)}</span>
              {n.tag && (
                <span className="mt-0.5 block text-xs leading-tight">
                  <span className="block" style={{ color: palette.muted }}>
                    {copy.tags[n.tag.kind]}
                  </span>
                  <span className="block tabular-nums" style={{ color: palette.signal }}>
                    {n.tag.value}
                  </span>
                </span>
              )}
              {spy && (
                <span className="mt-0.5 block text-xs leading-snug" style={{ color: palette.muted }}>
                  {tunnel ? copy.diagram.watcher.on : copy.diagram.watcher.off(SITE)}
                </span>
              )}
              {pointed && (
                <span className="mt-0.5 block text-xs font-semibold" style={{ color: palette.signal }}>
                  {copy.labels.tapToSee}
                </span>
              )}
              <span className="sr-only"> {copy.diagram.show}</span>
            </button>
          );
        })}
      </div>

      {/* On small screens the side panel is below the diagram, so the open card also rides along the bottom of the screen. */}
      {phase === "arrived" && (
        <p className="sr-only" aria-live="polite">
          {copy.diagram.arrived(ARRIVAL)}
        </p>
      )}
      {selected && (
        <div aria-hidden className="sticky bottom-24 z-10 mx-auto mt-2 max-w-[520px] cursor-pointer lg:hidden" onClick={() => onSelect(null)}>
          <StopCard id={selected} place={place} tunnel={tunnel} palette={palette} compact />
        </div>
      )}

      <p className="mx-auto mt-2 max-w-[520px] text-center text-[13px]" style={{ color: palette.muted }}>
        {copy.diagram.caption}
      </p>
    </div>
  );
}
