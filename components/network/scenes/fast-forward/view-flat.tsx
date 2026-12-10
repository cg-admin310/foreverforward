"use client";

// The stage: a desk under a lamp. The learner's choices are index cards; the
// chart is on a tablet, big and clear, with the numbers at the current point
// on labelled cards that count up as time moves; time is a real slider with
// year marks; the questions are cards to answer. In the kids' settings, a
// glass jar fills with coins beside the chart. Every line has a letter and its
// own dash pattern, so color is never the only way to tell them apart, and
// every number on the chart is also written out on the cards below it.
//
// The chart is drawn at the tablet's real pixel width (it measures itself), so
// chart text is the size it says: never under 13px, on a phone too.

import { useEffect, useId, useRef, useState } from "react";
import { Check, CircleAlert, ExternalLink, Lock } from "lucide-react";
import { SceneButton } from "../shared";
import type { ScenePalette } from "../theme";
import { CountUp, Desk, FONT, INK, PAPER, Paper, RADIUS, SHADOW, Stamp, TABULAR, withAlpha } from "../flat-kit";
import { formatTick, formatValue, type Axis, type Choices, type FFSetting, type Model, type PickOption, type Series } from "./model";
import { COPY, STUDENTAID_URL } from "./copy";

export interface CallView {
  id: string;
  label: string;
  ask: string;
  kind: "pick" | "set";
  options: PickOption[];
  /** Why it can't be answered yet, or null. */
  locked: string | null;
  /** "open": not answered right yet; "right": answered right; "missed": answered right after a miss. */
  status: "open" | "right" | "missed";
  /** Picked wrong at least once. */
  miss: boolean;
  /** For a pick: the right option, once answered. For a set: what was locked in. */
  result: string | null;
}

export interface FastViewProps {
  setting: FFSetting;
  model: Model;
  palette: ScenePalette;
  choices: Choices;
  step: number;
  calls: CallView[];
  /** What "Show me" outlined: "controls", "slider", or a question's id. */
  hinted: string | null;
  onChoose: (control: string, option: string) => void;
  onStep: (step: number) => void;
  onPick: (call: string, option: string) => void;
  onLock: (call: string) => void;
  /** Leave room at the bottom for the action bar, so it never covers the last question. */
  room?: boolean;
}

const LETTERS = ["A", "B", "C", "D", "E"];
const DASHES = ["", "9 5", "2 5", "12 4 3 4", "5 5"];
/** A pencil-grey edge for unpicked options on paper. */
const PAPER_EDGE = "#C9C5B8";
/** Coins: a fixed object color, like paper. */
const COIN = { face: "#C9A65C", edge: "#7E6230", shine: "#E6CB8A" } as const;

export function lineColors(palette: ScenePalette): string[] {
  return [palette.signal, palette.ok, "#9CC3FF", "#FF9EC7", "#D7B8FF"];
}

export function callDomId(setting: string, call: string): string {
  return `ff-call-${setting}-${call}`;
}

const short = (name: string) => name.replace(/ \(.*\)$/, "");

export function FastFlat(props: FastViewProps) {
  const { setting, model, palette, choices, step, calls, hinted, onChoose, onStep, onPick, onLock, room } = props;
  const colors = lineColors(palette);
  const { axis } = model;
  const stops = Array.from(new Set([0, ...axis.stops])).sort((a, b) => a - b);
  const valueText = `${axis.name(step)}: ${model.series
    .map((s, i) => `${LETTERS[i]}, ${s.label}, ${formatValue(model.kind, s.values[step])}`)
    .join("; ")}`;
  const visibleControls = setting.controls.filter((c) => !c.show || c.show(choices));
  const outline = (on: boolean) =>
    on ? { outline: `2px dashed ${palette.signal}`, outlineOffset: 6, borderRadius: 14 } : undefined;

  return (
    <Desk palette={palette} style={room ? { paddingBottom: "7rem" } : undefined}>
      <div className="mx-auto max-w-4xl space-y-6" style={{ color: palette.text }}>
        {/* The choices, as index cards */}
        <section aria-label={COPY.stage.choices} style={outline(hinted === "controls")}>
          <div className={`grid gap-4 ${visibleControls.length > 1 ? "@lg:grid-cols-2" : "mx-auto max-w-md"}`}>
            {visibleControls.map((ctl, k) => (
              <div key={ctl.id} role="group" aria-label={ctl.label}>
                <Paper as="div" style={{ transform: `rotate(${k % 2 ? 0.5 : -0.5}deg)` }}>
                  <div className="px-4 pb-4 pt-3">
                    <p className="text-[13px] font-bold uppercase tracking-wider" style={{ color: PAPER.faint, fontFamily: FONT.display }}>
                      {ctl.label}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {ctl.options.map((o) => {
                        const on = choices[ctl.id] === o.id;
                        return (
                          <button
                            key={o.id}
                            type="button"
                            aria-pressed={on}
                            onClick={() => onChoose(ctl.id, o.id)}
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 py-2 text-left text-[15px] font-semibold leading-tight transition duration-150 hover:-translate-y-px hover:bg-black/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                            style={{
                              color: PAPER.ink,
                              border: `2px solid ${on ? PAPER.ink : PAPER_EDGE}`,
                              background: on ? withAlpha(palette.signal, 0.38) : undefined,
                              outlineColor: PAPER.ink,
                            }}
                          >
                            {on && <Check className="h-4 w-4 shrink-0" strokeWidth={3} aria-hidden />}
                            {o.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </Paper>
              </div>
            ))}
          </div>
        </section>

        {/* Kids: a glass jar filling with coins */}
        {setting.kid && model.goals?.[0] && (
          <section aria-label={COPY.stage.jars} className="flex flex-wrap items-end justify-center gap-x-8 gap-y-4">
            {model.series.map((s, i) => (
              <Jar key={s.id} series={s} letter={LETTERS[i]} value={s.values[step]} goal={model.goals![0]} step={step} axis={axis} palette={palette} />
            ))}
          </section>
        )}

        {/* The chart, on a tablet */}
        <Tablet palette={palette}>
          <figure>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-1 pb-2">
              <p className="text-lg font-bold uppercase leading-tight tracking-wide" style={{ fontFamily: FONT.display, color: palette.text }}>
                {model.measure}
              </p>
              <p className="text-[15px] font-bold" style={{ ...TABULAR, color: palette.text }}>
                {COPY.stage.now(axis.name(step))}
              </p>
            </div>
            <Chart model={model} step={step} colors={colors} palette={palette} title={setting.title} />
            <p className="mt-1.5 px-1 text-[13px] italic" style={{ color: palette.muted }}>
              {setting.kid ? COPY.stage.pretend : COPY.stage.example}
            </p>
            <figcaption className="mt-3">
              <ul className="grid gap-3 @lg:grid-cols-2">
                {model.series.map((s, i) => (
                  <ValueCard key={s.id} series={s} index={i} color={colors[i]} model={model} step={step} palette={palette} />
                ))}
                {setting.id === "student-debt-plans" && <IbrCard palette={palette} />}
              </ul>
              {(!!model.goals?.length || !!model.markers?.length) && (
                <ul className="mt-3 space-y-1 px-1 text-[13px] leading-snug" style={{ color: palette.muted }}>
                  {model.goals?.map((g) => (
                    <li key={g.label}>
                      <span className="font-semibold" style={{ color: palette.text }}>
                        {COPY.stage.goal}:{" "}
                      </span>
                      {g.label}
                    </li>
                  ))}
                  {model.markers?.map((mk) => (
                    <li key={mk.label}>
                      <span className="font-semibold" style={{ color: palette.text }}>
                        {axis.name(mk.step)}:{" "}
                      </span>
                      {mk.label}
                      {step >= mk.step ? "" : ` (${COPY.stage.stillGoing})`}
                    </li>
                  ))}
                </ul>
              )}
            </figcaption>
          </figure>
        </Tablet>

        {/* Moving through time */}
        <section aria-label={COPY.stage.time} style={outline(hinted === "slider")}>
          <TimeSlider axis={axis} step={step} stops={stops} valueText={valueText} palette={palette} onStep={onStep} />
        </section>

        {/* The same numbers, as a table, on a sheet */}
        <Paper as="div" className="mx-auto max-w-3xl">
          <details className="px-4 py-2 sm:px-6">
            <summary className="flex min-h-11 cursor-pointer items-center text-[15px] font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" style={{ color: PAPER.ink, outlineColor: PAPER.ink }}>
              {COPY.stage.table}
            </summary>
            <div className="mb-2 mt-1 overflow-x-auto">
              <table className="w-full border-collapse text-left text-[14px]" style={{ color: PAPER.ink }}>
                <caption className="pb-1 text-left text-[13px]" style={{ color: PAPER.faint }}>
                  {COPY.stage.tableCaption(model.measure)}
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className="border-b py-1.5 pr-3" style={{ borderColor: PAPER.ink }}>
                      {COPY.stage.when}
                    </th>
                    {model.series.map((s, i) => (
                      <th key={s.id} scope="col" className="border-b py-1.5 pr-3" style={{ borderColor: PAPER.ink }}>
                        {LETTERS[i]}. {s.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Array.from(new Set([...stops, axis.steps])).map((s) => (
                    <tr key={s}>
                      <th scope="row" className="border-b py-1.5 pr-3 font-semibold" style={{ borderColor: PAPER.rule }}>
                        {axis.name(s)}
                      </th>
                      {model.series.map((se) => (
                        <td key={se.id} className="border-b py-1.5 pr-3" style={{ ...TABULAR, borderColor: PAPER.rule }}>
                          {formatValue(model.kind, se.values[s])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </Paper>

        {/* The three questions, as cards */}
        <section aria-label={COPY.stage.calls}>
          <p className="text-[13px] font-bold uppercase tracking-wider" style={{ color: palette.muted, fontFamily: FONT.display }}>
            {COPY.stage.calls}
          </p>
          <ol className="mt-3 space-y-4">
            {calls.map((call, i) => (
              <li
                key={call.id}
                id={callDomId(setting.id, call.id)}
                tabIndex={-1}
                className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
                style={{
                  outlineColor: palette.signal,
                  borderRadius: RADIUS.paper,
                  scrollMarginBottom: 160,
                  ...(hinted === call.id ? { outline: `2px dashed ${palette.signal}`, outlineOffset: 5 } : null),
                }}
              >
                <CallCard call={call} index={i} palette={palette} onPick={onPick} onLock={onLock} />
              </li>
            ))}
          </ol>
        </section>
      </div>
    </Desk>
  );
}

/* The tablet ---------------------------------------------------------------- */

function Tablet({ palette, children }: { palette: ScenePalette; children: React.ReactNode }) {
  return (
    <div
      className="mx-auto w-full p-2 sm:p-3.5"
      style={{
        background: "linear-gradient(160deg, #2A2D35 0%, #0B0C10 60%)",
        borderRadius: 26,
        boxShadow: `${SHADOW.lifted}, inset 0 0 0 1px rgba(255,255,255,0.08)`,
      }}
    >
      <div
        className="relative overflow-hidden p-2.5 sm:p-4"
        style={{ background: palette.panel, borderRadius: 16, boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.05)" }}
      >
        {/* The front camera, in the bezel's top edge. */}
        <span aria-hidden className="absolute left-1/2 top-1 h-1 w-1 -translate-x-1/2 rounded-full" style={{ background: "#1C1F26" }} />
        {children}
      </div>
    </div>
  );
}

/* One line's numbers, on a labelled card that counts up --------------------- */

function ValueCard({ series: s, index: i, color, model, step, palette }: { series: Series; index: number; color: string; model: Model; step: number; palette: ScenePalette }) {
  const reached = s.reached !== undefined && s.reached !== null && step >= s.reached;
  return (
    <li className="rounded-xl p-3" style={{ background: palette.raised, border: `1px solid ${palette.line}`, borderTop: `3px solid ${color}` }}>
      <p className="flex items-start gap-2 text-[14px] font-semibold leading-snug" style={{ color: palette.text }}>
        <Swatch color={color} dash={DASHES[i]} letter={LETTERS[i]} palette={palette} />
        <span className="min-w-0">{s.label}</span>
      </p>
      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
        <CountUp
          value={s.values[step]}
          format={(v) => formatValue(model.kind, v)}
          className="text-[28px] font-bold leading-none"
          style={{ fontFamily: FONT.display, color: palette.text }}
        />
        {reached && (
          <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[13px] font-bold" style={{ background: palette.panel, color: palette.ok }}>
            <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
            {s.reachedLabel}: {model.axis.name(s.reached!)}
          </span>
        )}
      </p>
      {s.facts && s.facts.length > 0 && (
        <ul className="mt-2 space-y-0.5 text-[13px] leading-snug" style={{ color: palette.muted }}>
          {s.facts.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      )}
    </li>
  );
}

/** IBR isn't charted here on purpose: a card that sends you to the real calculator. */
function IbrCard({ palette }: { palette: ScenePalette }) {
  const t = COPY.stage.ibr;
  return (
    <li className="flex flex-col rounded-xl p-3" style={{ border: `2px dashed ${palette.line}` }}>
      <p className="flex flex-wrap items-baseline justify-between gap-x-2 text-[14px] font-semibold" style={{ color: palette.text }}>
        <span>{t.title}</span>
        <span className="text-[13px] font-semibold uppercase tracking-wide" style={{ color: palette.muted }}>
          {t.tag}
        </span>
      </p>
      <p className="mt-1 text-[14px] leading-snug" style={{ color: palette.muted }}>
        {t.body}
      </p>
      <a
        href={STUDENTAID_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-auto inline-flex min-h-11 items-center gap-1.5 self-start rounded-lg border px-3 py-2 text-[14px] font-semibold transition hover:-translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{ borderColor: palette.text, color: palette.text, outlineColor: palette.signal, marginTop: 10 }}
      >
        <ExternalLink className="h-4 w-4" aria-hidden />
        {t.link}
        <span className="sr-only"> {t.newTab}</span>
      </a>
    </li>
  );
}

/** A small key for one line: its dash, its color and its letter. */
function Swatch({ color, dash, letter, palette }: { color: string; dash: string; letter: string; palette: ScenePalette }) {
  return (
    <span className="mt-0.5 inline-flex shrink-0 items-center gap-1" aria-hidden>
      <svg width="28" height="12" viewBox="0 0 28 12">
        <line x1="1" y1="6" x2="27" y2="6" stroke={color} strokeWidth="3" strokeDasharray={dash || undefined} strokeLinecap="round" />
      </svg>
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[12px] font-bold" style={{ background: color, color: palette.bg }}>
        {letter}
      </span>
    </span>
  );
}

/* The jar (kids) -------------------------------------------------------------- */

function Jar({
  series: s,
  letter,
  value,
  goal,
  step,
  axis,
  palette,
}: {
  series: Series;
  letter: string;
  value: number;
  goal: { value: number; label: string };
  step: number;
  axis: Axis;
  palette: ScenePalette;
}) {
  // Inside of the glass, in px.
  const left = 20;
  const width = 76;
  const top = 48;
  const bottom = 168;
  const cap = goal.value * 1.2;
  const per = (bottom - top) / cap;
  const coins = Math.max(0, Math.min(Math.floor(value), Math.floor(cap)));
  const goalY = bottom - goal.value * per;
  const reached = s.reached !== undefined && s.reached !== null && step >= s.reached;
  const amount = formatValue("money", value);
  return (
    <div className="flex flex-col items-center">
      <svg width="156" height="180" viewBox="0 0 156 180" role="img" aria-label={COPY.stage.jar(s.label, amount, goal.label)}>
        {/* Shadow on the desk */}
        <ellipse cx="58" cy="173" rx="48" ry="5" fill="rgba(0,0,0,0.35)" />
        {/* Coins, one for each dollar, stacked a little loose */}
        {Array.from({ length: coins }, (_, k) => {
          const y = bottom - (k + 1) * per;
          const nudge = [0, 2, -1, 1, -2][k % 5];
          return (
            <g key={k}>
              <rect x={left + 6 + nudge} y={y} width={width - 12} height={Math.max(per - 0.8, 1.4)} rx={Math.min(per / 2, 3)} fill={COIN.face} stroke={COIN.edge} strokeWidth={0.8} />
              {per > 5 && <line x1={left + 12 + nudge} x2={left + width - 14 + nudge} y1={y + 1.4} y2={y + 1.4} stroke={COIN.shine} strokeWidth={0.8} opacity={0.8} />}
            </g>
          );
        })}
        {/* The glass */}
        <path
          d={`M30 26 h56 v4 q10 4 10 16 V158 q0 12 -12 12 H32 q-12 0 -12 -12 V46 q0 -12 10 -16 z`}
          fill="rgba(255,255,255,0.07)"
          stroke="rgba(255,255,255,0.6)"
          strokeWidth="2"
        />
        <path d="M27 52 V150" stroke="rgba(255,255,255,0.22)" strokeWidth="4" strokeLinecap="round" />
        {/* The lid */}
        <rect x="27" y="12" width="62" height="15" rx="3" fill="#3A3F4B" stroke="rgba(255,255,255,0.25)" />
        <line x1="31" x2="85" y1="16" y2="16" stroke="rgba(255,255,255,0.18)" />
        {/* The goal, marked on the glass */}
        <line x1={left - 4} x2={left + width + 4} y1={goalY} y2={goalY} stroke={palette.text} strokeWidth={2} strokeDasharray="5 4" />
        <text x={left + width + 8} y={goalY + 5} fontSize={14} fontWeight={700} fill={palette.text} style={TABULAR}>
          {formatTick("money", goal.value)}
        </text>
      </svg>
      <p className="mt-1 flex items-center gap-1.5 text-[14px] font-semibold" style={{ color: palette.text }}>
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[12px] font-bold" style={{ background: palette.text, color: palette.bg }} aria-hidden>
          {letter}
        </span>
        {s.label}
      </p>
      <div className="mt-1 flex h-9 items-center gap-2">
        <CountUp value={value} format={(v) => formatValue("money", v)} className="text-[26px] font-bold leading-none" style={{ fontFamily: FONT.display, color: palette.text }} />
        {reached && s.reachedLabel && <Stamp text={s.reachedLabel} tone="ok" surface="desk" palette={palette} size="sm" icon={<Check className="h-3.5 w-3.5" strokeWidth={3} />} label={`${s.reachedLabel}: ${axis.name(s.reached!)}`} />}
      </div>
    </div>
  );
}

/* The time slider -------------------------------------------------------------- */

function useWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null);
  const [w, setW] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => setW(Math.round(el.getBoundingClientRect().width) || fallback);
    set();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fallback]);
  return [ref, w] as const;
}

/** Year marks that fit: skip a label that would touch the one before it. */
function fitLabels(marks: number[], steps: number, width: number, text: (s: number) => string, charPx: number): Set<number> {
  const shown = new Set<number>();
  let lastRight = -Infinity;
  const sorted = [...marks].sort((a, b) => a - b);
  sorted.forEach((s, k) => {
    const w = text(s).length * charPx + 6;
    const cx = (s / steps) * width;
    const l = k === 0 ? cx : k === sorted.length - 1 ? cx - w : cx - w / 2;
    if (!text(s)) return;
    // Always keep the last mark; drop the one before it if they'd touch.
    if (l < lastRight + 6 && k !== sorted.length - 1) return;
    if (l < lastRight + 6) shown.delete(sorted[k - 1]);
    shown.add(s);
    lastRight = l + w;
  });
  return shown;
}

function TimeSlider({
  axis,
  step,
  stops,
  valueText,
  palette,
  onStep,
}: {
  axis: Axis;
  step: number;
  stops: number[];
  valueText: string;
  palette: ScenePalette;
  onStep: (s: number) => void;
}) {
  const [track, width] = useWidth<HTMLDivElement>(560);
  const inputId = useId();
  const pct = (s: number) => `${(s / axis.steps) * 100}%`;
  const ticks = axis.steps <= 40 ? Array.from({ length: axis.steps + 1 }, (_, s) => s) : stops;
  const marks = Array.from(new Set([...stops, axis.steps]));
  const shown = fitLabels(marks, axis.steps, width, axis.tick, 7.5);
  return (
    <div className="rounded-2xl border px-4 pb-4 pt-3 sm:px-6" style={{ background: palette.panel, borderColor: palette.line, boxShadow: SHADOW.rest }}>
      <label htmlFor={inputId} className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="text-[13px] font-bold uppercase tracking-wider" style={{ color: palette.muted, fontFamily: FONT.display }}>
          {COPY.stage.time}
        </span>
        <span className="text-[22px] font-bold leading-tight" style={{ ...TABULAR, color: palette.text, fontFamily: FONT.display }}>
          {axis.name(step)}
        </span>
      </label>

      {/* The slider: a groove with year marks and a knob. The real control is the range input over it. */}
      <div ref={track} className="relative mx-3.5 mt-2 h-11">
        <input
          id={inputId}
          type="range"
          min={0}
          max={axis.steps}
          step={1}
          value={step}
          onChange={(e) => onStep(Number(e.target.value))}
          aria-valuetext={valueText}
          className="peer absolute inset-y-0 -left-3.5 z-10 h-11 w-[calc(100%+1.75rem)] cursor-pointer opacity-0"
        />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 h-2.5 -translate-y-1/2 rounded-full" style={{ background: palette.bg, boxShadow: "inset 0 1px 3px rgba(0,0,0,0.7), 0 1px 0 rgba(255,255,255,0.06)" }} />
        <div aria-hidden className="pointer-events-none absolute left-0 top-1/2 h-2.5 -translate-y-1/2 rounded-full" style={{ width: pct(step), background: palette.signal }} />
        {ticks.map((s) => {
          const major = marks.includes(s);
          return (
            <span
              key={s}
              aria-hidden
              className="pointer-events-none absolute w-px"
              style={{ left: pct(s), top: "calc(50% + 8px)", height: major ? 9 : 4, background: major ? palette.text : palette.muted, opacity: major ? 0.8 : 0.6 }}
            />
          );
        })}
        <span
          aria-hidden
          className="pointer-events-none absolute top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-hover:scale-105"
          style={{
            left: pct(step),
            background: "linear-gradient(180deg, #F6F7FA 0%, #C4C8D1 100%)",
            boxShadow: SHADOW.rest,
            outlineColor: palette.signal,
          }}
        >
          <span className="absolute inset-0 m-auto flex h-3 w-2.5 justify-between">
            <span className="w-px" style={{ background: "#7A808E" }} />
            <span className="w-px" style={{ background: "#7A808E" }} />
            <span className="w-px" style={{ background: "#7A808E" }} />
          </span>
        </span>
      </div>
      {/* Year marks under the groove */}
      <div aria-hidden className="relative mx-3.5 h-5">
        {marks.map((s) =>
          shown.has(s) ? (
            <span
              key={s}
              className="absolute top-0 whitespace-nowrap text-[13px] font-semibold"
              style={{
                ...TABULAR,
                left: pct(s),
                transform: s === 0 ? "none" : s === axis.steps ? "translateX(-100%)" : "translateX(-50%)",
                color: s === step ? palette.text : palette.muted,
              }}
            >
              {axis.tick(s)}
            </span>
          ) : null
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5" role="group" aria-label={COPY.stage.jump}>
        <span className="mr-1 text-[13px] font-semibold" style={{ color: palette.muted }}>
          {COPY.stage.jump}:
        </span>
        {stops.map((s) => (
          <SceneButton key={s} palette={palette} active={step === s} aria-pressed={step === s} onClick={() => onStep(s)}>
            {s === 0 ? COPY.actions.toStart : short(axis.name(s))}
          </SceneButton>
        ))}
      </div>
    </div>
  );
}

/* A question card ---------------------------------------------------------------- */

function CallCard({
  call,
  index,
  onPick,
  onLock,
}: {
  call: CallView;
  index: number;
  palette: ScenePalette;
  onPick: (call: string, option: string) => void;
  onLock: (call: string) => void;
}) {
  return (
    <Paper as="div" style={call.status === "right" ? { boxShadow: `0 0 0 2px ${INK.ok}, ${SHADOW.lifted}` } : undefined}>
      <div className="px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[13px] font-bold uppercase tracking-wider" style={{ color: PAPER.faint, fontFamily: FONT.display }}>
            {index + 1}. {call.label}
          </p>
          <span className="flex flex-wrap items-center gap-2">
            {call.miss && (
              <span className="inline-flex items-center gap-1 text-[13px] font-semibold italic" style={{ color: INK.danger }}>
                <CircleAlert className="h-3.5 w-3.5" aria-hidden />
                {COPY.stage.missed}
              </span>
            )}
            {call.status === "right" && <Stamp text={COPY.stage.answered} tone="ok" size="sm" icon={<Check className="h-3.5 w-3.5" strokeWidth={3} />} label={COPY.stage.answered} />}
          </span>
        </div>
        <p className="mt-1 text-[16px] font-semibold leading-snug" style={{ color: PAPER.ink }}>
          {call.ask}
        </p>
        {call.status !== "open" ? (
          <p className="mt-2 flex items-start gap-1.5 text-[15px] italic leading-snug" style={{ color: INK.ok }}>
            <Check className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={3} aria-hidden />
            <span>{call.result}</span>
          </p>
        ) : call.locked ? (
          <p className="mt-2 flex items-center gap-1.5 text-[14px] font-semibold" style={{ color: PAPER.faint }}>
            <Lock className="h-4 w-4" aria-hidden />
            {call.locked}
          </p>
        ) : call.kind === "pick" ? (
          <div role="group" aria-label={call.ask} className="mt-2.5 flex flex-col gap-2">
            {call.options.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => onPick(call.id, o.id)}
                className="flex min-h-11 w-full items-center rounded-md border-2 px-3 py-2 text-left text-[15px] font-medium leading-snug transition duration-150 hover:-translate-y-px hover:bg-black/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{ borderColor: PAPER_EDGE, color: PAPER.ink, outlineColor: PAPER.ink }}
              >
                {o.label}
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-2.5">
            <button
              type="button"
              onClick={() => onLock(call.id)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-4 py-2 text-[15px] font-semibold transition duration-150 hover:-translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{ background: PAPER.ink, color: PAPER.sheet, outlineColor: PAPER.ink, boxShadow: SHADOW.rest }}
            >
              <Lock className="h-4 w-4" aria-hidden />
              {COPY.stage.lockIn}
            </button>
          </div>
        )}
      </div>
    </Paper>
  );
}

/* The chart ---------------------------------------------------------------------- */

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

function Chart({ model, step, colors, palette, title }: { model: Model; step: number; colors: string[]; palette: ScenePalette; title: string }) {
  // Drawn at its real width: one unit is one CSS pixel, so text sizes are true.
  const [box, W] = useWidth<HTMLDivElement>(560);
  const fs = W < 480 ? 13 : 14;
  const H = Math.round(Math.max(240, Math.min(400, W * 0.56)));
  const L = 52;
  const R = 14;
  const T = 18;
  const B = 30;

  const { axis, kind } = model;
  const all = [...model.series.flatMap((s) => s.values), ...(model.goals ?? []).map((g) => g.value)];
  const top = niceMax(Math.max(...all) * 1.05);
  const low = Math.min(0, ...all);
  const bottom = low < 0 ? -niceMax(-low * 1.05) : 0;
  const x = (s: number) => L + (s / axis.steps) * (W - L - R);
  const y = (v: number) => T + (1 - (v - bottom) / (top - bottom)) * (H - T - B);
  const yTicks = bottom < 0 ? [bottom, 0, top] : H >= 300 && kind !== "days" ? [0, top / 4, top / 2, (top * 3) / 4, top] : [0, top / 2, top];
  const xMarks = Array.from(new Set([0, ...axis.stops]));
  const xShown = fitLabels(xMarks, axis.steps, W - L - R, axis.tick, fs * 0.6);

  // Value labels at the current point, nudged apart so they never sit on top of each other.
  const gap = fs + 5;
  const labels = model.series
    .map((s, i) => ({ i, v: s.values[step], py: y(s.values[step]) }))
    .sort((a, b) => a.py - b.py);
  for (let k = 1; k < labels.length; k++) if (labels[k].py - labels[k - 1].py < gap) labels[k].py = labels[k - 1].py + gap;
  const px = x(step);
  const right = px < W - 100;

  return (
    <div ref={box} className="w-full">
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={COPY.stage.chart(model.measure, title)} style={TABULAR}>
        {/* Axes and grid */}
        {yTicks.map((v) => (
          <g key={`y${v}`}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={palette.line} strokeWidth={1} />
            <text x={L - 7} y={y(v) + fs / 3} textAnchor="end" fontSize={fs} fill={palette.muted}>
              {formatTick(kind, v)}
            </text>
          </g>
        ))}
        {xMarks.map((s) =>
          xShown.has(s) ? (
            <text key={`x${s}`} x={x(s)} y={H - 9} textAnchor={s === 0 ? "start" : s === axis.steps ? "end" : "middle"} fontSize={fs} fill={palette.muted}>
              {axis.tick(s)}
            </text>
          ) : null
        )}

        {/* Goals: a dashed flat line, with its words */}
        {model.goals?.map((g) => (
          <g key={g.label}>
            <line x1={L} x2={W - R} y1={y(g.value)} y2={y(g.value)} stroke={palette.text} strokeWidth={1.5} strokeDasharray="4 4" opacity={0.85} />
            <text x={L + 5} y={y(g.value) - 6} fontSize={fs} fontWeight={600} fill={palette.text} stroke={palette.panel} strokeWidth={3} paintOrder="stroke">
              {formatTick(kind, g.value)} {COPY.stage.goal.toLowerCase()}
            </text>
          </g>
        ))}

        {/* Dates on the timeline */}
        {model.markers?.map((mk) => (
          <line key={mk.label} x1={x(mk.step)} x2={x(mk.step)} y1={T} y2={H - B} stroke={palette.muted} strokeWidth={1.5} strokeDasharray="1 4" />
        ))}

        {/* "Now" */}
        <line x1={px} x2={px} y1={T} y2={H - B} stroke={palette.text} strokeWidth={1} opacity={0.4} />

        {/* The lines, drawn up to now */}
        {model.series.map((s, i) => {
          const pts = s.values.slice(0, step + 1).map((v, k) => `${x(k).toFixed(1)},${y(v).toFixed(1)}`);
          if (pts.length === 1) pts.push(pts[0]);
          return (
            <g key={s.id}>
              <polyline points={pts.join(" ")} fill="none" stroke={colors[i]} strokeWidth={3.5} strokeDasharray={DASHES[i] || undefined} strokeLinejoin="round" strokeLinecap="round" />
              <circle cx={px} cy={y(s.values[step])} r={5.5} fill={colors[i]} stroke={palette.panel} strokeWidth={2} />
            </g>
          );
        })}
        {labels.map((lb) => (
          <text
            key={lb.i}
            x={right ? px + 10 : px - 10}
            y={lb.py + fs / 3}
            textAnchor={right ? "start" : "end"}
            fontSize={fs}
            fontWeight={700}
            fill={colors[lb.i]}
            stroke={palette.panel}
            strokeWidth={4}
            paintOrder="stroke"
          >
            {LETTERS[lb.i]} {formatTick(kind, lb.v)}
          </text>
        ))}
      </svg>
    </div>
  );
}
