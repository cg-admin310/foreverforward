"use client";

// Keys, the thumb stick, and dragging to look around. Shared by every world.

import { useEffect, useRef, useState } from "react";
import type { Controls } from "./scene";

const MOVE: Record<string, [number, number]> = { w: [0, 1], arrowup: [0, 1], s: [0, -1], arrowdown: [0, -1], a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0] };

/** `act` runs on E. `more` handles any other key, pressed and let go. */
export function useKeys(controlsRef: React.RefObject<Controls>, frozen: boolean, act: () => void, more?: (key: string, down: boolean) => boolean | void) {
  const moreRef = useRef(more);
  useEffect(() => void (moreRef.current = more));
  useEffect(() => {
    const c = controlsRef.current;
    c.x = c.y = 0;
    if (frozen) return;
    const held = new Set<string>();
    const apply = () => {
      c.x = c.y = 0;
      for (const k of held) {
        c.x += MOVE[k][0];
        c.y += MOVE[k][1];
      }
    };
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target instanceof Element && e.target.closest("input,select,textarea"))) return;
      const k = e.key.toLowerCase();
      if (MOVE[k]) {
        e.preventDefault();
        held.add(k);
        apply();
      } else if (k === "e" && !e.repeat) act();
      else if (moreRef.current?.(k, true)) e.preventDefault();
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (held.delete(k)) apply();
      else moreRef.current?.(k, false);
    };
    const clear = () => {
      held.clear();
      apply();
      moreRef.current?.(" ", false);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, [controlsRef, frozen, act]);
}

export function lookAround(e: React.PointerEvent<HTMLElement>, controls: React.RefObject<Controls>) {
  const id = e.pointerId;
  const el = e.currentTarget;
  el.setPointerCapture(id);
  let x = e.clientX;
  const move = (m: PointerEvent) => {
    if (m.pointerId !== id) return;
    controls.current.yaw -= (m.clientX - x) * 0.006;
    x = m.clientX;
  };
  const up = (m: PointerEvent) => {
    if (m.pointerId !== id) return;
    el.removeEventListener("pointermove", move);
    el.removeEventListener("pointerup", up);
    el.removeEventListener("pointercancel", up);
  };
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
}

/** Only shows on touch screens. */
export function Stick({ controlsRef }: { controlsRef: React.RefObject<Controls> }) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  return (
    <div
      aria-hidden
      className="absolute bottom-5 left-5 z-10 hidden h-32 w-32 touch-none rounded-full bg-[#0A1533]/60 [@media(pointer:coarse)]:block"
      onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
      onPointerMove={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const b = e.currentTarget.getBoundingClientRect();
        let [x, y] = [(e.clientX - b.left - 64) / 46, (e.clientY - b.top - 64) / 46];
        const l = Math.hypot(x, y);
        if (l > 1) [x, y] = [x / l, y / l];
        controlsRef.current.x = x;
        controlsRef.current.y = -y;
        setKnob({ x, y });
      }}
      onLostPointerCapture={() => {
        controlsRef.current.x = controlsRef.current.y = 0;
        setKnob({ x: 0, y: 0 });
      }}
    >
      <span className="absolute left-9 top-9 h-14 w-14 rounded-full bg-[var(--gold)]" style={{ transform: `translate(${knob.x * 40}px, ${knob.y * 40}px)` }} />
    </div>
  );
}
