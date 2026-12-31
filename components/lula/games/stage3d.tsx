"use client";

// What the three.js games share: one drawing loop, held keys, and a thumb stick you can put down anywhere.

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export interface Stage {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** How much farther back the camera sits on a narrow screen. `wide` is the shape of screen that needs no help. */
  back: (wide?: number) => number;
  stop: () => void;
}

/** Starts drawing on a canvas. `frame` runs before every picture, with the seconds since the last one. */
export function stage(canvas: HTMLCanvasElement, look: { sky: string; fog?: [near: number, far: number]; fov?: number }, frame: (dt: number, t: number) => void): Stage {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(look.sky);
  if (look.fog) scene.fog = new THREE.Fog(look.sky, ...look.fog);
  const camera = new THREE.PerspectiveCamera(look.fov ?? 50, 1, 0.1, 400);
  let [raf, last, t, w, h] = [0, performance.now(), 0, 0, 0];
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    const [cw, ch] = [canvas.clientWidth, canvas.clientHeight];
    if (cw !== w || ch !== h) {
      [w, h] = [cw, ch];
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    }
    frame(dt, t);
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);
  return {
    scene,
    camera,
    back: (wide = 1.25) => Math.max(1, wide / camera.aspect),
    stop: () => {
      cancelAnimationFrame(raf);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        for (const x of [m.material].flat()) x?.dispose();
      });
      renderer.dispose();
    },
  };
}

/** A sky full of far-off stars. */
export function stars(n = 500, far = 120) {
  const at = new Float32Array(n * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) v.randomDirection().multiplyScalar(far).toArray(at, i * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(at, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color: "#FFFFFF", size: 0.7, fog: false, transparent: true, opacity: 0.8 }));
}

/** The keys held down right now, by `KeyboardEvent.key` in lower case. Arrows and space don't scroll the page. */
export function heldKeys(onPress?: (key: string) => void) {
  const held = new Set<string>();
  const down = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (k.startsWith("arrow") || k === " ") e.preventDefault();
    if (!e.repeat) onPress?.(k);
    held.add(k);
  };
  const up = (e: KeyboardEvent) => held.delete(e.key.toLowerCase());
  const clear = () => held.clear();
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  window.addEventListener("blur", clear);
  return {
    held,
    /** -1, 0 or 1 across and down, from the arrows or WASD. */
    arrows: (): [number, number] => [
      (held.has("arrowright") || held.has("d") ? 1 : 0) - (held.has("arrowleft") || held.has("a") ? 1 : 0),
      (held.has("arrowdown") || held.has("s") ? 1 : 0) - (held.has("arrowup") || held.has("w") ? 1 : 0),
    ],
    stop: () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    },
  };
}

const REACH = 56;
/** Put a thumb down anywhere and drag: `vec` holds how far, from -1 to 1 each way. Spread the handlers on the play area. */
export function useStick() {
  const vec = useRef<[number, number]>([0, 0]);
  const [from, setFrom] = useState<[number, number] | null>(null);
  const start = useRef<[number, number, number] | null>(null);
  const knob = useRef<HTMLSpanElement>(null);
  const let_go = () => {
    start.current = null;
    vec.current[0] = vec.current[1] = 0;
    setFrom(null);
  };
  useEffect(() => let_go, []);
  const on = {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (start.current) return;
      const box = e.currentTarget.getBoundingClientRect();
      start.current = [e.clientX, e.clientY, e.pointerId];
      e.currentTarget.setPointerCapture(e.pointerId);
      setFrom([e.clientX - box.left, e.clientY - box.top]);
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      const s = start.current;
      if (!s || s[2] !== e.pointerId) return;
      let [x, y] = [(e.clientX - s[0]) / REACH, (e.clientY - s[1]) / REACH];
      const far = Math.hypot(x, y);
      if (far > 1) [x, y] = [x / far, y / far];
      vec.current[0] = x;
      vec.current[1] = y;
      if (knob.current) knob.current.style.transform = `translate(${x * REACH}px, ${y * REACH}px)`;
    },
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => start.current?.[2] === e.pointerId && let_go(),
    onPointerCancel: let_go,
  };
  const ring = from && (
    <span aria-hidden className="pointer-events-none absolute z-10 -ml-14 -mt-14 flex h-28 w-28 items-center justify-center rounded-full border-4 border-white/40 bg-white/10" style={{ left: from[0], top: from[1] }}>
      <span ref={knob} className="h-12 w-12 rounded-full bg-white/80" />
    </span>
  );
  return { on, ring, vec };
}
