"use client";

// The city as a flat map: the same grid, route, robot and tiles as the 3D
// view. The map is one stop for the keyboard: arrow keys move a tile cursor
// and read out what's there. A live line narrates every step of a run. The
// route carries a number on every tile a move ends on, so the tiles can be
// counted at a glance.
//
// Text is sized for a 375px phone, where the map scales to about 0.9: nothing
// is set under 14 units.

import { useState } from "react";
import type { CodeViewProps } from "./index";
import { SIZE, cellName, doorSide, moveMarks, terrainAt, tileKind, DX, DY, type Cell } from "./model";
import { COPY } from "./copy";

const TILE = 56;
const PAD = 22;
const VIEW = SIZE * TILE + PAD * 2;
/** Cardboard: a material color, not a course color. */
const CARDBOARD = "#B98A55";

const center = (c: Cell) => [PAD + c.x * TILE + TILE / 2, PAD + c.y * TILE + TILE / 2] as const;

export function tileText(props: Pick<CodeViewProps, "mission">, c: Cell): string {
  return COPY.diagram.tile(cellName(c.x, c.y), COPY.tiles[tileKind(props.mission, c.x, c.y)]);
}

export function CodeStepsFlat(props: CodeViewProps) {
  const { mission, trace, cursor, frame, path, failed, inspect, narration, palette, onInspect } = props;
  const [touch] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);
  const marks = moveMarks(path);
  const st = frame.state;
  const lit = cursor === null ? 0 : Math.min(cursor, path.length - 1);
  const points = (cells: Cell[]) => cells.map((c) => center(c).join(",")).join(" ");
  const [rx, ry] = center(st);
  const heading = st.dir * 90;
  const crash = failed && trace.failAt !== null ? trace.frames[trace.failAt].target : undefined;

  const onKey = (e: React.KeyboardEvent<SVGSVGElement>) => {
    const keys: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    const d = keys[e.key];
    if (!d) return;
    e.preventDefault();
    const from = inspect ?? { x: st.x, y: st.y };
    const next = { x: Math.max(0, Math.min(SIZE - 1, from.x + d[0])), y: Math.max(0, Math.min(SIZE - 1, from.y + d[1])) };
    if (!inspect || next.x !== inspect.x || next.y !== inspect.y) onInspect(next);
  };

  return (
    // Room at the bottom for the bar of buttons the frame lays over the stage.
    <div className="flex flex-col items-center gap-3 p-3 pb-28 sm:p-4 sm:pb-28" style={{ background: palette.bg }}>
      <p
        aria-live="polite"
        className="w-full max-w-[440px] rounded-lg border px-3 py-2 text-sm font-semibold"
        style={{ borderColor: failed ? palette.danger : palette.line, color: failed ? palette.danger : palette.text, background: palette.panel }}
      >
        {narration}
      </p>

      <svg
        viewBox={`0 0 ${VIEW} ${VIEW}`}
        className="w-full max-w-[440px] rounded-xl focus-visible:outline focus-visible:outline-2"
        style={{ outlineColor: palette.signal, background: palette.panel }}
        role="application"
        aria-label={COPY.diagram.gridLabel}
        aria-describedby="code-steps-grid-help"
        tabIndex={0}
        onKeyDown={onKey}
      >
        <defs>
          <pattern id="cs-closed" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="8" height="8" fill={palette.raised} />
            <rect width="4" height="8" fill={palette.muted} opacity="0.55" />
          </pattern>
        </defs>

        {/* Column letters and row numbers */}
        {Array.from({ length: SIZE }, (_, i) => (
          <g key={`l${i}`} fill={palette.muted} fontSize="14" fontWeight="700" textAnchor="middle" aria-hidden>
            <text x={PAD + i * TILE + TILE / 2} y={PAD - 6}>
              {"ABCDEF"[i]}
            </text>
            <text x={PAD / 2} y={PAD + i * TILE + TILE / 2 + 5}>
              {i + 1}
            </text>
          </g>
        ))}

        {/* Tiles */}
        {Array.from({ length: SIZE * SIZE }, (_, i) => {
          const x = i % SIZE;
          const y = Math.floor(i / SIZE);
          const t = terrainAt(mission.map, x, y);
          const fill = t === "building" ? palette.body : t === "park" ? palette.panel : t === "cones" ? "url(#cs-closed)" : palette.raised;
          return (
            <g key={i} onClick={() => onInspect({ x, y })} style={{ cursor: "pointer" }}>
              <rect x={PAD + x * TILE + 1} y={PAD + y * TILE + 1} width={TILE - 2} height={TILE - 2} rx={t === "road" ? 2 : 6} fill={fill} stroke={palette.line} strokeWidth={t === "park" ? 1 : 0} />
              {t === "park" &&
                [
                  [0.3, 0.32],
                  [0.68, 0.45],
                  [0.4, 0.72],
                ].map(([a, b], k) => (
                  <circle key={k} cx={PAD + (x + a) * TILE} cy={PAD + (y + b) * TILE} r={7} fill="none" stroke={palette.muted} strokeWidth={1.5} opacity={0.7} />
                ))}
            </g>
          );
        })}

        {/* Delivery doors: a doorway on the building's side, lit until delivered */}
        {mission.doors.map((d, i) => {
          const side = doorSide(mission, d);
          const [cx, cy] = center(d);
          const done = st.delivered[i];
          const dx = DX[side] * (TILE / 2 - 4);
          const dy = DY[side] * (TILE / 2 - 4);
          const w = DX[side] ? 6 : 22;
          const h = DX[side] ? 22 : 6;
          return (
            <g key={`d${i}`} aria-hidden>
              <rect x={cx + dx - w / 2} y={cy + dy - h / 2} width={w} height={h} rx={2} fill={done ? palette.ok : palette.signal} />
              {done && <rect x={cx - 8} y={cy - 8} width={16} height={16} rx={2} fill={CARDBOARD} />}
              <text
                x={cx}
                y={cy + (done ? 24 : -14)}
                fontSize="14"
                fontWeight="700"
                textAnchor="middle"
                fill={done ? palette.ok : palette.signal}
                stroke={palette.panel}
                strokeWidth={3}
                paintOrder="stroke"
              >
                {done ? "✓ " : ""}
                {COPY.diagram.door(mission.doors.length > 1 ? i + 1 : null)}
              </text>
            </g>
          );
        })}

        {/* Packages waiting at the pickup */}
        {st.depotLeft > 0 &&
          Array.from({ length: st.depotLeft }, (_, i) => {
            const [cx, cy] = center(mission.depot);
            return <rect key={`p${i}`} x={cx - 20 + i * 5} y={cy + 6 - i * 5} width={14} height={14} rx={2} fill={CARDBOARD} stroke={palette.bg} strokeWidth={1} aria-hidden />;
          })}

        {/* The route the program will take, and the part already driven */}
        {path.length > 1 && <polyline points={points(path)} fill="none" stroke={palette.signal} strokeOpacity={0.35} strokeWidth={3} strokeDasharray="4 6" strokeLinecap="round" strokeLinejoin="round" />}
        {lit > 0 && <polyline points={points(path.slice(0, lit + 1))} fill="none" stroke={palette.signal} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />}

        {/* A number on every tile a move ends on: count the tiles without counting squares */}
        {marks.map((m) => {
          const [cx, cy] = center(m.cell);
          const x = cx + (m.offset % 2 ? 13 : m.offset ? -13 : 0);
          const y = cy + 16;
          const driven = cursor !== null && m.frame <= lit;
          return (
            <g key={`m${m.n}`} aria-hidden>
              <circle cx={x} cy={y} r={10} fill={driven ? palette.signal : palette.bg} stroke={palette.signal} strokeWidth={1.5} />
              <text x={x} y={y + 5} fontSize="14" fontWeight="800" textAnchor="middle" fill={driven ? palette.bg : palette.text}>
                {m.n}
              </text>
            </g>
          );
        })}

        {/* Where it crashed */}
        {crash && (
          <g aria-hidden stroke={palette.danger} strokeWidth={3} strokeLinecap="round">
            <line x1={center(crash)[0] - 9} y1={center(crash)[1] - 9} x2={center(crash)[0] + 9} y2={center(crash)[1] + 9} />
            <line x1={center(crash)[0] + 9} y1={center(crash)[1] - 9} x2={center(crash)[0] - 9} y2={center(crash)[1] + 9} />
          </g>
        )}

        {/* The robot, pointing the way it faces */}
        <g transform={`translate(${rx} ${ry}) rotate(${heading})`} aria-hidden>
          <circle r={15} fill={palette.text} stroke={failed ? palette.danger : palette.signal} strokeWidth={3} />
          <path d="M0 -11 L7 4 L0 1 L-7 4 Z" fill={palette.bg} />
        </g>
        {st.carrying > 0 && (
          <g aria-hidden>
            <rect x={rx + 8} y={ry - 22} width={14} height={14} rx={2} fill={CARDBOARD} stroke={palette.bg} />
            {st.carrying > 1 && (
              <text x={rx + 15} y={ry - 10} fontSize="14" fontWeight="800" textAnchor="middle" fill={palette.bg}>
                {st.carrying}
              </text>
            )}
          </g>
        )}

        {/* The tile being looked at */}
        {inspect && (
          <rect
            x={PAD + inspect.x * TILE + 2}
            y={PAD + inspect.y * TILE + 2}
            width={TILE - 4}
            height={TILE - 4}
            rx={4}
            fill="none"
            stroke={palette.text}
            strokeWidth={2.5}
            strokeDasharray="6 4"
            aria-hidden
          />
        )}
      </svg>

      <p id="code-steps-grid-help" className="w-full max-w-[440px] text-[13px]" style={{ color: palette.muted }}>
        {touch ? COPY.diagram.gridHelpTouch : COPY.diagram.gridHelp}
      </p>
      <p aria-live="polite" className="w-full max-w-[440px] text-sm" style={{ color: palette.text }}>
        {inspect ? tileText(props, inspect) : ""}
      </p>
    </div>
  );
}
