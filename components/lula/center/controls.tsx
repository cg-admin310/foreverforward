"use client";

// Keys, the thumb stick, and dragging to look around. Shared by every world.

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FlightKeys } from "@/lib/lula/flight";

export interface Controls extends FlightKeys {
  /** Left/right and forward/back, -1 to 1. */
  x: number;
  y: number;
  /** Where the camera looks from. */
  yaw: number;
  /** Sprinting. */
  run: boolean;
  /** Space was pressed. Whoever moves you sets it back. */
  hop: boolean;
  /** A barrel roll, asked for: 1 right, -1 left. */
  roll: number;
  /** Set to send the player somewhere. */
  jump: { x: number; z: number; face: number; /** How high, when it's to a friend who's flying. */ up?: number; /** Going to a friend: it lights up. */ glow?: boolean } | null;
}
export const newControls = (): Controls => ({ x: 0, y: 0, yaw: Math.PI, run: false, hop: false, roll: 0, jump: null, fly: false, lift: 0 });

const MOVE: Record<string, [number, number]> = { w: [0, 1], arrowup: [0, 1], s: [0, -1], arrowdown: [0, -1], a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0] };

/** `act` runs on E. `more` handles any other key, pressed and let go. */
export function useKeys(controlsRef: React.RefObject<Controls>, frozen: boolean, act: () => void, more?: (key: string, down: boolean) => boolean | void) {
  const moreRef = useRef(more);
  // What E does changes with every gold ring you walk over. Keys you're holding have to survive that.
  const actRef = useRef(act);
  useEffect(() => {
    moreRef.current = more;
    actRef.current = act;
  });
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
      } else if (k === "e" && !e.repeat) actRef.current();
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
      // Whatever else was held is let go too.
      for (const k of [" ", "shift", "x", "f"]) moreRef.current?.(k, false);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, [controlsRef, frozen]);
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
        // All the way to the edge is a sprint.
        controlsRef.current.run = l > 1.02;
        setKnob({ x, y });
      }}
      onLostPointerCapture={() => {
        controlsRef.current.x = controlsRef.current.y = 0;
        controlsRef.current.run = false;
        setKnob({ x: 0, y: 0 });
      }}
    >
      <span className="absolute left-9 top-9 h-14 w-14 rounded-full bg-[var(--gold)]" style={{ transform: `translate(${knob.x * 40}px, ${knob.y * 40}px)` }} />
    </div>
  );
}

/**
 * Flying's keys and state. J or B starts and stops it, Space takes off
 * and climbs, Shift or X comes down. Touch the ground and it switches off.
 * With `parkour`, Space jumps first, and Shift on the ground is a sprint.
 */
export function useJet(controlsRef: React.RefObject<Controls>, can = true, parkour = false) {
  const [on, setOn] = useState(false);
  const set = useCallback(
    (v: boolean) => {
      controlsRef.current.fly = v;
      if (!v) controlsRef.current.lift = 0;
      setOn(v);
    },
    [controlsRef]
  );
  const key = (k: string, down: boolean): boolean => {
    if (!can) return false;
    const c = controlsRef.current;
    if (k === " ") {
      if (down && !c.fly) {
        if (parkour) c.hop = true;
        else set(true);
      }
      c.lift = down ? 1 : Math.min(0, c.lift);
      return true;
    }
    if (k === "shift" || k === "x") {
      c.lift = down ? (c.fly ? -1 : 0) : Math.max(0, c.lift);
      if (parkour && k === "shift") {
        c.run = down;
        return true;
      }
      return down && c.fly;
    }
    if (parkour && k === "q" && c.fly) {
      if (down) c.roll = -1;
      return true;
    }
    if ((k === "j" || k === "b") && down) {
      set(!c.fly);
      return true;
    }
    return false;
  };
  return { on, set, key };
}

/** Takes off and lands, with up and down while you're flying. */
export function JetButtons({ controls, jet, parkour }: { controls: React.RefObject<Controls>; jet: ReturnType<typeof useJet>; parkour?: boolean }) {
  const hold = (lift: 1 | -1) => ({
    onPointerDown: () => void (controls.current.lift = lift),
    onPointerUp: () => void (controls.current.lift = 0),
    onPointerLeave: () => void (controls.current.lift = 0),
    onPointerCancel: () => void (controls.current.lift = 0),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  const round = "flex h-14 w-14 touch-none items-center justify-center rounded-2xl bg-[var(--deep)] active:bg-white active:text-[var(--ink)]";
  return (
    <div className="flex flex-col items-end gap-2">
      {jet.on && (
        <>
          <button type="button" aria-label="Fly up. Hold to keep going" className={round} {...hold(1)}>
            <ChevronUp className="h-8 w-8" aria-hidden />
          </button>
          <button type="button" aria-label="Fly down. Hold to land" className={round} {...hold(-1)}>
            <ChevronDown className="h-8 w-8" aria-hidden />
          </button>
        </>
      )}
      {/* eslint-disable react-hooks/immutability -- the controls are read every frame, and changed in place */}
      {parkour && (
        <button type="button" className="hidden min-h-16 min-w-16 touch-none rounded-2xl bg-[var(--gold)] px-3 text-sm font-extrabold text-[var(--ink)] active:scale-95 [@media(pointer:coarse)]:block" onPointerDown={() => void (jet.on ? (controls.current.roll = controls.current.x < 0 ? -1 : 1) : (controls.current.hop = true))}>
          {jet.on ? "Roll" : "Jump"}
        </button>
      )}
      <button type="button" aria-pressed={jet.on} onClick={() => jet.set(!jet.on)} className={cn("min-h-14 rounded-2xl bg-[var(--deep)] px-4 text-sm font-extrabold", jet.on && "bg-white text-[var(--ink)]")}>
        {jet.on ? "Land" : "Fly"}
      </button>
    </div>
  );
}
