"use client";

// What every 3D job game shares: a window that rests off screen, a way to lay
// real buttons over things in the picture, and the steps along the top.

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { useCalm, useCanDraw } from "@/components/lula/stage-box";
import { cn } from "@/lib/utils";
import { Shine } from "./lands";

export interface StageProps {
  still: boolean;
  awake: boolean;
  onReady: () => void;
}
/** The timers and switches a game needs. `flat` is true when it should show its flat version. */
export function useToy() {
  const can = useCanDraw();
  const calm = useCalm();
  const boxRef = useRef<HTMLDivElement>(null);
  const [awake, setAwake] = useState(false);
  const [ready, setReady] = useState(false);
  const waits = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    if (!can) return;
    const eye = new IntersectionObserver(([e]) => setAwake(e.isIntersecting), { rootMargin: "300px" });
    eye.observe(boxRef.current!);
    return () => eye.disconnect();
  }, [can]);
  useEffect(() => () => waits.current.forEach(clearTimeout), []);
  const later = useCallback((ms: number, go: () => void) => void waits.current.push(setTimeout(go, ms)), []);
  const forget = useCallback(() => {
    waits.current.forEach(clearTimeout);
    waits.current = [];
  }, []);
  const onReady = useCallback(() => setReady(true), []);
  return { can, calm, awake, ready, boxRef, onReady, later, forget };
}

export function Steps({ names, at, done = false }: { names: string[]; at: number; done?: boolean }) {
  return (
    <ol className="toy-steps" aria-hidden>
      {names.map((s, i) => (
        <li key={s} data-is={done || i < at ? "done" : i === at ? "now" : "next"}>
          {s}
        </li>
      ))}
    </ol>
  );
}
/** What's going on, in words, with the next button beside it. */
export function Line({ children, go, onGo, tall }: { children: React.ReactNode; go?: string | false; onGo?: () => void; tall?: boolean }) {
  return (
    <div className={cn("toy-line", tall && "is-tall")}>
      <p aria-live="polite">{children}</p>
      {go && (
        <button type="button" className="little-btn little-btn-plain" onClick={onGo}>
          {go}
        </button>
      )}
    </div>
  );
}

export function ToyCanvas({ awake, onReady, children }: Omit<StageProps, "still"> & { children: React.ReactNode }) {
  return (
    <Canvas flat dpr={[1, 1.75]} frameloop={awake ? "always" : "never"} camera={{ fov: 30, near: 0.5, far: 60 }} gl={{ alpha: true }} className="!absolute inset-0" aria-hidden>
      <Shine />
      <Suspense fallback={null}>
        {children}
        <Ready tell={onReady} />
      </Suspense>
    </Canvas>
  );
}
function Ready({ tell }: { tell: () => void }) {
  useEffect(() => tell(), [tell]);
  return null;
}

/** Puts the camera far enough back to fit `wide` by `tall`, whatever shape the window is. */
export function frame(camera: THREE.Camera, size: { width: number; height: number }, wide: number, tall: number, up = 0, lift = 0.12) {
  const cam = camera as THREE.PerspectiveCamera;
  const half = Math.tan((cam.fov * Math.PI) / 360);
  const D = Math.max(wide / 2 / (half * (size.width / size.height)), tall / 2 / half);
  cam.position.set(0, up + D * lift, D);
  cam.lookAt(0, up, 0);
}
const spot = new THREE.Vector3();
/** Lays a real button over a place in the picture. */
export function pin(el: HTMLElement | null, at: [number, number, number], camera: THREE.Camera, size: { width: number; height: number }, wide: number, tall = wide) {
  if (!el) return;
  spot.set(...at).project(camera);
  el.style.width = `${wide}px`;
  el.style.height = `${tall}px`;
  el.style.transform = `translate(${((spot.x + 1) / 2) * size.width - wide / 2}px, ${((1 - spot.y) / 2) * size.height - tall / 2}px)`;
}
/** How many screen pixels one unit is, at the middle of the picture. */
export const perUnit = (camera: THREE.Camera, size: { height: number }) => size.height / (2 * camera.position.length() * Math.tan((15 * Math.PI) / 180));
/** 0 to 1, slow at both ends. */
export const ease = (x: number) => THREE.MathUtils.smootherstep(x, 0, 1);
