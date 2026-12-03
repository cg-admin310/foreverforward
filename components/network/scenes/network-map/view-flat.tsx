"use client";

// The network map as a flat diagram: same data, same actions, and fully
// usable with a keyboard or screen reader. Shown when 3D isn't available,
// when a member has asked for less motion, or whenever they pick it.
//
// Every cable and every box is a focusable button, always on screen: Tab
// reaches the cables first, then the boxes. Selecting a box traces its path
// from the internet.

import { useState } from "react";
import type { SceneBrand, ScenePalette } from "../theme";
import { COPY } from "./copy";
import { nodeName, type MapGraph, type MapLink, type MapNode } from "./model";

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

const DW = 96;
const LINE_H = 11;
const FONT = "var(--font-public-sans), system-ui, sans-serif";

/** Splits a label into lines of about `max` characters, at spaces. Never cuts a word. */
function wrap(text: string, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > max && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function boxFor(node: MapNode) {
  const device = node.kind === "device";
  const w = device ? DW : node.kind === "switch" || node.kind === "ap" ? 104 : 132;
  const fontSize = device ? 9.5 : 11;
  // About how many characters fit after the status dot.
  const chars = Math.max(8, Math.floor((w - 26) / (fontSize * 0.56)));
  const lines = wrap(node.label, chars);
  const h = Math.max(30, lines.length * LINE_H + 9);
  return { w, h, fontSize, lines };
}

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
  const boxes = new Map(graph.nodes.map((n) => [n.id, boxFor(n)]));
  const [vw, vh] = graph.flatSize;

  // The traced path stops being lit at the first link drawn as cut.
  const traced = new Set<string>();
  if (trace) {
    for (const id of trace.links) {
      if (cut.has(id)) break;
      traced.add(id);
    }
  }
  const onPath = new Set(trace?.nodes ?? []);

  const geometry = graph.links.map((l) => {
    const a = byId.get(l.from)!;
    const b = byId.get(l.to)!;
    const ha = boxes.get(a.id)!.h;
    const hb = boxes.get(b.id)!.h;
    const ya = a.flat[1] + ha / 2;
    const yb = b.flat[1] - hb / 2;
    // Devices hang off a spine to the left of their column.
    const spine = b.flat[0] - DW / 2 - 6;
    const d =
      b.kind === "device"
        ? `M ${a.flat[0]} ${ya} L ${a.flat[0]} ${ya + 10} L ${spine} ${ya + 10} L ${spine} ${b.flat[1]} L ${b.flat[0] - DW / 2} ${b.flat[1]}`
        : `M ${a.flat[0]} ${ya} C ${a.flat[0]} ${ya + 18}, ${b.flat[0]} ${yb - 18}, ${b.flat[0]} ${yb}`;
    return { l, a, b, d };
  });

  return (
    <div className={clockShown ? "p-3 pt-24 sm:p-4 sm:pt-24" : "p-3 sm:p-4"} style={{ background: palette.bg }}>
      <p className="mx-auto mb-2 max-w-[520px] text-xs" style={{ color: palette.muted }}>
        {challenge ? COPY.diagram.challengeHint : COPY.diagram.cablesHint}
      </p>
      <svg
        viewBox={`0 0 ${vw} ${vh}`}
        className="mx-auto block h-auto w-full max-w-[520px]"
        role="group"
        aria-label={COPY.diagram.aria(graph.title)}
      >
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
                opacity={live || isCut || reveal || lit ? 1 : 0.6}
              />
            );
          })}
          {/* The cable under the pointer or focus, highlighted */}
          {geometry
            .filter(({ l }) => hover === `l:${l.id}` || focus === `l:${l.id}`)
            .map(({ l, d }) => (
              <path key={l.id} d={d} fill="none" stroke={palette.text} strokeWidth={6} opacity={0.35} strokeLinecap="round" />
            ))}
        </g>

        {/* Cables as buttons. Drawn under the boxes, so a tap near a box still picks the box. */}
        {geometry.map(({ l, a, b, d }) => {
          const isCut = cut.has(l.id);
          const fixed = fixedLink === l.id;
          return (
            <path
              key={l.id}
              d={d}
              fill="none"
              stroke="transparent"
              strokeWidth={14}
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
          const { w, h, fontSize, lines } = boxes.get(n.id)!;
          const live = online.has(n.id) && !challengeReady;
          const isSel = selected === n.id;
          const hint = hintNode === n.id;
          const lit = onPath.has(n.id) && !isSel;
          const active = hover === `n:${n.id}` || focus === `n:${n.id}`;
          const x = n.flat[0] - w / 2;
          const top = n.flat[1] - h / 2;
          const firstY = n.flat[1] - ((lines.length - 1) * LINE_H) / 2 + fontSize * 0.36;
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
                <rect x={x - 3.5} y={top - 3.5} width={w + 7} height={h + 7} rx={n.kind === "internet" ? 18 : 10} fill="none" stroke={palette.text} strokeWidth={1.5} opacity={0.8} />
              )}
              <rect
                x={x}
                y={top}
                width={w}
                height={h}
                rx={n.kind === "internet" ? 15 : 7}
                fill={live ? palette.raised : palette.panel}
                stroke={isSel || hint || lit ? palette.signal : live ? (n.kind === "device" ? palette.line : brand.primary) : palette.danger}
                strokeWidth={isSel || hint ? 2.5 : lit ? 2 : 1.25}
                opacity={live ? 1 : 0.75}
              />
              <circle cx={x + 11} cy={n.flat[1]} r={3.5} fill={live ? palette.ok : palette.danger} />
              <text
                x={x + 20}
                y={firstY}
                fontSize={fontSize}
                fontWeight={n.kind === "device" ? 500 : 700}
                fill={live ? palette.text : palette.muted}
                style={{ fontFamily: FONT }}
              >
                {lines.map((line, i) => (
                  <tspan key={i} x={x + 20} dy={i === 0 ? 0 : LINE_H}>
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
