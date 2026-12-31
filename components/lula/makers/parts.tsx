"use client";

// Pieces every machine shares.

import { useEffect, useRef } from "react";

export interface MachineProps {
  /** It worked. Safe to call more than once. */
  onWin: () => void;
}

/** Runs every frame while `on`, with the seconds since the last one. */
export function useTick(on: boolean, step: (dt: number) => void) {
  const latest = useRef(step);
  useEffect(() => {
    latest.current = step;
  });
  useEffect(() => {
    if (!on) return;
    let last = 0;
    let id = requestAnimationFrame(function frame(now) {
      latest.current(last ? Math.min((now - last) / 1000, 0.05) : 0);
      last = now;
      id = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(id);
  }, [on]);
}

export function Dial({ name, value, show, min, max, step = 1, onChange, disabled }: { name: string; value: number; show: string; min: number; max: number; step?: number; onChange: (n: number) => void; disabled?: boolean }) {
  return (
    <label className="block text-lg font-bold">
      <span className="flex items-baseline justify-between gap-4">
        {name} <span className="whitespace-nowrap text-2xl tabular-nums text-[var(--gold)]">{show}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} disabled={disabled} aria-valuetext={show} onChange={(e) => onChange(Number(e.target.value))} className="h-11 w-full accent-[#ffb92e] disabled:opacity-40" />
    </label>
  );
}
/** What the machine is telling you. Read out when it changes. */
export const Says = ({ children }: { children: React.ReactNode }) => (
  <p aria-live="polite" className="min-h-14 text-lg font-bold leading-snug">
    {children}
  </p>
);
export const Bench = ({ children }: { children: React.ReactNode }) => <div className="space-y-5 bg-[var(--panel)] p-4 sm:p-6">{children}</div>;
export const key = "flex min-h-12 items-center justify-center gap-2 bg-[var(--deep)] px-4 font-bold hover:brightness-150 disabled:opacity-40 aria-pressed:bg-[var(--gold)] aria-pressed:text-[var(--ink)]";
