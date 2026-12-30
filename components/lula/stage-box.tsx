"use client";

// The box around a small 3D scene: drag to turn it, rest it off screen, hold it
// still for people who ask for less motion, and skip it where 3D can't run.

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

export interface StageProps {
  turn: React.RefObject<number>;
  still: boolean;
  awake: boolean;
}
const CALM = "(prefers-reduced-motion: reduce)";
const watchCalm = (f: () => void) => {
  const m = matchMedia(CALM);
  m.addEventListener("change", f);
  return () => m.removeEventListener("change", f);
};
let drawable: boolean | null = null;
/** Some school computers can't draw 3D. They still get the page and the controls. */
const canDraw = () => (drawable ??= !!document.createElement("canvas").getContext("webgl2"));
const never = () => () => {};
/** True once we know this browser can draw 3D. Null on the server, before anybody can tell. */
export const useCanDraw = () => useSyncExternalStore<boolean | null>(never, canDraw, () => null);
/** Somebody asked their device for less motion. */
export const useCalm = () => useSyncExternalStore(watchCalm, () => matchMedia(CALM).matches, () => false);

/** `onTap` hears a tap that isn't a drag. Give people a button that does the same thing. */
export function StageBox<P extends StageProps>({ label, scene: Scene, with: more, onTap }: { label: string; scene: React.ComponentType<P>; with: Omit<P, keyof StageProps>; onTap?: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const turn = useRef(0);
  const from = useRef<number | null>(null);
  const down = useRef(0);
  const [awake, setAwake] = useState(true);
  const still = useCalm();
  const ok = useCanDraw();
  useEffect(() => {
    const eye = new IntersectionObserver(([e]) => setAwake(e.isIntersecting));
    eye.observe(box.current!);
    return () => eye.disconnect();
  }, []);
  return (
    <div
      ref={box}
      role="img"
      aria-label={label}
      className="h-full w-full cursor-grab touch-pan-y active:cursor-grabbing"
      onPointerDown={(e) => {
        from.current = down.current = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (from.current === null) return;
        turn.current += (e.clientX - from.current) * 0.012;
        from.current = e.clientX;
      }}
      onPointerUp={(e) => {
        from.current = null;
        if (Math.abs(e.clientX - down.current) < 6) onTap?.();
      }}
      onPointerCancel={() => (from.current = null)}
    >
      {ok && <Scene {...(more as P)} turn={turn} still={still} awake={awake} />}
    </div>
  );
}
