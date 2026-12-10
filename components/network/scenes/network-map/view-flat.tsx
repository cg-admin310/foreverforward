"use client";

// The network map as a flat diagram: same data, same actions, and fully
// usable with a keyboard or screen reader. Shown when 3D isn't available,
// when a member has asked for less motion, or whenever they pick it.
//
// Every cable and every box is a focusable button, always on screen: Tab
// reaches the cables first, then the boxes. Selecting a box traces its path
// from the internet.

import { useMemo, useState } from "react";
import type { SceneBrand, ScenePalette } from "../theme";
import { COPY } from "./copy";
import { nodeName, type MapGraph, type MapLink, type MapNode } from "./model";
import { LINE_H, TAP_W, flatLayout } from "./flat-layout";

export interface MapViewProps {
  graph: MapGraph;
  brand: SceneBrand;
  palette: ScenePalette;
  /** Everything that can really reach the internet right now. */
  online: Set<string>;
  /**
   * The links to draw as broken. In the challenge the real break is left out
   * until the member asks to be shown, so it looks like any other cable.
   */
  cut: Set<string>;
  selected: string | null;
  /** The path from the internet to the selected box, drawn in the signal color. */
  trace: { nodes: string[]; links: string[] } | null;
  hintNode: string | null;
  revealLink: string | null;
  /** The link the member just repaired in the challenge. */
  fixedLink: string | null;
  challengeReady: boolean;
  challenge: boolean;
  /** The challenge clock is on the stage (top-right), so the diagram leaves room for it. */
  clockShown?: boolean;
  reducedMotion: boolean;
  onSelect: (id: string | null) => void;
  onLink: (id: string) => void;
}

const FONT = "var(--font-public-sans), system-ui, sans-serif";

/** What the link's button says it does, and its state, for screen readers. */
function linkAria(l: MapLink, a: MapNode, b: MapNode, isCut: boolean, fixed: boolean, challenge: boolean) {
  const action = isCut
    ? challenge
      ? COPY.links.actionFix
      : COPY.links.actionReconnect
    : challenge
      ? COPY.links.actionCheck
      : COPY.links.actionCut;
  const kind = l.wireless ? COPY.links.wifi : l.fiber ? COPY.links.fiber : l.coax ? COPY.links.coax : "";
  const state = isCut ? ` (${challenge ? COPY.links.broken : COPY.links.cut})` : fixed ? ` (${COPY.links.fixed})` : "";
  return `${COPY.links.actionAria(action, nodeName(a), nodeName(b))}${kind}${state}`;
}

export function NetworkMapFlat({
  graph,
  brand,
  palette,
  online,
  cut,
  selected,
  trace,
  hintNode,
  revealLink,
  fixedLink,
  challengeReady,
  challenge,
  clockShown = false,
  onSelect,
  onLink,
}: MapViewProps) {
  // The box or cable under the pointer or keyboard focus: "n:id" or "l:id".
  const [hover, setHover] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const layout = useMemo(() => flatLayout(graph, COPY.graph.wiredZone, COPY.graph.wifiZone), [graph]);
  const { w: vw, h: vh, boxes, routes } = layout;

  // The traced path stops being lit at the first link drawn as cut.
  const traced = new Set<string>();
  if (trace) {
    for (const id of trace.links) {
      if (cut.has(id)) break;
      traced.add(id);
    }
  }
  const onPath = new Set(trace?.nodes ?? []);

  const geometry = graph.links
    .filter((l) => routes.has(l.id) && byId.has(l.from) && byId.has(l.to))
    .map((l) => ({ l, a: byId.get(l.from)!, b: byId.get(l.to)!, ...routes.get(l.id)! }));

  return (
    // Room at the bottom for the stage's buttons and verdicts, which sit over it.
    <div className={clockShown ? "p-3 pb-28 pt-24 sm:p-4 sm:pb-28 sm:pt-24" : "p-3 pb-28 sm:p-4 sm:pb-28"} style={{ background: palette.bg }}>
      {/* Keyboard help where there's a keyboard, touch help on a touch screen. */}
      <p className="mx-auto mb-2 max-w-[480px] text-[13px] leading-snug [@media(pointer:coarse)]:hidden" style={{ color: palette.muted }}>
        {challenge ? COPY.diagram.challengeHint : COPY.diagram.cablesHint}
      </p>
      <p className="mx-auto mb-2 hidden max-w-[480px] text-[13px] leading-snug [@media(pointer:coarse)]:block" style={{ color: palette.muted }}>
        {COPY.diagram.touchHint}
      </p>
      <svg
        viewBox={`0 0 ${vw} ${vh}`}
        className="mx-auto block h-auto w-full max-w-[480px]"
        role="group"
        aria-label={COPY.diagram.aria(graph.title)}
      >
        {/* Column headings at home: which devices are wired and which use Wi-Fi */}
        {layout.headings.map((hd) => (
          <text key={hd.text} x={hd.x} y={hd.y} fontSize={13} fontWeight={700} fill={palette.muted} style={{ fontFamily: FONT }} aria-hidden>
            {hd.text}
          </text>
        ))}
        {/* Cables, as drawn */}
        <g aria-hidden>
          {geometry.map(({ l, d }) => {
            const isCut = cut.has(l.id);
            // Links run away from the internet, so a cable looks live whenever
            // its upstream end is online and it isn't drawn as broken. That keeps
            // a hidden break looking like every healthy cable.
            const live = online.has(l.from) && !isCut;
            const reveal = revealLink === l.id;
            const fixed = fixedLink === l.id;
            const lit = traced.has(l.id);
            const stroke = isCut || reveal ? palette.danger : fixed ? palette.ok : lit ? palette.signal : live ? (l.wireless ? palette.signal : brand.primary) : palette.line;
            return (
              <path
                key={l.id}
                d={d}
                fill="none"
                stroke={stroke}
                strokeWidth={lit ? 4 : fixed || l.fiber ? 3 : 2}
                strokeDasharray={l.wireless || isCut ? "5 5" : undefined}
                strokeLinejoin="round"
                opacity={live || isCut || reveal || lit ? 1 : 0.6}
              />
            );
          })}
          {/* The cable under the pointer or focus, highlighted */}
          {geometry
            .filter(({ l }) => hover === `l:${l.id}` || focus === `l:${l.id}`)
            .map(({ l, tap }) => (
              <path key={l.id} d={tap} fill="none" stroke={palette.text} strokeWidth={7} opacity={0.35} strokeLinecap="round" strokeLinejoin="round" />
            ))}
          {/* A cut or broken cable is marked with a cross, not just red */}
          {geometry
            .filter(({ l }) => cut.has(l.id) || revealLink === l.id)
            .map(({ l, mark }) => (
              <g key={l.id} transform={`translate(${mark[0]} ${mark[1]})`}>
                <circle r={7} fill={palette.bg} stroke={palette.danger} strokeWidth={1.5} />
                <path d="M -3.2 -3.2 L 3.2 3.2 M 3.2 -3.2 L -3.2 3.2" stroke={palette.danger} strokeWidth={2} strokeLinecap="round" />
              </g>
            ))}
          {/* The cable just repaired, ticked */}
          {geometry
            .filter(({ l }) => fixedLink === l.id)
            .map(({ l, mark }) => (
              <g key={l.id} transform={`translate(${mark[0]} ${mark[1]})`}>
                <circle r={7} fill={palette.bg} stroke={palette.ok} strokeWidth={1.5} />
                <path d="M -3.4 0.2 L -1 2.8 L 3.6 -2.6" fill="none" stroke={palette.ok} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              </g>
            ))}
        </g>

        {/* Cables as buttons: each one's tap strip covers only the part of the line it owns. Drawn under the boxes, so a tap near a box still picks the box. */}
        {geometry.map(({ l, a, b, tap }) => {
          const isCut = cut.has(l.id);
          const fixed = fixedLink === l.id;
          return (
            <path
              key={l.id}
              d={tap}
              fill="none"
              stroke="transparent"
              strokeWidth={TAP_W}
              strokeLinejoin="round"
              role="button"
              tabIndex={0}
              aria-label={linkAria(l, a, b, isCut, fixed, challenge)}
              className="cursor-pointer outline-none"
              onClick={() => onLink(l.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onLink(l.id);
                }
              }}
              onFocus={() => setFocus(`l:${l.id}`)}
              onBlur={() => setFocus((f) => (f === `l:${l.id}` ? null : f))}
              onMouseEnter={() => setHover(`l:${l.id}`)}
              onMouseLeave={() => setHover((v) => (v === `l:${l.id}` ? null : v))}
            >
              <title>{`${COPY.links.between(nodeName(a), nodeName(b))}${isCut ? ` (${challenge ? COPY.links.broken : COPY.links.cut})` : fixed ? ` (${COPY.links.fixed})` : ""}`}</title>
            </path>
          );
        })}
        {/* Boxes */}
        {graph.nodes.map((n) => {
          const bx = boxes.get(n.id);
          if (!bx) return null;
          const { x, y: top, w, h, lines, font } = bx;
          const cy = top + h / 2;
          const live = online.has(n.id) && !challengeReady;
          const isSel = selected === n.id;
          const hint = hintNode === n.id;
          const lit = onPath.has(n.id) && !isSel;
          const active = hover === `n:${n.id}` || focus === `n:${n.id}`;
          const firstY = cy - ((lines.length - 1) * LINE_H) / 2 + font * 0.36;
          return (
            <g
              key={n.id}
              role="button"
              tabIndex={0}
              aria-label={`${nodeName(n)}${live ? "" : COPY.diagram.offline}${isSel ? COPY.diagram.selected : lit ? COPY.diagram.onPath : ""}`}
              aria-pressed={isSel}
              className="cursor-pointer outline-none"
              onClick={() => onSelect(isSel ? null : n.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(isSel ? null : n.id);
                }
              }}
              onFocus={() => setFocus(`n:${n.id}`)}
              onBlur={() => setFocus((f) => (f === `n:${n.id}` ? null : f))}
              onMouseEnter={() => setHover(`n:${n.id}`)}
              onMouseLeave={() => setHover((v) => (v === `n:${n.id}` ? null : v))}
            >
              {active && (
                <rect x={x - 3.5} y={top - 3.5} width={w + 7} height={h + 7} rx={n.kind === "internet" ? 22 : 10} fill="none" stroke={palette.text} strokeWidth={2} opacity={0.85} />
              )}
              <rect
                x={x}
                y={top}
                width={w}
                height={h}
                rx={n.kind === "internet" ? 19 : 7}
                fill={live ? palette.raised : palette.panel}
                stroke={isSel || hint || lit ? palette.signal : live ? (n.kind === "device" ? palette.line : brand.primary) : palette.danger}
                strokeWidth={isSel || hint ? 3 : lit ? 2 : 1.25}
                strokeDasharray={!live && !isSel && !hint && !lit ? "4 3" : undefined}
                opacity={live ? 1 : 0.85}
              />
              {/* Online: a filled dot. Offline: a cross. The shape says it, not just the color. */}
              {live ? (
                <circle cx={x + 13} cy={cy} r={4.5} fill={palette.ok} />
              ) : (
                <path
                  d={`M ${x + 9} ${cy - 4} L ${x + 17} ${cy + 4} M ${x + 17} ${cy - 4} L ${x + 9} ${cy + 4}`}
                  stroke={palette.danger}
                  strokeWidth={2.4}
                  strokeLinecap="round"
                />
              )}
              <text
                x={x + 24}
                y={firstY}
                fontSize={font}
                fontWeight={n.kind === "device" ? 500 : 700}
                fill={live ? palette.text : palette.muted}
                style={{ fontFamily: FONT }}
              >
                {lines.map((line, i) => (
                  <tspan key={i} x={x + 24} dy={i === 0 ? 0 : LINE_H}>
                    {line}
                  </tspan>
                ))}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
