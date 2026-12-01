"use client";

// The 3D stage every scene draws on. Only imported by the 3D views, which are
// loaded on demand, so three.js never reaches pages that don't show a scene.
//
// Labels are plain DOM in one overlay above the canvas, moved every frame to
// follow their 3D anchor. (One React tree, no per-label roots.)

import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { StageQualityOverride, type StageQuality } from "./quality";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls, PerformanceMonitor } from "@react-three/drei";
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import type { ScenePalette } from "./theme";

/**
 * How much finishing a device gets (see quality.ts). Starts from what the
 * device reports, then steps down on its own if frames drop.
 */
type Quality = StageQuality;

function startingQuality(): Quality {
  if (typeof navigator === "undefined") return "medium";
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;
  const phone = window.matchMedia("(pointer: coarse)").matches && Math.min(window.innerWidth, window.innerHeight) < 600;
  if (memory <= 2 || cores <= 2) return "low";
  if (phone || memory <= 4 || cores <= 4) return "medium";
  return "high";
}

/** The finishing pass every scene shares. */
function Finish({ quality, palette }: { quality: Quality; palette: ScenePalette }) {
  if (quality === "low") return null;
  const effects: React.ReactElement[] = [];
  if (quality === "high") {
    effects.push(
      <N8AO key="ao" halfRes aoRadius={0.9} distanceFalloff={0.9} intensity={2.4} quality="medium" color={palette.bg} />
    );
  }
  // Screens, status lights and signals are drawn brighter than anything lit,
  // so only they bloom.
  effects.push(<Bloom key="bloom" mipmapBlur luminanceThreshold={0.9} luminanceSmoothing={0.1} intensity={0.85} radius={0.65} />);
  effects.push(<ToneMapping key="tone" mode={ToneMappingMode.NEUTRAL} />);
  effects.push(<Vignette key="vignette" offset={0.32} darkness={0.5} />);
  effects.push(<SMAA key="smaa" />);
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      {effects}
    </EffectComposer>
  );
}

/** A circle of soft alpha: solid in the middle, gone at the rim. */
function useRadialFade(inner: number): THREE.DataTexture {
  const tex = useMemo(() => {
    const n = 128;
    const data = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const dx = (x + 0.5) / n - 0.5;
        const dy = (y + 0.5) / n - 0.5;
        const r = Math.sqrt(dx * dx + dy * dy) * 2;
        const t = Math.min(1, Math.max(0, (r - inner) / (1 - inner)));
        const a = Math.round(255 * (1 - t * t * (3 - 2 * t)));
        const i = (y * n + x) * 4;
        data[i] = data[i + 1] = data[i + 2] = a;
        data[i + 3] = 255;
      }
    }
    const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  }, [inner]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

/**
 * The floor every scene stands on: lit and shadowed like a surface, fading
 * into the stage at its edge so there's no rim or horizon line.
 */
export function StageFloor({
  radius = 14,
  color,
  y = 0,
  solid = 0.45,
}: {
  radius?: number;
  color: string;
  y?: number;
  /** Fraction of the radius that stays fully solid before the fade starts. */
  solid?: number;
}) {
  const fade = useRadialFade(solid);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} renderOrder={-1}>
      <circleGeometry args={[radius, 96]} />
      <meshStandardMaterial color={color} roughness={0.88} metalness={0.05} alphaMap={fade} transparent />
    </mesh>
  );
}

export interface SceneLabel {
  id: string;
  position: [number, number, number] | number[];
  content: React.ReactNode;
}

function LabelProjector({
  labels,
  overlay,
}: {
  labels: SceneLabel[];
  overlay: React.RefObject<HTMLDivElement | null>;
}) {
  const { camera, size } = useThree();
  const latest = useRef(labels);
  const v = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => {
    latest.current = labels;
  }, [labels]);

  useFrame(() => {
    const root = overlay.current;
    if (!root) return;
    const byId = new Map(latest.current.map((l) => [l.id, l.position]));
    for (const child of Array.from(root.children) as HTMLElement[]) {
      const pos = byId.get(child.dataset.label ?? "");
      if (!pos) continue;
      v.set(pos[0], pos[1], pos[2]).project(camera);
      const x = (v.x * 0.5 + 0.5) * size.width;
      const y = (-v.y * 0.5 + 0.5) * size.height;
      child.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      child.style.visibility = v.z > 1 || v.z < -1 ? "hidden" : "visible";
    }
  });
  return null;
}

/**
 * One orchestrated entrance shared by every scene: the camera eases in from a
 * little farther out. Skipped when the device asks for less motion, and
 * handed straight to the member the moment they touch the scene.
 */
function CameraIntro({ to, target }: { to: [number, number, number]; target: [number, number, number] }) {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const state = useRef<{ t: number; done: boolean; from: THREE.Vector3; to: THREE.Vector3 } | null>(null);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const end = new THREE.Vector3(...to);
    const t = new THREE.Vector3(...target);
    const start = end.clone().sub(t).multiplyScalar(1.45).add(t).add(new THREE.Vector3(0, 1.2, 0));
    state.current = { t: 0, done: reduce, from: start, to: end };
    if (!reduce) camera.position.copy(start);
    const stop = () => {
      if (state.current) state.current.done = true;
    };
    const el = gl.domElement;
    el.addEventListener("pointerdown", stop);
    el.addEventListener("wheel", stop, { passive: true });
    return () => {
      el.removeEventListener("pointerdown", stop);
      el.removeEventListener("wheel", stop);
    };
    // Runs once per scene mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useFrame((_, delta) => {
    const s = state.current;
    if (!s || s.done) return;
    s.t = Math.min(1, s.t + delta / 1.4);
    const e = 1 - Math.pow(1 - s.t, 3);
    camera.position.lerpVectors(s.from, s.to, e);
    if (s.t >= 1) s.done = true;
  });
  return null;
}

/** Soft studio light that gives metal and glass something to reflect. Built in code; nothing downloads. */
function Studio({ tint }: { tint: string }) {
  return (
    <Environment resolution={128} frames={1}>
      <Lightformer form="rect" intensity={1.35} position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[12, 5, 1]} />
      <Lightformer form="rect" intensity={1.1} position={[-7, 2, 3]} rotation-y={Math.PI / 2} scale={[8, 3, 1]} />
      <Lightformer form="rect" intensity={0.8} position={[7, 2, -3]} rotation-y={-Math.PI / 2} scale={[8, 3, 1]} color={tint} />
      <Lightformer form="ring" intensity={0.6} position={[0, 3, -8]} scale={4} color={tint} />
    </Environment>
  );
}

export function Stage3D({
  palette,
  camera = [0, 10, 14],
  target = [0, 0.4, 0],
  fov = 38,
  minDistance = 8,
  maxDistance = 28,
  maxPolar = 1.3,
  autoRotate = false,
  label,
  labels = [],
  onMiss,
  shadow,
  children,
}: {
  palette: ScenePalette;
  camera?: [number, number, number];
  target?: [number, number, number];
  fov?: number;
  minDistance?: number;
  maxDistance?: number;
  maxPolar?: number;
  autoRotate?: boolean;
  label: string;
  labels?: SceneLabel[];
  onMiss?: () => void;
  /** Soft contact shadows on a floor at this height. */
  shadow?: { y: number; size: number; opacity?: number };
  children: React.ReactNode;
}) {
  const overlay = useRef<HTMLDivElement>(null);
  const pressAt = useRef<[number, number] | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  // Scenes are framed for a wide stage. On a narrow one (a phone held
  // upright), pull the camera back so the whole scene still fits.
  const [fit, setFit] = useState<number | null>(null);
  const [measured, setQuality] = useState<Quality>("medium");
  const pinned = useContext(StageQualityOverride);
  const quality = pinned ?? measured;
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const aspect = width / Math.max(1, height);
    setFit(Math.min(2.6, Math.max(1, 1.62 / aspect)));
    setQuality(startingQuality());
  }, []);
  const stepDown = () => setQuality((q) => (q === "high" ? "medium" : "low"));
  const framed = useMemo<[number, number, number]>(() => {
    const f = fit ?? 1;
    return [
      target[0] + (camera[0] - target[0]) * f,
      target[1] + (camera[1] - target[1]) * f,
      target[2] + (camera[2] - target[2]) * f,
    ];
  }, [fit, camera, target]);
  return (
    <div ref={wrap} className="relative h-full w-full">
      {fit !== null && (
      <Canvas
        aria-label={`${label}. Drag to turn it; use the Diagram view for a keyboard-friendly version.`}
        role="img"
        dpr={quality === "low" ? 1 : [1, 1.75]}
        camera={{ position: framed, fov, near: 0.1, far: 200 }}
        gl={{ antialias: quality === "low", powerPreference: "high-performance", stencil: false }}
        onPointerMissed={(e) => {
          // A drag to turn the camera isn't a tap on empty space.
          const start = pressAt.current;
          if (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 6) return;
          onMiss?.();
        }}
        onPointerDown={(e) => {
          pressAt.current = [e.clientX, e.clientY];
        }}
        style={{ touchAction: "none" }}
      >
        <PerformanceMonitor onDecline={stepDown} flipflops={2} />
        <color attach="background" args={[palette.bg]} />
        <fog attach="fog" args={[palette.bg, 30 * (fit ?? 1), 70 * (fit ?? 1)]} />
        {/* Key from front-right, a cool fill, and a colored rim from behind
            that outlines every object against the dark stage. */}
        <hemisphereLight args={["#FFFFFF", palette.bg, 0.55]} />
        <ambientLight intensity={0.32} />
        <directionalLight position={[6, 12, 8]} intensity={1.9} />
        <directionalLight position={[-9, 5, 4]} intensity={0.45} color="#BFD3FF" />
        <directionalLight position={[-4, 7, -10]} intensity={1.15} color={palette.signal} />
        <Studio tint={palette.signal} />
        {children}
        {shadow && (
          <ContactShadows
            position={[0, shadow.y + 0.005, 0]}
            scale={shadow.size}
            resolution={512}
            far={5}
            blur={2.2}
            opacity={shadow.opacity ?? 0.55}
          />
        )}
        <CameraIntro to={framed} target={target} />
        <OrbitControls
          makeDefault
          target={target}
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          minDistance={minDistance}
          maxDistance={maxDistance * (fit ?? 1)}
          maxPolarAngle={maxPolar}
          autoRotate={autoRotate}
          autoRotateSpeed={0.35}
        />
        <LabelProjector labels={labels} overlay={overlay} />
        <Finish quality={quality} palette={palette} />
      </Canvas>
      )}
      <div ref={overlay} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {labels.map((l) => (
          <div key={l.id} data-label={l.id} className="absolute left-0 top-0 will-change-transform" style={{ visibility: "hidden" }}>
            {l.content}
          </div>
        ))}
      </div>
    </div>
  );
}

/** The small dark pill most labels use. */
export function Pill3D({
  children,
  color,
  border,
  size = 11,
}: {
  children: React.ReactNode;
  color: string;
  border?: string;
  size?: number;
}) {
  return (
    <span
      className="block whitespace-nowrap rounded px-1.5 py-0.5 font-semibold"
      style={{
        background: "rgba(0,0,0,0.66)",
        color,
        fontSize: size,
        border: `1px solid ${border ?? "transparent"}`,
      }}
    >
      {children}
    </span>
  );
}
