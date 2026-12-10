"use client";

// The shared look for the flat-only labs (Read It, Real or Not, Say It, Side
// by Side, Fast Forward, The Month): real objects on a desk under a lamp.
// See docs/ART_DIRECTION.md and _drafts/LAB-POLISH.md.
//
//   <Desk palette={palette}>                     the lit stage
//     <Paper letterhead={...} edge>...</Paper>   a sheet of paper on it
//     <PhoneFrame palette={palette} header={...}>...</PhoneFrame>
//     <Stamp tone="ok" text="Fixed" />           a mark that lands
//     <CountUp value={1240} format={money} />    a number that counts up
//   </Desk>
//
// Colors: the desk follows the course palette. Paper and ink (PAPER) are the
// same in every theme, as a printed page is; INK.ok and INK.danger are the
// palette's ok and danger, darkened so they read on paper. Motion stays under
// 400ms, ease-out, never blocks input, and shows end states only when the
// learner asks for reduced motion. CSS and inline SVG only.
//
// Builders: import from here; ask the lead before adding to this file.

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ScenePalette } from "./theme";

/* Tokens ------------------------------------------------------------------ */

/** Paper and ink: fixed, like a printed page. */
export const PAPER = {
  sheet: "#FBFAF6",
  /** A second sheet peeking out behind, a shade darker. */
  under: "#EFECE3",
  ink: "#1F2433",
  faint: "#5B6175",
  rule: "#E2DFD5",
} as const;

/** Right and wrong in pen ink, readable on paper. Always pair with a word or an icon. */
export const INK = {
  ok: "#1F7A45",
  danger: "#B3261E",
} as const;

/** Soft, layered shadows for objects resting on (or lifted off) the desk. */
export const SHADOW = {
  /** Lying flat on the desk: a sheet, a card. */
  rest: "0 1px 1px rgba(0,0,0,0.18), 0 2px 4px rgba(0,0,0,0.16), 0 8px 18px rgba(0,0,0,0.22)",
  /** Slightly lifted: the sheet you're reading, a phone. */
  lifted: "0 1px 2px rgba(0,0,0,0.2), 0 6px 12px rgba(0,0,0,0.2), 0 18px 40px rgba(0,0,0,0.32)",
  /** Picked up: hover or focus on a card you can move. */
  raised: "0 2px 4px rgba(0,0,0,0.2), 0 12px 24px rgba(0,0,0,0.24), 0 28px 60px rgba(0,0,0,0.36)",
} as const;

/** Corner radii, in px. Paper is nearly square; devices are round. */
export const RADIUS = { paper: 3, card: 10, phone: 40, screen: 30 } as const;

/** The course display face (headings, object titles) and the site text face (body). */
export const FONT = {
  display: "var(--font-ff-display), var(--font-public-sans), sans-serif",
  text: "var(--font-public-sans), system-ui, sans-serif",
} as const;

/** Tabular figures, for money and counts. */
export const TABULAR: React.CSSProperties = { fontVariantNumeric: "tabular-nums" };

/** The one easing for flat-lab motion. */
export const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";

/** `#RRGGBB` plus an alpha from 0 to 1, as `#RRGGBBAA`. */
export function withAlpha(hex: string, alpha: number): string {
  const a = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, "0");
  return /^#[0-9a-f]{6}$/i.test(hex) ? `${hex}${a}` : hex;
}

/* Reduced motion ---------------------------------------------------------- */

const MOTION_QUERY = "(prefers-reduced-motion: reduce)";
function subscribeMotion(callback: () => void) {
  const mq = window.matchMedia(MOTION_QUERY);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

/** True when the learner asks for less motion. False on the server. Live: follows the setting. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(MOTION_QUERY).matches,
    () => false
  );
}

/* Desk -------------------------------------------------------------------- */

/**
 * The lit stage: the course's stage color with a warm pool of lamplight from
 * the top center, fading to dark at the edges. Put objects inside it. It's a
 * size container, so children can use `@lg:` / `@3xl:` container variants.
 */
export function Desk({
  palette,
  className,
  style,
  children,
}: {
  palette: ScenePalette;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`@container relative isolate px-3 py-5 sm:px-6 sm:py-8 ${className ?? ""}`}
      style={{
        background: [
          `radial-gradient(ellipse 70% 55% at 50% 0%, ${withAlpha(palette.signal, 0.16)}, ${withAlpha(palette.signal, 0.05)} 55%, transparent 80%)`,
          `radial-gradient(ellipse 120% 90% at 50% 35%, transparent 55%, rgba(0,0,0,0.38) 100%)`,
          palette.bg,
        ].join(", "),
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/* Paper ------------------------------------------------------------------- */

/**
 * A sheet of paper lying on the desk. `letterhead` sits in a strip across the
 * top above a fine rule; `edge` shows a second sheet behind (for long
 * documents). Renders an <article> labelled `label` unless `as` says otherwise.
 */
export function Paper({
  letterhead,
  edge = false,
  label,
  as: Tag = "article",
  className,
  style,
  children,
}: {
  letterhead?: React.ReactNode;
  edge?: boolean;
  label?: string;
  as?: "article" | "div" | "section";
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  return (
    <div className={`relative ${className ?? ""}`}>
      {edge && (
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background: PAPER.under,
            borderRadius: RADIUS.paper,
            boxShadow: SHADOW.rest,
            transform: "translate(6px, 7px) rotate(0.6deg)",
          }}
        />
      )}
      <Tag
        aria-label={label}
        className="relative"
        style={{
          background: `linear-gradient(180deg, #FFFFFF 0%, ${PAPER.sheet} 40%, ${PAPER.sheet} 100%)`,
          color: PAPER.ink,
          borderRadius: RADIUS.paper,
          boxShadow: SHADOW.lifted,
          fontFamily: FONT.text,
          ...style,
        }}
      >
        {letterhead && (
          <header className="px-4 pb-3 pt-4 sm:px-8 sm:pt-6" style={{ borderBottom: `1px solid ${PAPER.rule}` }}>
            {letterhead}
          </header>
        )}
        {children}
      </Tag>
    </div>
  );
}

/* PhoneFrame -------------------------------------------------------------- */

/**
 * A phone lying on the desk: black bezel, status bar (time, signal, battery)
 * and an app header slot. The screen is light by default (`screen` to change).
 * Max 380px wide; it shrinks to fit a phone.
 */
export function PhoneFrame({
  header,
  time = "9:41",
  screen = "#FFFFFF",
  label,
  className,
  children,
}: {
  header?: React.ReactNode;
  time?: string;
  screen?: string;
  label?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const dark = screen.toLowerCase() !== "#ffffff" && /^#[0-3]/.test(screen);
  const bar = dark ? "#F5F7FC" : "#111318";
  return (
    <div
      role={label ? "group" : undefined}
      aria-label={label}
      className={`mx-auto w-full max-w-[380px] p-2.5 ${className ?? ""}`}
      style={{
        background: "linear-gradient(160deg, #2A2D35 0%, #0B0C10 60%)",
        borderRadius: RADIUS.phone,
        boxShadow: `${SHADOW.lifted}, inset 0 0 0 1px rgba(255,255,255,0.08)`,
      }}
    >
      <div className="overflow-hidden" style={{ background: screen, borderRadius: RADIUS.screen, color: bar }}>
        <div className="flex items-center justify-between px-6 pb-1 pt-2.5 text-[12px] font-semibold" style={TABULAR} aria-hidden>
          <span>{time}</span>
          <span className="h-5 w-20 rounded-full" style={{ background: "#0B0C10" }} />
          <span className="flex items-center gap-1">
            <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor">
              <rect x="0" y="7" width="3" height="4" rx="0.8" />
              <rect x="4.5" y="5" width="3" height="6" rx="0.8" />
              <rect x="9" y="2.5" width="3" height="8.5" rx="0.8" />
              <rect x="13.5" y="0" width="3" height="11" rx="0.8" />
            </svg>
            <svg width="24" height="11" viewBox="0 0 24 11" fill="none" stroke="currentColor">
              <rect x="0.5" y="0.5" width="20" height="10" rx="2.5" opacity="0.5" />
              <rect x="2" y="2" width="15" height="7" rx="1.3" fill="currentColor" stroke="none" />
              <path d="M22.5 4v3" strokeLinecap="round" opacity="0.5" />
            </svg>
          </span>
        </div>
        {header && <div style={{ borderBottom: `1px solid ${dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)"}` }}>{header}</div>}
        {children}
      </div>
    </div>
  );
}

/* Stamp ------------------------------------------------------------------- */

export type StampTone = "ok" | "danger" | "ink" | "signal";

/**
 * An inked rubber stamp: a word in a double-ruled box, tilted, that lands
 * (scales down and fades in, under 400ms) when it first appears. End state
 * only with reduced motion. `surface` picks ink for paper or palette colors
 * for the dark desk ("signal" needs a palette). Decorative by default; pass
 * `label` if the stamp is the only place its word is said.
 */
export function Stamp({
  text,
  tone = "ink",
  surface = "paper",
  palette,
  icon,
  tilt = -8,
  size = "md",
  label,
  className,
}: {
  text: string;
  tone?: StampTone;
  surface?: "paper" | "desk";
  palette?: ScenePalette;
  icon?: React.ReactNode;
  tilt?: number;
  size?: "sm" | "md" | "lg";
  label?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof el.animate !== "function" || window.matchMedia(MOTION_QUERY).matches) return;
    el.animate(
      [
        { transform: `rotate(${tilt}deg) scale(1.6)`, opacity: 0 },
        { transform: `rotate(${tilt}deg) scale(1)`, opacity: 1 },
      ],
      { duration: 320, easing: EASE_OUT }
    );
    // Lands once, when it first appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const color =
    tone === "signal"
      ? (palette?.signal ?? PAPER.ink)
      : surface === "desk" && palette
        ? tone === "ok"
          ? palette.ok
          : tone === "danger"
            ? palette.danger
            : palette.text
        : tone === "ok"
          ? INK.ok
          : tone === "danger"
            ? INK.danger
            : PAPER.ink;
  const sizing = size === "sm" ? "px-1.5 py-0.5 text-[12px]" : size === "lg" ? "px-3 py-1.5 text-2xl" : "px-2 py-1 text-[15px]";
  return (
    <span
      ref={ref}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`pointer-events-none inline-flex select-none items-center gap-1 whitespace-nowrap font-bold uppercase leading-none tracking-wider ${sizing} ${className ?? ""}`}
      style={{
        color,
        fontFamily: FONT.display,
        border: `2px solid ${color}`,
        outline: `1px solid ${color}`,
        outlineOffset: 2,
        borderRadius: 4,
        transform: `rotate(${tilt}deg)`,
        opacity: 0.9,
        mixBlendMode: surface === "paper" ? "multiply" : undefined,
      }}
    >
      {icon}
      {text}
    </span>
  );
}

/* CountUp ----------------------------------------------------------------- */

/**
 * A number that counts from where it was to `value` (from `from` on first
 * show) in `duration` ms (max 400), ease-out, with tabular figures. Jumps
 * straight to the value with reduced motion. The accessible text is always
 * the final value.
 */
export function CountUp({
  value,
  from,
  format = (n) => Math.round(n).toLocaleString("en-US"),
  duration = 400,
  className,
  style,
}: {
  value: number;
  from?: number;
  format?: (n: number) => string;
  duration?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const still = useReducedMotion();
  // The number on screen while it moves; null when it's at rest on `value`.
  const [moving, setMoving] = useState<number | null>(from ?? null);
  const at = useRef(from ?? value);
  useEffect(() => {
    const start = at.current;
    if (still || start === value) {
      at.current = value;
      return;
    }
    const ms = Math.min(400, Math.max(1, duration));
    const t0 = performance.now();
    let raf = requestAnimationFrame(function step(t: number) {
      const k = Math.min(1, (t - t0) / ms);
      const n = start + (value - start) * (1 - Math.pow(1 - k, 3));
      at.current = n;
      setMoving(k < 1 ? n : null);
      if (k < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [value, still, duration]);
  const shown = still ? value : (moving ?? value);
  return (
    <span className={className} style={{ ...TABULAR, ...style }}>
      <span aria-hidden>{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}
