"use client";

// The 3D stage every scene draws on. Only imported by the 3D views, which are
// loaded on demand, so three.js never reaches pages that don't show a scene.
//
// What the stage does for every scene, so scenes don't each have to:
// - Frames the camera on what the scene actually contains, at any width, and
//   re-frames when the stage is resized or a phone is turned.
// - Lets a one-finger swipe scroll the page on a phone (turning the scene is
//   a sideways drag), and leaves the mouse wheel to the page unless Ctrl or a
//   trackpad pinch asks to zoom.
// - Lights it like a soft studio, with real shadows on devices that can
//   afford them and soft contact shadows everywhere.
// - Places labels so they stay on screen and don't land on each other or on
//   the scene's own on-stage panels (anything marked data-stage-hud).
// - Stops drawing while the scene is scrolled out of view.
//
// Labels are plain DOM in one overlay above the canvas, moved every frame to
// follow their 3D anchor. (One React tree, no per-label roots.)

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Move3d, RotateCcw } from "lucide-react";
import { StageQualityOverride, type StageQuality } from "./quality";
import { registerCapture } from "./capture";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls, PerformanceMonitor } from "@react-three/drei";
import { Bloom, EffectComposer, FXAA, N8AO, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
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

/** Layer for things that should never darken the floor: invisible tap targets, faint glows and beams. */
const NO_SHADOW_LAYER = 1;

const mixHex = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

/**
 * The finishing pass every scene shares. Every tier runs the same tone curve
 * and some anti-aliasing, so a device that steps down still looks like the
 * same product.
 */
function Finish({ quality, palette }: { quality: Quality; palette: ScenePalette }) {
  const effects: React.ReactElement[] = [];
  if (quality === "high") {
    // Contact darkening sized in screen pixels, so a small rover and a whole
    // data center both get it at a sensible scale.
    effects.push(
      <N8AO key="ao" halfRes screenSpaceRadius aoRadius={42} distanceFalloff={0.6} intensity={1.8} quality="medium" color={palette.bg} />
    );
  }
  if (quality !== "low") {
    // Only things drawn brighter than any lit surface glow: screens, status
    // lights and signals. Lit white plastic sits below the threshold.
    effects.push(<Bloom key="bloom" mipmapBlur luminanceThreshold={1.05} luminanceSmoothing={0.25} intensity={0.45} radius={0.6} />);
  }
  effects.push(<ToneMapping key="tone" mode={ToneMappingMode.NEUTRAL} />);
  if (quality !== "low") effects.push(<Vignette key="vignette" offset={0.36} darkness={0.26} />);
  effects.push(quality === "low" ? <FXAA key="fxaa" /> : <SMAA key="smaa" />);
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
 * into the stage at its edge so there's no rim or horizon line. A soft pool of
 * light sits under the middle, where the subject stands.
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
  const pool = useRadialFade(0);
  return (
    <group userData={{ noFit: true }}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} renderOrder={-1} receiveShadow>
        <circleGeometry args={[radius, 96]} />
        <meshStandardMaterial color={color} roughness={0.9} metalness={0.02} alphaMap={fade} transparent />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y + 0.001, 0]} renderOrder={-1}>
        <circleGeometry args={[radius * 0.42, 64]} />
        <meshBasicMaterial color="#FFFFFF" alphaMap={pool} transparent opacity={0.05} depthWrite={false} />
      </mesh>
    </group>
  );
}

export interface SceneLabel {
  id: string;
  position: [number, number, number] | number[];
  content: React.ReactNode;
  /** Higher keeps its spot first when labels crowd. Default 0; ties keep list order. */
  priority?: number;
}

type Rect = { x: number; y: number; w: number; h: number };
const overlaps = (a: Rect, b: Rect, gap: number) =>
  a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;

/** The scene's own panels drawn over the stage, so labels and framing keep clear of them. */
function hudRects(wrap: HTMLElement | null): Rect[] {
  const stage = wrap?.closest("[data-stage]") ?? wrap?.parentElement;
  if (!wrap || !stage) return [];
  const base = wrap.getBoundingClientRect();
  const out: Rect[] = [];
  stage.querySelectorAll<HTMLElement>("[data-stage-hud]").forEach((el) => {
    if (el.offsetParent === null) return;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    out.push({ x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height });
  });
  return out;
}

/**
 * Moves each label to its anchor, then nudges it (up, down, then sideways)
 * until it's on screen and clear of labels already placed and of on-stage
 * panels. A label that has been moved off its anchor gets a thin leader line.
 * A label that can't find room is hidden, lowest priority first.
 */
function LabelProjector({
  labels,
  overlay,
  lines,
  wrap,
  color,
  crowded,
}: {
  labels: SceneLabel[];
  overlay: React.RefObject<HTMLDivElement | null>;
  lines: React.RefObject<SVGSVGElement | null>;
  wrap: React.RefObject<HTMLDivElement | null>;
  color: string;
  /** Where to say how many names didn't fit ("+3 names"), instead of hiding them silently. */
  crowded: React.RefObject<HTMLDivElement | null>;
}) {
  const { camera, size } = useThree();
  const latest = useRef(labels);
  const v = useMemo(() => new THREE.Vector3(), []);
  const state = useRef({
    frame: 0,
    sizes: new Map<string, [number, number]>(),
    huds: [] as Rect[],
    chosen: new Map<string, number>(),
    placed: [] as Rect[],
    order: [] as SceneLabel[],
  });
  // Scenes pass a new array on every render; only a change in which labels
  // there are (or their order of importance) needs a fresh measure.
  const signature = labels.map((l) => `${l.id}:${l.priority ?? 0}`).join("|");
  useEffect(() => {
    latest.current = labels;
    state.current.order = labels
      .map((l, i) => ({ l, i }))
      .sort((a, b) => (b.l.priority ?? 0) - (a.l.priority ?? 0) || a.i - b.i)
      .map((x) => x.l);
  }, [labels]);
  useEffect(() => {
    state.current.frame = 0;
  }, [signature]);
  const lastCrowded = useRef(-1);

  useFrame(() => {
    const root = overlay.current;
    if (!root) return;
    const s = state.current;
    const W = size.width;
    const H = size.height;
    const elements = new Map<string, HTMLElement>();
    for (const child of Array.from(root.children) as HTMLElement[]) {
      if (child.dataset.label) elements.set(child.dataset.label, child);
    }
    // Sizes and on-stage panels change rarely: re-read them every half second.
    if (s.frame % 30 === 0) {
      s.sizes.clear();
      elements.forEach((el, id) => s.sizes.set(id, [el.offsetWidth, el.offsetHeight]));
      s.huds = hudRects(wrap.current);
    }
    s.frame++;
    if (s.order.length !== latest.current.length) {
      s.order = [...latest.current];
    }

    const pad = 4;
    const gap = 3;
    s.placed.length = 0;
    const svg = lines.current;
    let lineIndex = 0;
    let squeezed = 0;

    for (const label of s.order) {
      const el = elements.get(label.id);
      if (!el) continue;
      const pos = label.position;
      v.set(pos[0], pos[1], pos[2]).project(camera);
      const ax = (v.x * 0.5 + 0.5) * W;
      const ay = (-v.y * 0.5 + 0.5) * H;
      const [w, h] = s.sizes.get(label.id) ?? [el.offsetWidth, el.offsetHeight];
      // Behind the camera, or well off the stage: hide.
      if (v.z > 1 || v.z < -1 || ax < -40 || ax > W + 40 || ay < -40 || ay > H + 40 || w === 0) {
        el.style.visibility = "hidden";
        continue;
      }
      const step = h + 4;
      const candidates: [number, number][] = [
        [0, 0],
        [0, -step],
        [0, step],
        [0, -2 * step],
        [0, 2 * step],
        [w / 2 + 10, 0],
        [-(w / 2 + 10), 0],
        [0, -3 * step],
      ];
      const tryAt = (k: number): Rect | null => {
        const [dx, dy] = candidates[k];
        let x = ax + dx - w / 2;
        let y = ay + dy - h / 2;
        x = Math.min(Math.max(x, pad), Math.max(pad, W - w - pad));
        y = Math.min(Math.max(y, pad), Math.max(pad, H - h - pad));
        const r = { x, y, w, h };
        for (const p of s.placed) if (overlaps(r, p, gap)) return null;
        for (const p of s.huds) if (overlaps(r, p, 2)) return null;
        return r;
      };
      // Try last frame's spot first, so labels don't hop while the camera moves.
      const last = s.chosen.get(label.id);
      let rect: Rect | null = null;
      let pick = -1;
      if (last !== undefined) {
        rect = tryAt(last);
        if (rect) pick = last;
      }
      for (let k = 0; !rect && k < candidates.length; k++) {
        rect = tryAt(k);
        if (rect) pick = k;
      }
      if (!rect) {
        el.style.visibility = "hidden";
        s.chosen.delete(label.id);
        squeezed++;
        continue;
      }
      s.chosen.set(label.id, pick);
      s.placed.push(rect);
      el.style.visibility = "visible";
      el.style.transform = `translate(${rect.x}px, ${rect.y}px)`;

      // A leader line back to the anchor when the label has moved off it.
      const cx = rect.x + w / 2;
      const cy = rect.y + h / 2;
      if (svg && Math.hypot(cx - ax, cy - ay) > Math.max(w, h) * 0.55) {
        const ex = Math.min(Math.max(ax, rect.x), rect.x + w);
        const ey = Math.min(Math.max(ay, rect.y), rect.y + h);
        let line = svg.children[lineIndex] as SVGLineElement | undefined;
        if (!line) {
          line = document.createElementNS("http://www.w3.org/2000/svg", "line");
          line.setAttribute("stroke", color);
          line.setAttribute("stroke-width", "1");
          line.setAttribute("stroke-opacity", "0.7");
          svg.appendChild(line);
        }
        line.setAttribute("x1", String(ax));
        line.setAttribute("y1", String(ay));
        line.setAttribute("x2", String(ex));
        line.setAttribute("y2", String(ey));
        line.setAttribute("visibility", "visible");
        lineIndex++;
      }
    }
    if (svg) {
      for (let i = lineIndex; i < svg.children.length; i++) svg.children[i].setAttribute("visibility", "hidden");
    }
    if (squeezed !== lastCrowded.current && crowded.current) {
      lastCrowded.current = squeezed;
      showCrowded(crowded.current, squeezed);
    }
  });
  return null;
}

/** Says how many names didn't fit on the stage ("+3 more names"), or hides the note. */
function showCrowded(chip: HTMLElement, count: number) {
  chip.textContent = count ? `+${count} more name${count === 1 ? "" : "s"}: zoom in, or tap a thing` : "";
  chip.style.display = count ? "block" : "none";
}

/** Where the camera should look and how far back it should sit. */
export interface StageFocus {
  target: [number, number, number] | number[];
  /** Camera distance while focused. Default: half the framed distance. */
  distance?: number;
}

/** Bounds of what a scene contains, for framing. Floors, glows, tap targets and anything marked noFit are left out. */
function subjectBounds(root: THREE.Object3D, out: THREE.Box3, points?: THREE.Vector3[]): THREE.Box3 {
  out.makeEmpty();
  if (points) points.length = 0;
  let used = 0;
  // Corners closer than a few centimetres count once: a rack of LEDs shouldn't cost thousands of checks.
  const seenCorner = new Set<string>();
  const tmp = new THREE.Box3();
  const size = new THREE.Vector3();
  const visit = (o: THREE.Object3D) => {
    if (!o.visible || o.userData?.noFit) return;
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const faint = mats.every((m) => !m || m.colorWrite === false || (m.transparent && m.opacity < 0.05));
      if (!faint) {
        const inst = o as THREE.InstancedMesh;
        if (inst.isInstancedMesh) {
          if (!inst.boundingBox) inst.computeBoundingBox();
          tmp.copy(inst.boundingBox!);
        } else {
          if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
          tmp.copy(mesh.geometry.boundingBox!);
        }
        // An empty instanced mesh (nothing placed yet) has an infinite box: skip it.
        if (tmp.isEmpty() || !Number.isFinite(tmp.min.x + tmp.min.y + tmp.min.z + tmp.max.x + tmp.max.y + tmp.max.z)) {
          for (const child of o.children) visit(child);
          return;
        }
        tmp.applyMatrix4(o.matrixWorld);
        tmp.getSize(size);
        const big = Math.max(size.x, size.y, size.z);
        const thin = Math.min(size.x, size.y, size.z);
        // A large flat sheet is a floor or a backdrop, not the subject.
        const floor = big > 3 && thin < big * 0.02;
        if (!floor && Number.isFinite(big)) {
          out.union(tmp);
          // Each object's own corners frame much tighter than the corners of one big box around everything.
          if (points) {
            for (let i = 0; i < 8; i++) {
              const x = i & 1 ? tmp.max.x : tmp.min.x;
              const y = i & 2 ? tmp.max.y : tmp.min.y;
              const z = i & 4 ? tmp.max.z : tmp.min.z;
              const key = `${Math.round(x * 8)},${Math.round(y * 8)},${Math.round(z * 8)}`;
              if (seenCorner.has(key)) continue;
              seenCorner.add(key);
              const pv = pointPool[used] ?? (pointPool[used] = new THREE.Vector3());
              used++;
              points.push(pv.set(x, y, z));
            }
          }
        }
      }
    }
    for (const child of o.children) visit(child);
  };
  root.updateWorldMatrix(true, true);
  visit(root);
  return out;
}

const tmpCamera = new THREE.PerspectiveCamera();
/** Reused corner points, so measuring the scene every few frames doesn't make garbage. */
const pointPool: THREE.Vector3[] = [];
const corner = new THREE.Vector3();

/**
 * How far along `dir` from `target` the camera must sit for every corner of
 * `box` to land inside the view, after insets for on-stage panels.
 */
function fitDistance(
  box: THREE.Box3,
  points: THREE.Vector3[] | null,
  target: THREE.Vector3,
  dir: THREE.Vector3,
  fov: number,
  width: number,
  height: number,
  inset: { top: number; right: number; bottom: number; left: number }
): number {
  tmpCamera.fov = fov;
  tmpCamera.aspect = width / Math.max(1, height);
  tmpCamera.near = 0.01;
  tmpCamera.far = 1000;
  tmpCamera.updateProjectionMatrix();
  const lx = -1 + (2 * inset.left) / width;
  const rx = 1 - (2 * inset.right) / width;
  const ty = 1 - (2 * inset.top) / height;
  const by = -1 + (2 * inset.bottom) / height;
  const fits = (d: number) => {
    tmpCamera.position.copy(target).addScaledVector(dir, d);
    tmpCamera.lookAt(target);
    tmpCamera.updateMatrixWorld();
    if (points && points.length) {
      for (const p of points) {
        corner.copy(p).project(tmpCamera);
        if (corner.z > 1 || corner.x < lx || corner.x > rx || corner.y > ty || corner.y < by) return false;
      }
      return true;
    }
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
      corner.project(tmpCamera);
      if (corner.z > 1 || corner.x < lx || corner.x > rx || corner.y > ty || corner.y < by) return false;
    }
    return true;
  };
  let lo = 0.5;
  let hi = 400;
  if (!fits(hi)) return hi;
  for (let i = 0; i < 28; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}

/**
 * Frames the camera on the scene, eases in once, follows a focus point when a
 * scene asks for one, widens the view when the scene grows (a laptop pulled
 * apart), and re-frames on resize. Hands control to the member the moment they
 * change the zoom themselves.
 */
/** What the stage's own Tilt and Reset buttons ask of the camera. */
interface CameraApi {
  reset: () => void;
  tilt: () => void;
}

/** Viewing heights the Tilt button steps through: a low look, the authored one, and from above. */
const TILTS = [0.62, 0.95, 1.22];

function Framer({
  subject,
  camera: authored,
  target: authoredTarget,
  fit,
  frame,
  insets,
  focus,
  wrap,
  minDistance,
  maxDistance,
  onReady,
  onFramed,
  api,
  maxPolar,
}: {
  api: React.MutableRefObject<CameraApi | null>;
  maxPolar: number;
  subject: React.RefObject<THREE.Group | null>;
  camera: [number, number, number];
  target: [number, number, number];
  fit: boolean;
  frame?: { center: [number, number, number]; size: [number, number, number] };
  insets?: { top?: number; right?: number; bottom?: number; left?: number };
  focus?: StageFocus | null;
  wrap: React.RefObject<HTMLDivElement | null>;
  minDistance: number;
  maxDistance: number;
  onReady: () => void;
  onFramed: (box: THREE.Box3, distance: number) => void;
}) {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const controls = useThree((s) => s.controls) as unknown as
    | (THREE.EventDispatcher<{ start: object; end: object; change: object }> & {
        target: THREE.Vector3;
        minDistance: number;
        maxDistance: number;
        update: () => void;
      })
    | null;
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const st = useRef({
    wantDir: null as THREE.Vector3 | null,
    authoredDir: new THREE.Vector3(),
    frames: 0,
    framed: false,
    base: { target: new THREE.Vector3(), distance: 0 },
    want: { target: new THREE.Vector3(), distance: 0 },
    easing: false,
    userZoomed: false,
    reduce: false,
    box: new THREE.Box3(),
    points: [] as THREE.Vector3[],
    startDistance: 0,
  });

  const insetPx = useCallback(() => {
    const W = size.width;
    const H = size.height;
    const t = { top: Math.max(14, H * 0.05), right: Math.max(14, W * 0.04), bottom: Math.max(14, H * 0.06), left: Math.max(14, W * 0.04) };
    // Labels sit above things: keep some extra headroom.
    t.top += Math.min(36, H * 0.07);
    if (insets) {
      t.top += insets.top ?? 0;
      t.right += insets.right ?? 0;
      t.bottom += insets.bottom ?? 0;
      t.left += insets.left ?? 0;
    }
    // Full-width on-stage strips (a tray along the bottom, a bar along the top).
    for (const r of hudRects(wrap.current)) {
      if (r.w < W * 0.6) continue;
      if (r.y + r.h / 2 > H / 2) t.bottom = Math.max(t.bottom, H - r.y + 6);
      else t.top = Math.max(t.top, r.y + r.h + 6);
    }
    t.top = Math.min(t.top, H * 0.4);
    t.bottom = Math.min(t.bottom, H * 0.4);
    return t;
  }, [size.width, size.height, insets, wrap]);

  const measure = useCallback(
    (dir: THREE.Vector3) => {
      const s = st.current;
      let points: THREE.Vector3[] | null = null;
      if (frame) {
        const c = new THREE.Vector3(...frame.center);
        const h = new THREE.Vector3(...frame.size).multiplyScalar(0.5);
        s.box.set(c.clone().sub(h), c.clone().add(h));
      } else if (subject.current) {
        subjectBounds(subject.current, s.box, s.points);
        points = s.points;
      }
      if (s.box.isEmpty()) return null;
      const inset = insetPx();
      const center = s.box.getCenter(new THREE.Vector3());
      let best = { target: center, distance: fitDistance(s.box, points, center, dir, cam.fov, size.width, size.height, inset) };
      // Centre what's actually on screen (the box centre can sit off to one side of it), then fit
      // again. Kept only when it frames tighter.
      if (points && points.length) {
        let target = center.clone();
        let d = best.distance;
        for (let pass = 0; pass < 3; pass++) {
          tmpCamera.position.copy(target).addScaledVector(dir, d);
          tmpCamera.lookAt(target);
          tmpCamera.updateMatrixWorld();
          let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
          for (const p of points) {
            corner.copy(p).project(tmpCamera);
            x0 = Math.min(x0, corner.x); x1 = Math.max(x1, corner.x);
            y0 = Math.min(y0, corner.y); y1 = Math.max(y1, corner.y);
          }
          const lx = -1 + (2 * inset.left) / size.width, rx = 1 - (2 * inset.right) / size.width;
          const ty = 1 - (2 * inset.top) / size.height, by = -1 + (2 * inset.bottom) / size.height;
          const dx = (x0 + x1) / 2 - (lx + rx) / 2;
          const dy = (y0 + y1) / 2 - (ty + by) / 2;
          const halfH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * d;
          const halfW = halfH * (size.width / Math.max(1, size.height));
          const right = new THREE.Vector3().setFromMatrixColumn(tmpCamera.matrixWorld, 0);
          const up = new THREE.Vector3().setFromMatrixColumn(tmpCamera.matrixWorld, 1);
          // Half steps: perspective makes the shift only approximately right.
          target = target.clone().addScaledVector(right, dx * halfW * 0.5).addScaledVector(up, dy * halfH * 0.5);
          d = fitDistance(s.box, points, target, dir, cam.fov, size.width, size.height, inset);
          if (d < best.distance) best = { target: target.clone(), distance: d };
        }
      }
      const { target, distance: d } = best;
      return { target, distance: d };
    },
    [frame, subject, cam, size.width, size.height, insetPx]
  );

  // The stage's Tilt and Reset buttons: the same moves a mouse drag makes, for touch and keyboard.
  useEffect(() => {
    api.current = {
      reset: () => {
        const s = st.current;
        if (!controls) return;
        s.userZoomed = false;
        s.want.target.copy(s.base.target);
        s.want.distance = s.base.distance;
        s.wantDir = s.authoredDir.clone();
        s.easing = true;
        invalidate();
      },
      tilt: () => {
        const s = st.current;
        if (!controls) return;
        const offset = cam.position.clone().sub(controls.target);
        const sph = new THREE.Spherical().setFromVector3(offset);
        // Lowest look first: each press looks from a little higher, then wraps back down.
        const options = TILTS.map((t) => Math.min(t, maxPolar - 0.02)).sort((x, y) => y - x);
        sph.phi = options.find((p) => p < sph.phi - 0.08) ?? options[0];
        s.wantDir = new THREE.Vector3().setFromSpherical(sph).normalize();
        s.want.target.copy(controls.target);
        s.want.distance = offset.length();
        s.easing = true;
        invalidate();
      },
    };
    return () => {
      api.current = null;
    };
  }, [api, controls, cam, invalidate, maxPolar]);

  // The member takes over the zoom: stop adjusting it for them.
  useEffect(() => {
    if (!controls) return;
    const s = st.current;
    let startDist = 0;
    const onStart = () => {
      s.easing = false;
      startDist = cam.position.distanceTo(controls.target);
    };
    const onEnd = () => {
      const d = cam.position.distanceTo(controls.target);
      if (startDist && Math.abs(d - startDist) / startDist > 0.03) s.userZoomed = true;
    };
    controls.addEventListener("start", onStart);
    controls.addEventListener("end", onEnd);
    return () => {
      controls.removeEventListener("start", onStart);
      controls.removeEventListener("end", onEnd);
    };
  }, [controls, cam]);

  // Re-frame when the stage changes size (a phone turned, a panel opened).
  useEffect(() => {
    const s = st.current;
    if (!s.framed || !controls) return;
    const dir = cam.position.clone().sub(controls.target).normalize();
    const m = measure(dir);
    if (!m) return;
    s.base.target.copy(m.target);
    s.base.distance = m.distance;
    if (!focus) {
      s.want.target.copy(m.target);
      s.want.distance = s.userZoomed ? cam.position.distanceTo(controls.target) : m.distance;
      s.easing = true;
    }
    // Only on a size change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height]);

  useFrame((_, delta) => {
    const s = st.current;
    if (!controls) return;
    s.frames++;
    if (!s.framed) {
      // Give lazily built geometry a couple of frames to arrive.
      invalidate();
      if (s.frames < 3) return;
      s.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const dir = new THREE.Vector3(...authored).sub(new THREE.Vector3(...authoredTarget)).normalize();
      s.authoredDir.copy(dir);
      const m = fit ? measure(dir) : null;
      const target = m ? m.target : new THREE.Vector3(...authoredTarget);
      const distance = m ? m.distance : new THREE.Vector3(...authored).distanceTo(target);
      s.base.target.copy(target);
      s.base.distance = distance;
      s.want.target.copy(target);
      s.want.distance = distance;
      s.startDistance = distance;
      controls.target.copy(target);
      const end = target.clone().addScaledVector(dir, distance);
      if (s.reduce) {
        cam.position.copy(end);
      } else {
        // One entrance shared by every scene: ease in from a little farther out.
        cam.position.copy(target.clone().addScaledVector(dir, distance * 1.45).add(new THREE.Vector3(0, distance * 0.08, 0)));
        s.easing = true;
      }
      controls.minDistance = Math.min(minDistance, distance * 0.35);
      controls.maxDistance = Math.max(maxDistance, distance * 2.2);
      cam.near = Math.max(0.02, distance / 90);
      cam.far = Math.max(200, distance * 25);
      cam.updateProjectionMatrix();
      controls.update();
      s.framed = true;
      onFramed(s.box.isEmpty() ? new THREE.Box3(target.clone().subScalar(4), target.clone().addScalar(4)) : s.box.clone(), distance);
      onReady();
      return;
    }

    // Follow a focus point the scene asks for (a robot driving), then come back.
    if (focus) {
      const ft = new THREE.Vector3(focus.target[0], focus.target[1], focus.target[2]);
      s.want.target.copy(ft);
      s.want.distance = focus.distance ?? s.base.distance * 0.5;
      s.easing = true;
    } else if (s.want.target.distanceToSquared(s.base.target) > 1e-6 && !s.userZoomed) {
      s.want.target.copy(s.base.target);
      s.want.distance = Math.max(s.want.distance, s.base.distance);
      s.easing = true;
    }

    // Widen the view when the scene grows past the edges (something pulled apart).
    if (!focus && !s.userZoomed && !s.easing && s.frames % 40 === 0 && fit && !frame) {
      const dir = cam.position.clone().sub(controls.target).normalize();
      const m = measure(dir);
      if (m) {
        const now = cam.position.distanceTo(controls.target);
        if (m.distance > now * 1.04) {
          s.want.target.copy(m.target);
          s.want.distance = m.distance;
          s.base.target.copy(m.target);
          s.base.distance = Math.max(s.base.distance, m.distance);
          s.easing = true;
        } else if (m.distance < now * 0.82 && now > s.startDistance * 1.02) {
          // It shrank back (put back together): come back in, never past the first framing.
          s.want.target.copy(m.target);
          s.want.distance = Math.max(m.distance, s.startDistance);
          s.base.target.copy(m.target);
          s.base.distance = s.want.distance;
          s.easing = true;
        }
      }
    }

    if (!s.easing) return;
    // Keep frames coming while the camera eases, even when the stage only draws on demand.
    invalidate();
    const k = s.reduce ? 1 : 1 - Math.exp(-delta * 3.2);
    const dir = cam.position.clone().sub(controls.target);
    const dist = dir.length();
    dir.normalize();
    if (s.wantDir) {
      dir.lerp(s.wantDir, k).normalize();
      if (dir.angleTo(s.wantDir) < 0.002) s.wantDir = null;
    }
    controls.target.lerp(s.want.target, k);
    const nd = dist + (s.want.distance - dist) * k;
    cam.position.copy(controls.target).addScaledVector(dir, nd);
    controls.maxDistance = Math.max(controls.maxDistance, nd * 1.2);
    controls.minDistance = Math.min(controls.minDistance, nd * 0.5);
    cam.near = Math.max(0.02, nd / 90);
    cam.updateProjectionMatrix();
    const done =
      !s.wantDir && Math.abs(nd - s.want.distance) < s.want.distance * 0.002 && controls.target.distanceTo(s.want.target) < 0.01;
    if (done && !focus) s.easing = false;
  });
  return null;
}

/**
 * Turns on real shadows for solid things, and moves invisible tap targets and
 * faint glows off the shadow layer so they stop printing dark blobs on the
 * floor. Re-checks now and then, since scenes add things as they change.
 */
function ShadowSetup({ subject, castShadows }: { subject: React.RefObject<THREE.Group | null>; castShadows: boolean }) {
  const cam = useThree((s) => s.camera);
  const raycaster = useThree((s) => s.raycaster);
  const seen = useRef(new WeakSet<THREE.Object3D>());
  const frame = useRef(0);
  useEffect(() => {
    cam.layers.enable(NO_SHADOW_LAYER);
    raycaster.layers.enable(NO_SHADOW_LAYER);
  }, [cam, raycaster]);
  useFrame(() => {
    if (frame.current++ % 30 !== 0) return;
    const root = subject.current;
    if (!root) return;
    const sphere = new THREE.Sphere();
    root.traverse((o) => {
      if (seen.current.has(o)) return;
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) {
        // Lines, points and sprites never belong in a shadow.
        if ((o as THREE.Points).isPoints || (o as THREE.Line).isLine || (o as THREE.Sprite).isSprite) o.layers.set(NO_SHADOW_LAYER);
        seen.current.add(o);
        return;
      }
      seen.current.add(o);
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const faint = mats.some((m) => !m || m.colorWrite === false || (m.transparent && m.opacity < 0.6));
      if (faint) {
        mesh.layers.set(NO_SHADOW_LAYER);
        return;
      }
      if (!castShadows) return;
      const lit = mats.every(
        (m) => (m as THREE.MeshStandardMaterial).isMeshStandardMaterial || (m as THREE.MeshLambertMaterial).isMeshLambertMaterial || (m as THREE.MeshPhongMaterial).isMeshPhongMaterial
      );
      if (!lit) return;
      mesh.receiveShadow = true;
      if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
      sphere.copy(mesh.geometry.boundingSphere!).applyMatrix4(mesh.matrixWorld);
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      const s = mesh.geometry.boundingBox!.getSize(new THREE.Vector3()).multiply(mesh.getWorldScale(new THREE.Vector3()));
      const thin = Math.min(Math.abs(s.x), Math.abs(s.y), Math.abs(s.z));
      // Small parts (LEDs, keys, screws) and flat decals receive but don't cast: it keeps the shadow pass cheap.
      mesh.castShadow = sphere.radius > 0.1 && thin > 0.012;
    });
  });
  return null;
}

/** The main light, with a shadow sized to the framed scene. */
function KeyLight({ box, castShadows, quality }: { box: THREE.Box3 | null; castShadows: boolean; quality: Quality }) {
  const light = useRef<THREE.DirectionalLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    const l = light.current;
    if (!l) return;
    const center = box ? box.getCenter(new THREE.Vector3()) : new THREE.Vector3();
    const radius = box ? Math.max(2, box.getBoundingSphere(new THREE.Sphere()).radius) : 10;
    const dir = new THREE.Vector3(6, 12, 8).normalize();
    l.position.copy(center).addScaledVector(dir, radius * 3);
    target.position.copy(center);
    l.target = target;
    target.updateMatrixWorld();
    const cam = l.shadow.camera as THREE.OrthographicCamera;
    const r = radius * 1.15;
    cam.left = -r;
    cam.right = r;
    cam.top = r;
    cam.bottom = -r;
    cam.near = radius * 0.5;
    cam.far = radius * 6;
    cam.updateProjectionMatrix();
    l.shadow.mapSize.set(quality === "high" ? 2048 : 1024, quality === "high" ? 2048 : 1024);
    l.shadow.normalBias = 0.03;
    l.shadow.bias = -0.0004;
    l.shadow.radius = 3;
    l.shadow.map?.dispose();
    l.shadow.map = null as unknown as THREE.WebGLRenderTarget;
    l.shadow.needsUpdate = true;
  }, [box, target, quality]);
  return (
    <>
      <primitive object={target} />
      <directionalLight ref={light} intensity={1.75} castShadow={castShadows} />
    </>
  );
}

/** A soft studio backdrop: a lighter glow behind the subject, falling off to the stage color. */
function Backdrop({ palette, space }: { palette: ScenePalette; space: boolean }) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    if (!g) return null;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, 256, 256);
    const r = g.createRadialGradient(128, 104, 8, 128, 120, 190);
    // Light enough behind the subject that a black phone or server rack still has an edge.
    r.addColorStop(0, space ? mixHex(palette.bg, palette.raised, 0.75) : mixHex(palette.raised, "#A9BDF2", 0.5));
    r.addColorStop(0.5, space ? mixHex(palette.bg, palette.raised, 0.25) : mixHex(palette.raised, "#8FA6E8", 0.24));
    r.addColorStop(1, space ? palette.bg : mixHex(palette.bg, palette.raised, 0.8));
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [palette.bg, palette.raised, space]);
  useEffect(() => () => tex?.dispose(), [tex]);
  return tex ? <primitive attach="background" object={tex} /> : <color attach="background" args={[palette.bg]} />;
}

/** Fog that starts behind the subject, wherever the framing put the camera. */
/**
 * Fog that never touches the subject: it starts just behind it and thickens
 * over a few radii, measured from wherever the camera is, so a small subject
 * framed from far back (a printer on a bench) stays crisp while the room
 * around it settles into the backdrop.
 */
function StageFog({ color, box }: { color: string; box: THREE.Box3 | null }) {
  const fog = useRef<THREE.Fog>(null);
  const sphere = useMemo(() => (box ? box.getBoundingSphere(new THREE.Sphere()) : null), [box]);
  useFrame(({ camera }) => {
    const f = fog.current;
    if (!f) return;
    const radius = sphere ? Math.max(3, sphere.radius) : 15;
    const d = sphere ? camera.position.distanceTo(sphere.center) : radius * 2;
    f.near = d + radius * 1.2;
    f.far = d + radius * 5.5;
  });
  return <fog ref={fog} attach="fog" args={[color, 40, 120]} />;
}

/** Soft studio light that gives metal and glass something to reflect. Built in code; nothing downloads. */
function Studio({ tint, floor }: { tint: string; floor: string }) {
  return (
    <Environment resolution={128} frames={1}>
      <Lightformer form="rect" intensity={1.25} position={[0, 7, 2]} rotation-x={Math.PI / 2} scale={[16, 8, 1]} />
      <Lightformer form="rect" intensity={1.1} position={[-8, 2.5, 3]} rotation-y={Math.PI / 2} scale={[9, 4, 1]} />
      <Lightformer form="rect" intensity={0.85} position={[8, 2.5, -3]} rotation-y={-Math.PI / 2} scale={[9, 4, 1]} color={tint} />
      <Lightformer form="ring" intensity={0.35} position={[0, 3, -9]} scale={4} color={tint} />
      <Lightformer form="rect" intensity={0.22} position={[0, -5, 0]} rotation-x={-Math.PI / 2} scale={[18, 18, 1]} color={floor} />
    </Environment>
  );
}

/** Lets one-finger vertical swipes scroll the page, and leaves the wheel to the page unless Ctrl (or a trackpad pinch) is held. */
function TouchPolicy({ controls }: { controls: React.RefObject<{ domElement?: HTMLElement | null } | null> }) {
  // OrbitControls sets touch-action: none when it connects; this runs after it.
  useEffect(() => {
    controls.current?.domElement?.style.setProperty("touch-action", "pan-y");
  });
  return null;
}

/* --------------------------------------------------------------------------
 * Snapshots, for the result card a learner can show someone
 * ------------------------------------------------------------------------ */

/**
 * Registers how to take a still of this canvas. The renderer doesn't keep its
 * last frame, so a still is drawn fresh (one plain render, tone-mapped like
 * the finished frame) and read back in the same breath.
 */
function CaptureBridge() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    const canvas = gl.domElement;
    return registerCapture(canvas, () => {
      const before = gl.toneMapping;
      gl.toneMapping = THREE.NeutralToneMapping;
      gl.render(scene, camera);
      gl.toneMapping = before;
      return canvas.toDataURL("image/jpeg", 0.92);
    });
  }, [gl, scene, camera]);
  return null;
}

/**
 * Lets a scene take over a finger drag on one of its own objects (the robot's
 * lamp, the printer's layer handle): while locked, the drag moves the object
 * instead of scrolling the page or turning the camera.
 */
export const StageDragLock = createContext<(on: boolean) => void>(() => {});
export function useStageDragLock() {
  return useContext(StageDragLock);
}

function isPhone(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(pointer: coarse)").matches &&
    Math.min(window.innerWidth, window.innerHeight) < 600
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
  space = false,
  shadow,
  fit = true,
  frame,
  insets,
  focus = null,
  animating = true,
  cameraControls = true,
  children,
}: {
  palette: ScenePalette;
  /**
   * False while nothing in the scene moves on its own: the stage then draws
   * only when something changes, which saves a phone's battery. Default true.
   */
  animating?: boolean;
  /** The Tilt and Reset buttons in the corner of the stage. Default true. */
  cameraControls?: boolean;
  /** The viewing angle (camera position relative to target). The stage works out the distance itself unless fit is false. */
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
  /** A scene out in space keeps a dark sky. */
  space?: boolean;
  /** Soft contact shadows on a floor at this height. */
  shadow?: { y: number; size: number; opacity?: number };
  /** Frame the camera on what the scene contains (default). False keeps the authored camera exactly. */
  fit?: boolean;
  /** Frame on this box instead of measuring the scene. */
  frame?: { center: [number, number, number]; size: [number, number, number] };
  /** Extra room, in pixels, to keep clear at the stage edges. */
  insets?: { top?: number; right?: number; bottom?: number; left?: number };
  /** Ease the camera toward a point (and back to the framing when null). */
  focus?: StageFocus | null;
  children: React.ReactNode;
}) {
  const overlay = useRef<HTMLDivElement>(null);
  const lines = useRef<SVGSVGElement>(null);
  const pressAt = useRef<[number, number] | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const subject = useRef<THREE.Group>(null);
  const orbit = useRef<{ domElement?: HTMLElement | null } | null>(null);
  // Only loaded in the browser (the 3D views are client-only), so the device can be read up front.
  const [ceiling] = useState<Quality>(() => (typeof window === "undefined" ? "medium" : startingQuality()));
  const [measured, setQuality] = useState<Quality>(ceiling);
  const [phone] = useState(isPhone);
  const [reduce] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const crowded = useRef<HTMLDivElement>(null);
  const cameraApi = useRef<CameraApi | null>(null);
  const dragging = useRef(false);
  const [wheelHint, setWheelHint] = useState(false);
  const [ready, setReady] = useState(false);
  const [box, setBox] = useState<THREE.Box3 | null>(null);
  const [inView, setInView] = useState(true);
  const pinned = useContext(StageQualityOverride);
  const quality = pinned ?? measured;
  const castShadows = quality !== "low";

  // Stop drawing while scrolled out of view; pick up again when it's back.
  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The wheel scrolls the page; Ctrl+wheel (and a trackpad pinch) zooms the
  // scene. The first plain scroll over the stage says so, once in a while.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    let shownAt = 0;
    let hide = 0;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      e.stopPropagation();
      // Only where there's a mouse or trackpad to zoom with.
      if (!window.matchMedia("(pointer: fine)").matches) return;
      if (Math.abs(e.deltaY) < 4 || Date.now() - shownAt < 15000) return;
      shownAt = Date.now();
      setWheelHint(true);
      window.clearTimeout(hide);
      hide = window.setTimeout(() => setWheelHint(false), 2200);
    };
    el.addEventListener("wheel", onWheel, { capture: true });
    return () => {
      el.removeEventListener("wheel", onWheel, { capture: true });
      window.clearTimeout(hide);
    };
  }, []);

  // A scene's own drag (see StageDragLock) holds the page still while it lasts.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const onMove = (e: TouchEvent) => {
      if (dragging.current && e.cancelable) e.preventDefault();
    };
    el.addEventListener("touchmove", onMove, { passive: false });
    return () => el.removeEventListener("touchmove", onMove);
  }, []);
  const dragLock = useCallback((on: boolean) => {
    dragging.current = on;
    const controls = orbit.current as { enabled?: boolean } | null;
    if (controls) controls.enabled = !on;
  }, []);

  const rank = (q: Quality) => (q === "low" ? 0 : q === "medium" ? 1 : 2);
  const stepDown = () => setQuality((q) => (q === "high" ? "medium" : "low"));
  // Frames recovered (a heavy moment passed): step back up, never past what the device started at.
  const stepUp = () =>
    setQuality((q) => {
      const up: Quality = q === "low" ? "medium" : "high";
      return rank(up) <= rank(ceiling) ? up : q;
    });
  const onFramed = useCallback((b: THREE.Box3) => setBox(b), []);
  const onReady = useCallback(() => setReady(true), []);
  const rim = useMemo(() => mixHex(palette.signal, "#FFFFFF", 0.6), [palette.signal]);

  return (
    <StageDragLock.Provider value={dragLock}>
    <div ref={wrap} className="relative h-full w-full">
      <Canvas
          aria-label={`${label}. Drag sideways to turn it, or use the Tilt and Reset buttons. The Diagram view works with a keyboard and a screen reader.`}
          role="img"
          dpr={quality === "low" ? 1 : [1, phone ? 1.5 : 1.75]}
          frameloop={!inView ? "never" : animating ? "always" : "demand"}
          shadows={castShadows ? { type: THREE.PCFShadowMap } : false}
          camera={{ position: camera, fov, near: 0.1, far: 400 }}
          gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.NoToneMapping;
          }}
          onPointerMissed={(e) => {
            // A drag to turn the camera isn't a tap on empty space.
            const start = pressAt.current;
            if (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 6) return;
            onMiss?.();
          }}
          onPointerDown={(e) => {
            pressAt.current = [e.clientX, e.clientY];
          }}
          style={{ touchAction: "pan-y", opacity: ready ? 1 : 0, transition: "opacity 260ms ease-out" }}
        >
          <PerformanceMonitor onDecline={stepDown} onIncline={stepUp} flipflops={3} />
          <CaptureBridge />
          <Backdrop palette={palette} space={space} />
          <StageFog color={space ? palette.bg : mixHex(palette.raised, "#8FA6E8", 0.16)} box={box} />
          {/* A soft key from front-right, a cool fill, and a gentle rim from
              behind that separates objects from the backdrop without tinting
              every edge. */}
          <hemisphereLight args={["#FFFFFF", palette.raised, 0.6]} />
          <ambientLight intensity={0.22} />
          <KeyLight box={box} castShadows={castShadows} quality={quality} />
          <directionalLight position={[-9, 5, 4]} intensity={0.65} color="#C9DAFF" />
          <directionalLight position={[-4, 7, -10]} intensity={1.5} color={rim} />
          <Studio tint={rim} floor={palette.raised} />
          <group ref={subject}>{children}</group>
          {shadow && (
            <ContactShadows
              position={[0, shadow.y + 0.005, 0]}
              scale={shadow.size}
              resolution={quality === "high" ? 512 : 256}
              far={5}
              blur={2.4}
              opacity={(shadow.opacity ?? 0.55) * (castShadows ? 0.7 : 1)}
            />
          )}
          {/* No target prop: Framer sets it from the scene, and a prop would reset it on every render. */}
          <OrbitControls
            ref={orbit as never}
            makeDefault
            enablePan={false}
            enableDamping
            dampingFactor={0.08}
            minDistance={minDistance}
            maxDistance={maxDistance}
            maxPolarAngle={maxPolar}
            autoRotate={autoRotate && !reduce}
            autoRotateSpeed={0.35}
          />
          <TouchPolicy controls={orbit} />
          <Framer
            subject={subject}
            camera={camera}
            target={target}
            fit={fit}
            frame={frame}
            insets={insets}
            focus={focus}
            wrap={wrap}
            minDistance={minDistance}
            maxDistance={maxDistance}
            onReady={onReady}
            onFramed={onFramed}
            api={cameraApi}
            maxPolar={maxPolar}
          />
          <ShadowSetup subject={subject} castShadows={castShadows} />
          <LabelProjector labels={labels} overlay={overlay} lines={lines} wrap={wrap} color={palette.muted} crowded={crowded} />
          <Finish quality={quality} palette={palette} />
        </Canvas>
      <div
        ref={overlay}
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{ opacity: ready ? 1 : 0, transition: "opacity 260ms ease-out" }}
      >
        <svg ref={lines} className="absolute inset-0 h-full w-full" />
        {labels.map((l) => (
          <div key={l.id} data-label={l.id} className="absolute left-0 top-0 will-change-transform" style={{ visibility: "hidden" }}>
            {l.content}
          </div>
        ))}
      </div>
      {/* How many names didn't fit, so nothing disappears without a word. */}
      <div
        ref={crowded}
        data-stage-hud
        className="pointer-events-none absolute left-2 top-2 rounded-md px-2 py-1 text-xs font-semibold sm:left-3 sm:top-3"
        style={{ background: "rgba(0,0,0,0.66)", color: palette.muted, display: "none" }}
        aria-hidden
      />
      {wheelHint && (
        <div
          className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-lg px-3 py-1.5 text-sm font-semibold"
          style={{ background: "rgba(0,0,0,0.72)", color: palette.text }}
          aria-hidden
        >
          Hold Ctrl (or ⌘) and scroll to zoom
        </div>
      )}
      {cameraControls && ready && (
        <div className="absolute right-2 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-1.5 sm:right-3" data-stage-hud>
          {(
            [
              ["Tilt the view", Move3d, "tilt"],
              ["Reset the view", RotateCcw, "reset"],
            ] as const
          ).map(([name, Icon, move]) => (
            <button
              key={name}
              type="button"
              onClick={() => (move === "tilt" ? cameraApi.current?.tilt() : cameraApi.current?.reset())}
              aria-label={name}
              title={name}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
              style={{
                background: "rgba(0,0,0,0.55)",
                borderColor: `color-mix(in srgb, ${palette.muted} 55%, transparent)`,
                color: palette.text,
                outlineColor: palette.signal,
              }}
            >
              <Icon className="h-[18px] w-[18px]" aria-hidden />
            </button>
          ))}
        </div>
      )}
    </div>
    </StageDragLock.Provider>
  );
}

/** The small dark pill most labels use. */
export function Pill3D({
  children,
  color,
  border,
  size = 13,
}: {
  children: React.ReactNode;
  color: string;
  border?: string;
  /** In pixels. Never drawn smaller than the stage's minimum (12px, 13px on a phone, more on a projector). */
  size?: number;
}) {
  return (
    <span
      className="block whitespace-nowrap rounded-md px-2 py-0.5 font-semibold leading-snug"
      style={{
        background: "rgba(0,0,0,0.72)",
        color,
        fontSize: `max(${size}px, var(--pill-min, 12px))`,
        border: `1px solid ${border ?? "transparent"}`,
      }}
    >
      {children}
    </span>
  );
}
