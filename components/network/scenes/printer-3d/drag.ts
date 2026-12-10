"use client";

// Dragging something in a 3D scene without the camera turning underneath it.
//
// Spread the returned handlers on the mesh to drag. Pressing it captures the
// pointer and pauses the stage's orbit controls; the drag ends on the window,
// so letting go outside the canvas (or a cancelled touch) still hands the
// camera back. While it lasts, the stage's drag lock holds the page still, so
// a finger drag moves the thing instead of scrolling. Movement under a few pixels isn't reported, so a tap stays a
// tap: handle taps with the mesh's own onClick and `e.delta`.

import { useEffect, useRef } from "react";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import { useStageDragLock } from "../stage-3d";

/** How far, in pixels, a pointer can wander and still be a tap. */
const TAP_SLOP = 5;

interface DragOptions {
  /** When true, pressing does nothing and the camera turns as usual. */
  disabled?: boolean;
  /** The press, before any movement: a good moment to note where it was grabbed. */
  onStart?: (e: ThreeEvent<PointerEvent>) => void;
  /** Every move once the pointer has left the tap slop. `e.ray` is the pointer's ray. */
  onDrag: (e: ThreeEvent<PointerEvent>) => void;
  /** The release. `dragged` is false when it never left the tap slop. */
  onEnd?: (dragged: boolean) => void;
}

interface ActiveDrag {
  id: number;
  x: number;
  y: number;
  moved: boolean;
  cancel: () => void;
}

export function useStageDrag(options: DragOptions) {
  const controls = useThree((s) => s.controls);
  // The controls are switched off and on through a ref, never during render.
  const camera = useRef<{ enabled: boolean } | null>(null);
  const state = useRef<{ drag: ActiveDrag | null }>({ drag: null });
  const latest = useRef(options);
  const pageLock = useStageDragLock();
  const lockRef = useRef(pageLock);

  useEffect(() => {
    latest.current = options;
    lockRef.current = pageLock;
  });

  useEffect(() => {
    camera.current = controls as unknown as { enabled: boolean } | null;
    return () => {
      camera.current = null;
    };
  }, [controls]);

  // If the handle goes away mid-drag, let go quietly and free the camera.
  useEffect(() => {
    const held = state.current;
    return () => held.drag?.cancel();
  }, []);

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    const held = state.current;
    if (latest.current.disabled || held.drag) return;
    e.stopPropagation();
    (e.target as Element).setPointerCapture(e.pointerId);
    const lock = camera.current;
    if (lock) lock.enabled = false;
    const hold = lockRef.current;
    hold(true);

    const finish = (quiet: boolean) => {
      const drag = held.drag;
      if (!drag) return;
      held.drag = null;
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("blur", release);
      if (lock) lock.enabled = true;
      hold(false);
      if (!quiet) latest.current.onEnd?.(drag.moved);
    };
    const release = () => finish(false);

    held.drag = {
      id: e.pointerId,
      x: e.nativeEvent.clientX,
      y: e.nativeEvent.clientY,
      moved: false,
      cancel: () => finish(true),
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", release);
    latest.current.onStart?.(e);
  };

  const onPointerMove = (e: ThreeEvent<PointerEvent>) => {
    const drag = state.current.drag;
    if (!drag || drag.id !== e.pointerId) return;
    e.stopPropagation();
    if (!drag.moved) {
      if (Math.hypot(e.nativeEvent.clientX - drag.x, e.nativeEvent.clientY - drag.y) < TAP_SLOP) return;
      drag.moved = true;
    }
    latest.current.onDrag(e);
  };

  return { onPointerDown, onPointerMove };
}
