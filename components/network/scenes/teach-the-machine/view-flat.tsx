"use client";

// Teach the machine as a flat chart. The chart itself takes the keyboard:
// arrow keys move a visible cursor, Enter places the chosen kind of shoe
// there, Delete takes back the example nearest the cursor, and a status line
// says what happened. Clicking or tapping the chart (or an example) works too.
//
// Text in the chart is sized for a 375px phone: the chart scales down to
// about 0.8 there, so nothing is set under 15 units.

import { useId, useState } from "react";
import { ChevronDown, ChevronUp, Plus } from "lucide-react";
import { COPY } from "./copy";
import {
  LABELS,
  TEST_SET,
  clampPoint,
  classify,
  describe,
  lineSegment,
  nearest,
  readable,
  sidePolygon,
  type Label,
  type Shoe,
} from "./model";
import type { SceneProps } from "../theme";
import type { TeachViewProps } from "./index";

// Plot geometry, in SVG units.
const W = 440;
const H = 420;
const L = 66;
const R = W - 16;
const T = 16;
const B = H - 66;
const px = (x: number) => L + x * (R - L);
const py = (y: number) => B - y * (B - T);

/** How far one arrow press moves the cursor; Shift moves four times as far. */
const STEP = 0.05;

/** A label's color, checked for contrast on the chart's surface. */
function labelColor(label: Label, palette: SceneProps["palette"]): string {
  return readable(LABELS[label].color, palette.panel);
}

/** A small picture of a shoe's two numbers, so the tray reads at a glance. */
function Meter({ label, value, word, palette }: { label: string; value: number; word: string; palette: SceneProps["palette"] }) {
  return (
    <span className="flex items-center gap-1.5 text-[12px] leading-tight" style={{ color: palette.muted }}>
      <span className="w-[3.25rem] shrink-0">{label}</span>
      <span className="h-1.5 min-w-6 flex-1 overflow-hidden rounded-full" style={{ background: palette.raised }}>
        <span className="block h-full rounded-full" style={{ width: `${Math.round(value * 100)}%`, background: palette.text }} />
      </span>
      <span className="w-12 shrink-0 text-right font-semibold" style={{ color: palette.text }}>
        {word}
      </span>
    </span>
  );
}

/**
 * Shoes waiting to be used as examples. Each shows its tag and its two
 * numbers, and some tags are wrong: the learner checks before teaching.
 */
export function Tray({
  tray,
  palette,
  disabled,
  hint = null,
  note,
  compact = false,
  onAdd,
}: {
  tray: Shoe[];
  palette: SceneProps["palette"];
  disabled?: boolean;
  /** "Show me" or a challenge hint: the shoe that would help most right now glows. */
  hint?: string | null;
  note?: string;
  /** One scrolling row that can be folded away, for the bar along the bottom of the 3D view. */
  compact?: boolean;
  onAdd: (shoe: Shoe) => void;
}) {
  const [open, setOpen] = useState(true);
  const coarse = "[@media(pointer:coarse)]:min-h-11";
  if (compact && !open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={false}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-semibold ${coarse}`}
        style={{ borderColor: palette.line, color: palette.text }}
      >
        <ChevronUp className="h-4 w-4" aria-hidden />
        {COPY.tray.show(tray.length)}
      </button>
    );
  }
  return (
    <div className="w-full">
      <div className="mb-1.5 flex items-center gap-2">
        <p className="flex-1 text-[13px] font-semibold" style={{ color: palette.muted }}>
          {COPY.tray.title}
          {note ? `. ${note}` : ""}
        </p>
        {compact && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-expanded
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[13px] font-semibold ${coarse}`}
            style={{ color: palette.text }}
          >
            <ChevronDown className="h-4 w-4" aria-hidden />
            {COPY.tray.hide}
          </button>
        )}
      </div>
      <ul
        className={
          compact
            ? "flex gap-1.5 overflow-x-auto pb-0.5"
            : "flex gap-1.5 overflow-x-auto pb-0.5 sm:grid sm:grid-cols-3 sm:overflow-visible"
        }
      >
        {tray.length === 0 && (
          <li className="text-[13px]" style={{ color: palette.muted }}>
            {COPY.tray.empty}
          </li>
        )}
        {tray.map((s) => {
          const color = labelColor(s.label, palette);
          const glow = hint === s.id;
          const words = describe(s.x, s.y);
          return (
            <li key={s.id} className={compact ? "w-[150px] shrink-0" : "min-w-[156px] sm:min-w-0"}>
              <button
                type="button"
                onClick={() => onAdd(s)}
                disabled={disabled}
                aria-label={COPY.tray.aria(LABELS[s.label].name, Math.round(s.x * 10), Math.round(s.y * 10))}
                className="flex h-full w-full flex-col gap-1 rounded-lg border px-2 py-1.5 text-left transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
                style={{
                  borderColor: color,
                  background: "rgba(0,0,0,0.25)",
                  color: palette.text,
                  outlineColor: palette.signal,
                  boxShadow: glow ? `0 0 0 3px ${palette.signal}` : undefined,
                }}
              >
                <span className="flex items-center gap-1 text-[13px] font-semibold leading-tight">
                  <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden style={{ color }} />
                  {/* Shape as well as color: a circle for running, a square for basketball. */}
                  <span className={`h-2.5 w-2.5 shrink-0 ${s.label === "run" ? "rounded-full" : "rounded-[2px]"}`} style={{ background: color }} aria-hidden />
                  {COPY.tray.tagged(LABELS[s.label].name)}
                </span>
                <Meter label={COPY.tray.ankle} value={s.x} word={words.ankle} palette={palette} />
                <Meter label={COPY.tray.weight} value={s.y} word={words.weight} palette={palette} />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Mark({
  shoe,
  size,
  filled,
  color,
  stroke,
}: {
  shoe: { x: number; y: number; label: Label };
  size: number;
  filled: boolean;
  color: string;
  stroke?: string;
}) {
  const cx = px(shoe.x);
  const cy = py(shoe.y);
  const common = {
    fill: filled ? color : "none",
    stroke: stroke ?? color,
    strokeWidth: filled ? 1.5 : 1.4,
    opacity: filled ? 1 : 0.75,
  };
  // Shape as well as color: circles are running shoes, squares basketball.
  return shoe.label === "run" ? (
    <circle cx={cx} cy={cy} r={size} {...common} />
  ) : (
    <rect x={cx - size} y={cy - size} width={size * 2} height={size * 2} rx={1.5} {...common} />
  );
}

export function TeachFlat({
  examples,
  model,
  grade,
  stranger,
  placing,
  locked,
  hideResults = false,
  clockShown = false,
  palette,
  onPlace,
  onRemove,
  tray,
}: TeachViewProps & { tray: React.ReactNode }) {
  const instructionsId = useId();
  // A phone gets tap wording, not keyboard instructions it can't use.
  const [touch] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);
  const [cursor, setCursor] = useState<[number, number]>([0.5, 0.5]);
  const [focused, setFocused] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const colors: Record<Label, string> = { run: labelColor("run", palette), hoop: labelColor("hoop", palette) };

  const seg = model ? lineSegment(model) : null;
  const shade = (label: Label) =>
    model
      ? sidePolygon(model.n, model.c, label)
          .map(([x, y]) => `${px(x)},${py(y)}`)
          .join(" ")
      : "";

  const where = (x: number, y: number) => describe(x, y);

  const placeAt = (x: number, y: number) => {
    if (locked) {
      setMessage(COPY.diagram.locked);
      return;
    }
    const [cx, cy] = clampPoint(x, y);
    onPlace(cx, cy);
    const d = where(cx, cy);
    setMessage(COPY.diagram.placed(LABELS[placing].name, d.ankle, d.weight));
  };

  const removeShoe = (shoe: Shoe | null) => {
    if (locked) {
      setMessage(COPY.diagram.locked);
      return;
    }
    if (!onRemove) {
      setMessage(COPY.diagram.lopsidedLocked);
      return;
    }
    if (!shoe) {
      setMessage(COPY.diagram.nothingToRemove);
      return;
    }
    onRemove(shoe.id);
    const d = where(shoe.x, shoe.y);
    setMessage(COPY.diagram.removed(LABELS[shoe.label].name, d.ankle, d.weight));
  };

  const moveCursor = (dx: number, dy: number) => {
    const [x, y] = clampPoint(cursor[0] + dx, cursor[1] + dy);
    setCursor([x, y]);
    const d = where(x, y);
    setMessage(COPY.diagram.cursorAt(d.ankle, d.weight));
  };

  const onKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    const step = e.shiftKey ? STEP * 4 : STEP;
    switch (e.key) {
      case "ArrowLeft":
        moveCursor(-step, 0);
        break;
      case "ArrowRight":
        moveCursor(step, 0);
        break;
      case "ArrowUp":
        moveCursor(0, step);
        break;
      case "ArrowDown":
        moveCursor(0, -step);
        break;
      case "Enter":
      case " ":
        placeAt(cursor[0], cursor[1]);
        break;
      case "Delete":
      case "Backspace":
        removeShoe(nearest(examples, cursor[0], cursor[1]));
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  const onClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * W;
    const sy = ((e.clientY - rect.top) / rect.height) * H;
    if (sx < L || sx > R || sy < T || sy > B) return;
    const x = (sx - L) / (R - L);
    const y = (B - sy) / (B - T);
    setCursor(clampPoint(x, y));
    placeAt(x, y);
  };

  const strangerGuess = stranger && model ? classify(model, stranger.x, stranger.y) : null;
  const cursorWords = where(cursor[0], cursor[1]);

  return (
    // Room at the top for the challenge clock, which sits in the stage's top-right corner, and at
    // the bottom for the bar of buttons the frame lays over the stage.
    <div className={`grid gap-4 p-4 pb-36 ${clockShown ? "pt-24" : ""}`} style={{ background: palette.bg }}>
      <p id={instructionsId} className="mx-auto max-w-[560px] text-[13px]" style={{ color: palette.muted }}>
        {touch ? COPY.diagram.instructionsTouch(LABELS[placing].name) : COPY.diagram.instructions(LABELS[placing].name)}
      </p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mx-auto w-full max-w-[560px] cursor-crosshair select-none rounded-md outline-none focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{ outlineColor: palette.signal }}
        role="application"
        aria-roledescription={COPY.diagram.roleDescription}
        tabIndex={0}
        aria-label={COPY.diagram.aria(
          examples.length,
          hideResults ? COPY.diagram.hidden : grade ? COPY.diagram.scoreKnown(grade.correct, grade.total) : COPY.diagram.scoreNone
        )}
        aria-describedby={instructionsId}
        onClick={onClick}
        onKeyDown={onKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        <rect x={L} y={T} width={R - L} height={B - T} fill={palette.panel} stroke={palette.line} />
        {model && (
          <>
            <polygon points={shade("run")} fill={colors.run} opacity={0.1} />
            <polygon points={shade("hoop")} fill={colors.hoop} opacity={0.1} />
          </>
        )}
        {[0.25, 0.5, 0.75].map((g) => (
          <g key={g} stroke={palette.line} strokeDasharray="2 4" opacity={0.6}>
            <line x1={px(g)} x2={px(g)} y1={T} y2={B} />
            <line x1={L} x2={R} y1={py(g)} y2={py(g)} />
          </g>
        ))}

        {/* Axes */}
        <text x={(L + R) / 2} y={H - 12} textAnchor="middle" fontSize={17} fontWeight={600} fill={palette.text}>
          {COPY.diagram.xAxis}
        </text>
        <text x={L} y={B + 24} fontSize={15} fill={palette.muted}>
          {COPY.diagram.lowCut}
        </text>
        <text x={R} y={B + 24} textAnchor="end" fontSize={15} fill={palette.muted}>
          {COPY.diagram.highTop}
        </text>
        <text transform={`translate(20 ${(T + B) / 2}) rotate(-90)`} textAnchor="middle" fontSize={17} fontWeight={600} fill={palette.text}>
          {COPY.diagram.yAxis}
        </text>
        <text transform={`translate(48 ${B}) rotate(-90)`} fontSize={15} fill={palette.muted}>
          {COPY.diagram.light}
        </text>
        <text transform={`translate(48 ${T}) rotate(-90)`} textAnchor="end" fontSize={15} fill={palette.muted}>
          {COPY.diagram.heavy}
        </text>

        {/* Test shoes: small and hollow. Red rings are ones it gets wrong. */}
        {TEST_SET.map((t) => {
          const wrong = !hideResults && grade?.wrong.has(t.id);
          return (
            <g key={t.id}>
              <Mark shoe={t} size={3.4} filled={false} color={colors[t.label]} />
              {wrong && <circle cx={px(t.x)} cy={py(t.y)} r={7.5} fill="none" stroke={palette.danger} strokeWidth={2} />}
            </g>
          );
        })}

        {/* The dividing line */}
        {seg && (
          <line
            x1={px(seg[0][0])}
            y1={py(seg[0][1])}
            x2={px(seg[1][0])}
            y2={py(seg[1][1])}
            stroke={palette.signal}
            strokeWidth={3}
            strokeLinecap="round"
          />
        )}

        {/* Training examples. Clicking one of yours takes it back. */}
        {examples.map((s) => (
          <g
            key={s.id}
            className={onRemove && !locked ? "cursor-pointer" : undefined}
            onClick={(e) => {
              if (!onRemove || locked) return;
              e.stopPropagation();
              removeShoe(s);
            }}
          >
            <Mark shoe={s} size={6} filled color={colors[s.label]} stroke={s.kind === "custom" ? palette.text : undefined} />
          </g>
        ))}

        {/* The middle of each group */}
        {model &&
          (["run", "hoop"] as const).map((l) => {
            const [x, y] = model[l];
            return (
              <g key={l} stroke={palette.text} strokeWidth={2}>
                <line x1={px(x) - 7} x2={px(x) + 7} y1={py(y)} y2={py(y)} />
                <line x1={px(x)} x2={px(x)} y1={py(y) - 7} y2={py(y) + 7} />
                <circle cx={px(x)} cy={py(y)} r={9} fill="none" stroke={colors[l]} />
              </g>
            );
          })}

        {stranger && strangerGuess && (
          <g>
            <polygon
              points={starPoints(px(stranger.x), py(stranger.y), 9, 4)}
              fill={palette.text}
              stroke={palette.bg}
              strokeWidth={1}
            />
            <text
              x={px(stranger.x) + (stranger.x > 0.5 ? -14 : 14)}
              y={py(stranger.y) + (stranger.y > 0.5 ? 18 : -10)}
              textAnchor={stranger.x > 0.5 ? "end" : "start"}
              fontSize={15}
              fontWeight={700}
              fill={palette.text}
              stroke={palette.bg}
              strokeWidth={4}
              paintOrder="stroke"
            >
              {COPY.diagram.stranger(stranger.name, LABELS[strangerGuess].name)}
            </text>
          </g>
        )}

        {/* The keyboard cursor, while the chart has focus: a ghost of the shoe Enter would place */}
        {focused && (
          <g pointerEvents="none">
            <line x1={px(cursor[0])} x2={px(cursor[0])} y1={T} y2={B} stroke={colors[placing]} strokeWidth={1} opacity={0.45} />
            <line x1={L} x2={R} y1={py(cursor[1])} y2={py(cursor[1])} stroke={colors[placing]} strokeWidth={1} opacity={0.45} />
            <Mark shoe={{ x: cursor[0], y: cursor[1], label: placing }} size={7} filled={false} color={colors[placing]} />
            <circle cx={px(cursor[0])} cy={py(cursor[1])} r={12} fill="none" stroke={palette.text} strokeWidth={1.5} />
          </g>
        )}
      </svg>

      <p className="mx-auto min-h-[1.25rem] max-w-[560px] text-sm" role="status" aria-live="polite" style={{ color: palette.text }}>
        {message ?? COPY.diagram.cursorAt(cursorWords.ankle, cursorWords.weight)}
      </p>

      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[13px]" style={{ color: palette.muted }}>
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: colors.run }} aria-hidden />
          {COPY.diagram.legend.run}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: colors.hoop }} aria-hidden />
          {COPY.diagram.legend.hoop}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border" style={{ borderColor: palette.muted }} aria-hidden />
          {COPY.diagram.legend.test}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full border-2" style={{ borderColor: palette.danger }} aria-hidden />
          {COPY.diagram.legend.wrong}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-0.5 w-4" style={{ background: palette.signal }} aria-hidden />
          {COPY.diagram.legend.line}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="font-bold" style={{ color: palette.text }} aria-hidden>
            +
          </span>
          {COPY.diagram.legend.middle}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full border" style={{ borderColor: palette.text }} aria-hidden />
          {COPY.diagram.legend.cursor}
        </li>
      </ul>

      {tray}
    </div>
  );
}

function starPoints(cx: number, cy: number, outer: number, inner: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${cx + Math.cos(a) * r},${cy + Math.sin(a) * r}`);
  }
  return pts.join(" ");
}
