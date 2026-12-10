"use client";

// The device in 3D, built to real proportions: a 14" laptop (1 unit = 10 cm),
// a phone at twice life size, or a gaming PC tower (1 unit = 15 cm, its parts
// in desktop-3d.tsx). Every part sits where it really does, and
// "Pull it apart" lifts them out in tiers, the way an exploded diagram is
// drawn. The laptop's tiers step back as they rise, so no layer hides the one
// below from the stage's camera (see model.ts). In the rebuild challenge the
// parts shrink onto a tray at the front of the bench and their slots show as
// outlines.
//
// While the three finds are open, a part's name only shows once it has been
// tapped: the names are the answers.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Edges, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Pill3D, Stage3D, StageFloor, type SceneLabel } from "../stage-3d";
import { M, WorkMat } from "../kit";
import type { SceneBrand, ScenePalette } from "../theme";
import { loose, type Device, type Hit, type Part, type V3 } from "./model";
import type { ComputerViewProps } from "./index";
import { COPY } from "./copy";
import { CHIP, COPPER, GOLD, PCB, PCB_DARK, useSticker } from "./look";
import {
  AIR_LABELS,
  Airflow,
  DESKTOP_FLOOR,
  DESKTOP_INSET,
  DESKTOP_RIGHT,
  DESKTOP_TAP,
  DESKTOP_TOWARD,
  DESKTOP_TRAY,
  DESKTOP_VIEW,
  DeskMat,
  DesktopLights,
  DesktopPart,
  DesktopTrayMat,
} from "./desktop-3d";

const DURATION = 0.85;
const ZERO: V3 = [0, 0, 0];
const LID_TILT = -0.28;
/** Smallest tap target on a phone part, in scene units (the phone is drawn at twice life size). */
const PHONE_TAP = 0.46;

/** The base's shell: brushed aluminium, rough enough that it doesn't mirror the overhead light. */
const SHELL = { color: "#A2A7AD", metalness: 0.8, roughness: 0.5 } as const;
/** How far up the base's side walls reach from the part's origin: to the underside of the keyboard deck. */
const WALL_TOP = 0.13;
const WALL_BOTTOM = -0.04;
const WALL = 0.03;

function setCursor(on: boolean) {
  document.body.style.cursor = on ? "pointer" : "";
}

function tiltOf(device: Device, id: string) {
  return device === "laptop" && id === "screen" ? LID_TILT : 0;
}

/* ----------------------------------------------------------------------------
 * Layout helpers
 * ------------------------------------------------------------------------- */

function extents(hits: Hit[]) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const h of hits) {
    const at = h.at ?? ZERO;
    x0 = Math.min(x0, at[0] - h.size[0] / 2);
    x1 = Math.max(x1, at[0] + h.size[0] / 2);
    y0 = Math.min(y0, at[1] - h.size[1] / 2);
    y1 = Math.max(y1, at[1] + h.size[1] / 2);
    z0 = Math.min(z0, at[2] - h.size[2] / 2);
    z1 = Math.max(z1, at[2] + h.size[2] / 2);
  }
  return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, y0, y1 };
}

interface Target {
  pos: V3;
  scale: number;
}

/** Where each loose part lies on the tray, shrunk to fit its cell. */
function trayLayout(parts: Part[], device: Device): Record<string, Target> {
  if (device === "desktop") return desktopTray(parts);
  const laptop = device === "laptop";
  const cols = laptop ? 6 : 4;
  const pitch = laptop ? 1.45 : 1.25;
  const z0 = laptop ? 2.55 : 1.9;
  const dz = laptop ? 1.25 : 1.05;
  const out: Record<string, Target> = {};
  parts.forEach((p, i) => {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const inRow = Math.min(cols, parts.length - row * cols);
    const e = extents(p.hits);
    const s = Math.min(1, (pitch * 0.72) / Math.max(e.w, e.d));
    const lift = tiltOf(device, p.id) ? 0.02 : -e.y0 * s + 0.01;
    out[p.id] = {
      pos: [(col - (inRow - 1) / 2) * pitch - e.cx * s, lift, z0 + row * dz - e.cz * s],
      scale: s,
    };
  });
  return out;
}

/**
 * The gaming PC's tray: rows across the screen (the camera looks from the
 * front-right), each part standing up at the size that fits its cell.
 */
function desktopTray(parts: Part[]): Record<string, Target> {
  const t = DESKTOP_TRAY;
  const out: Record<string, Target> = {};
  parts.forEach((p, i) => {
    const row = Math.floor(i / t.cols);
    const col = i % t.cols;
    const inRow = Math.min(t.cols, parts.length - row * t.cols);
    const e = extents(p.hits);
    const s = Math.min(1, (t.pitch * 0.8) / Math.max(e.w, e.d, e.y1 - e.y0));
    const u = (col - (inRow - 1) / 2) * t.pitch;
    const v = row * t.row;
    out[p.id] = {
      pos: [
        t.center[0] + DESKTOP_RIGHT[0] * u + DESKTOP_TOWARD[0] * v - e.cx * s,
        -e.y0 * s + 0.01,
        t.center[2] + DESKTOP_RIGHT[2] * u + DESKTOP_TOWARD[2] * v - e.cz * s,
      ],
      scale: s,
    };
  });
  return out;
}

/* ----------------------------------------------------------------------------
 * Motion: every part eases to its target, or jumps there when motion is reduced
 * ------------------------------------------------------------------------- */

function Rig({
  to,
  via,
  scale,
  delay,
  reducedMotion,
  children,
}: {
  to: V3;
  /** A point to pass through on the way (see Part.via). */
  via?: V3;
  scale: number;
  delay: number;
  reducedMotion: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  // The stage draws on demand when nothing moves on its own, so a part on
  // its way somewhere asks for the next frame itself.
  const invalidate = useThree((s) => s.invalidate);
  const [initial] = useState(() => ({ pos: to, scale }));
  const anim = useRef<{
    from: THREE.Vector3;
    via: THREE.Vector3 | null;
    /** Share of the eased path spent reaching `via`. */
    split: number;
    to: THREE.Vector3;
    s0: number;
    s1: number;
    t: number;
    wait: number;
  } | null>(null);
  const [x, y, z] = to;
  const [vx, vy, vz] = via ?? [NaN, NaN, NaN];

  useEffect(() => {
    const g = ref.current;
    if (!g) return;
    const end = new THREE.Vector3(x, y, z);
    if (reducedMotion) {
      g.position.copy(end);
      g.scale.setScalar(scale);
      anim.current = null;
      return;
    }
    if (g.position.distanceToSquared(end) < 1e-6 && Math.abs(g.scale.x - scale) < 1e-4) return;
    const from = g.position.clone();
    const mid = Number.isNaN(vx) ? null : new THREE.Vector3(vx, vy, vz);
    const a = mid ? from.distanceTo(mid) : 0;
    const b = mid ? mid.distanceTo(end) : 0;
    anim.current = { from, via: mid, split: mid && a + b > 0 ? a / (a + b) : 0, to: end, s0: g.scale.x, s1: scale, t: 0, wait: delay };
    invalidate();
  }, [x, y, z, vx, vy, vz, scale, delay, reducedMotion, invalidate]);

  useFrame((state, dt) => {
    const a = anim.current;
    const g = ref.current;
    if (!a || !g) return;
    state.invalidate();
    // A frame after a long pause (the first on-demand frame) shouldn't jump the part.
    const step = Math.min(dt, 1 / 30);
    if (a.wait > 0) {
      a.wait -= step;
      return;
    }
    a.t = Math.min(1, a.t + step / DURATION);
    const e = a.t < 0.5 ? 4 * a.t * a.t * a.t : 1 - Math.pow(-2 * a.t + 2, 3) / 2;
    if (a.via && a.split > 0 && e < a.split) g.position.lerpVectors(a.from, a.via, e / a.split);
    else if (a.via && a.split > 0) g.position.lerpVectors(a.via, a.to, a.split < 1 ? (e - a.split) / (1 - a.split) : 1);
    else g.position.lerpVectors(a.from, a.to, e);
    g.scale.setScalar(a.s0 + (a.s1 - a.s0) * e);
    if (a.t >= 1) anim.current = null;
  });

  return (
    <group ref={ref} position={initial.pos} scale={initial.scale}>
      {children}
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Leader lines: where each part's name sits when the device is pulled apart.
 * `a` is the point on the part (from its exploded position), `d` runs from
 * there to the label. Authored per part so the names fan out to the sides
 * instead of stacking on top of each other.
 * ------------------------------------------------------------------------- */

const LEADERS: Record<Device, Record<string, { a: V3; d: V3 }>> = {
  // Left of the stack: keyboard deck, cooler, memory, ports, motherboard and
  // the base. Right of it: screen, fan, Wi-Fi, storage and battery. The
  // processor's name sits in front. Checked at an 800 px and a 1100 px stage:
  // no two names overlap, and none sits on a part.
  laptop: {
    screen: { a: [1.5, 0.75, -0.15], d: [0.8, 0.3, 0] },
    keyboard: { a: [-1.55, 0.01, 0.55], d: [-0.85, 0.3, 0] },
    cooler: { a: [-0.15, 0.02, 0], d: [-2.0, 0.3, 0] },
    fan: { a: [0.3, 0.02, 0], d: [0.7, 0.28, 0] },
    cpu: { a: [0, 0.02, 0.15], d: [-0.45, 0, 0.95] },
    ram: { a: [-0.35, 0.02, 0], d: [-0.95, 0.2, 0] },
    ssd: { a: [0.4, 0.02, 0], d: [1.6, 0, 0.3] },
    wifi: { a: [0.15, 0.02, 0], d: [2.1, -0.12, 0] },
    board: { a: [-0.95, 0.02, 0.4], d: [-1.0, -0.1, 0.6] },
    ports: { a: [-0.07, 0, 0.1], d: [-0.6, 0.1, 0] },
    battery: { a: [1.2, 0.04, 0], d: [0.85, 0.16, 0.35] },
    bottom: { a: [-1.2, 0.01, 1.1], d: [-0.7, 0.25, 0.5] },
  },
  // The gaming PC is seen from the front-right, so "left on screen" is toward
  // -x and +z, and "right" toward +x and -z. Left: the exhaust fan, the
  // processor, the SSD and the power supply. Right: the radiator, the board,
  // the RAM, the graphics card, the intake fans and the case.
  desktop: {
    intake: { a: [0.09, 1.2, 0], d: [0.35, 0.35, -0.25] },
    exhaust: { a: [-0.09, 0.4, 0], d: [-0.9, -0.1, 0.65] },
    cooler: { a: [1.9, 0.97, 0.55], d: [0.5, 0.3, -0.36] },
    gpu: { a: [1.02, 0, 0.42], d: [0.55, -0.1, -0.4] },
    ram: { a: [0.09, 0.3, 0.13], d: [0.7, 0, -0.55] },
    ssd: { a: [-0.26, 0, 0.01], d: [-0.7, -0.1, 0.5] },
    cpu: { a: [-0.14, 0, 0.02], d: [-0.85, 0.05, 0.6] },
    board: { a: [0.8, 0.9, 0.02], d: [0.45, 0.35, -0.3] },
    psu: { a: [-0.46, -0.1, 0.5], d: [-0.4, -0.3, 0.3] },
    case: { a: [1.5, 3.3, 0.72], d: [0.5, 0.35, -0.35] },
  },
  phone: {
    screen: { a: [1.5, 0.02, 0], d: [0.6, 0.25, 0] },
    soc: { a: [0.17, 0.02, 0], d: [0.9, 0.15, 0.2] },
    memory: { a: [0.15, 0.02, 0], d: [0.95, 0.3, -0.1] },
    storage: { a: [-0.14, 0.02, 0], d: [-0.75, 0.3, 0] },
    cameras: { a: [-0.15, 0.06, 0], d: [-0.7, 0.15, 0.2] },
    board: { a: [0.1, 0.02, 0.6], d: [0.1, 0.15, 0.45] },
    battery: { a: [0.5, 0.04, 0.3], d: [0.4, 0.2, 0.4] },
    antennas: { a: [1.44, 0.04, -0.3], d: [0.6, 0.2, 0] },
    back: { a: [-1.4, 0.02, 0.7], d: [-0.5, 0.2, 0.4] },
  },
};

/**
 * On a phone-width stage (about 375 px) the long sideways leaders would put
 * names past the edge of the stage, where they'd be pushed back on top of the
 * parts. There, the leaders keep their direction but reach a third as far
 * sideways and a little higher, so names sit just off each part's edge.
 */
function leaderOf(device: Device, p: Part, narrow = false): { from: V3; to: V3 } {
  const l = LEADERS[device][p.id] ?? { a: [0, 0.05, 0] as V3, d: [0, 0.4, 0] as V3 };
  const from: V3 = [p.out[0] + l.a[0], p.out[1] + l.a[1], p.out[2] + l.a[2]];
  const d: V3 = narrow ? [l.d[0] * 0.35, l.d[1] + 0.12, l.d[2] * 0.6] : l.d;
  return { from, to: [from[0] + d[0], from[1] + d[1], from[2] + d[2]] };
}

/** True on a phone-width screen, where leader lines are kept short. */
function useNarrow() {
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const on = () => setNarrow(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return narrow;
}

/** Just above a part wherever it is now (closed, on the tray, or pulled apart). */
function labelSpot(device: Device, p: Part, t: Target): V3 {
  const e = extents(p.hits);
  const s = t.scale;
  const tilt = tiltOf(device, p.id);
  const top = e.y1 + 0.16;
  // The laptop lid leans back, so its top edge sits behind its hinge.
  const y = top * Math.cos(tilt);
  const z = e.cz + top * Math.sin(tilt);
  return [t.pos[0] + e.cx * s, t.pos[1] + y * s, t.pos[2] + z * s];
}

/** Thin lines from each part to its name, built once per device. */
function Leaders({ device, parts, color, narrow }: { device: Device; parts: Part[]; color: string; narrow: boolean }) {
  const { lines, dots } = useMemo(() => {
    const seg: number[] = [];
    const pts: number[] = [];
    for (const p of parts) {
      const { from, to } = leaderOf(device, p, narrow);
      seg.push(...from, ...to);
      pts.push(...from);
    }
    const lines = new THREE.BufferGeometry();
    lines.setAttribute("position", new THREE.Float32BufferAttribute(seg, 3));
    const dots = new THREE.BufferGeometry();
    dots.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return { lines, dots };
  }, [device, parts, narrow]);
  useEffect(
    () => () => {
      lines.dispose();
      dots.dispose();
    },
    [lines, dots]
  );
  return (
    <group>
      <lineSegments geometry={lines}>
        <lineBasicMaterial color={color} transparent opacity={0.75} depthWrite={false} />
      </lineSegments>
      <points geometry={dots}>
        <pointsMaterial color={color} size={0.05} sizeAttenuation depthWrite={false} />
      </points>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * The scene
 * ------------------------------------------------------------------------- */

export default function Computer3D({
  set,
  exploded,
  selected,
  highlight,
  named,
  challenge,
  palette,
  brand,
  reducedMotion,
  onPart,
  onSlot,
  onMiss,
}: ComputerViewProps) {
  const device = set.device;
  const laptop = device === "laptop";
  const desktop = device === "desktop";
  const narrow = useNarrow();
  // The bench is laid out in this round's order (parts already in aren't on it).
  const benchKey = challenge?.bench.join("|") ?? "";
  const tray = useMemo(() => {
    const order = benchKey ? benchKey.split("|") : [];
    const parts = order.length ? order.map((id) => set.parts.find((p) => p.id === id)).filter((p): p is Part => !!p) : loose(set);
    return trayLayout(parts, device);
  }, [set, device, benchKey]);
  const maxLayer = set.layers.length - 1;
  const phase = challenge?.phase ?? null;
  const placed = challenge?.placed ?? [];

  // What the pointer is over: a part, or an empty slot in the rebuild.
  const [hovered, setHovered] = useState<string | null>(null);
  const [hoveredSlot, setHoveredSlot] = useState<string | null>(null);
  const running = phase === "running";
  // Before the clock starts and after a win, the device is on show, not in play.
  const interactive = !challenge || running;
  const open = running ? loose(set).filter((p) => !placed.includes(p.id)) : [];
  const pending = challenge?.pending ?? null;
  // After a hint: the held part's outline, or a part on the bench that can go in now.
  const hintSlot = running && pending ? (challenge?.hint ?? null) : null;
  const hintPart = running && !pending ? (challenge?.hint ?? null) : null;
  // A part or slot can vanish under the pointer (placed, or the phase moved on)
  // without a pointer-out, so only count hovers on things still in play.
  const partHover = interactive ? hovered : null;
  const slotHover = hoveredSlot && open.some((p) => p.id === hoveredSlot) ? hoveredSlot : null;
  const pointing = !!(partHover || slotHover);
  useEffect(() => {
    if (!pointing) return;
    setCursor(true);
    return () => setCursor(false);
  }, [pointing]);
  useEffect(() => () => setCursor(false), []);

  // Names with leader lines once the parts have finished pulling apart.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSettled(exploded), exploded && !reducedMotion ? DURATION * 1000 + 350 : 0);
    return () => clearTimeout(t);
  }, [exploded, reducedMotion]);
  const leaders = exploded && settled && !challenge;

  // While the finds are open, only parts that have been tapped show a name
  // (and a leader line to it).
  const namedKey = named ? named.join("|") : "*";
  const isNamed = (id: string) => !named || named.includes(id);
  const namedParts = useMemo(
    () => (namedKey === "*" ? set.parts : set.parts.filter((p) => namedKey.split("|").includes(p.id))),
    [set, namedKey]
  );

  // With a part in hand, a tap that passes through that part's own outline
  // counts as that outline, even when another outline (the keyboard deck's
  // covers the cooler's) or a part already back in is in front of it.
  const slotUnder = (e: ThreeEvent<MouseEvent>, fallback: string) =>
    pending && e.intersections.some((hit) => hit.object.userData?.slot === pending) ? pending : fallback;

  // `via` whenever a part leaves its place inside or comes back to it (the
  // gaming PC's fans, radiator and power supply leave by the open side).
  const targetOf = (p: Part, i: number): Target & { delay: number; via?: V3 } => {
    if (challenge) {
      if (phase === "ready" || phase === "won" || p.base) {
        return { pos: p.home, scale: 1, delay: phase === "won" ? (maxLayer - p.layer) * 0.08 : 0, via: phase === "won" ? p.via : undefined };
      }
      if (placed.includes(p.id) || !tray[p.id]) return { pos: p.out, scale: 1, delay: 0 };
      return { ...tray[p.id], delay: i * 0.03, via: p.via };
    }
    return exploded
      ? { pos: p.out, scale: 1, delay: p.layer * 0.06, via: p.via }
      : { pos: p.home, scale: 1, delay: (maxLayer - p.layer) * 0.06, via: p.via };
  };
  // The gaming PC's glass side is on only while it's closed up: it comes off
  // at once, and goes back on once the parts have landed.
  const glassWanted = !exploded && (!challenge || phase === "ready" || phase === "won");
  const [glass, setGlass] = useState(glassWanted);
  useEffect(() => {
    const t = setTimeout(() => setGlass(glassWanted), glassWanted && !reducedMotion ? DURATION * 1000 + 300 : 0);
    return () => clearTimeout(t);
  }, [glassWanted, reducedMotion]);

  // The gaming PC keeps the bottom of the stage clear of parts, above the button bar.
  const insetBottom = desktop ? (exploded || challenge ? DESKTOP_INSET.apart : DESKTOP_INSET.closed) : 0;
  const insets = useMemo(() => (insetBottom ? { bottom: insetBottom } : undefined), [insetBottom]);

  const view = desktop
    ? challenge
      ? DESKTOP_VIEW.challenge
      : DESKTOP_VIEW.explore
    : laptop
    ? challenge
      ? { camera: [0, 8.2, 10.6] as V3, target: [0, 1.0, 0.9] as V3 }
      : { camera: [0, 6.2, 7.6] as V3, target: [0, 1.15, -0.3] as V3 }
    : challenge
      ? { camera: [0, 6.0, 7.6] as V3, target: [0, 0.8, 0.9] as V3 }
      : { camera: [0, 4.6, 5.6] as V3, target: [0, 0.95, 0] as V3 };

  const labels: SceneLabel[] = [];
  set.parts.forEach((p, i) => {
    const on = partHover === p.id || selected === p.id || highlight === p.id || pending === p.id;
    const tone = selected === p.id ? brand.primary : on ? palette.signal : undefined;
    if (!isNamed(p.id)) return;
    if (leaders) {
      labels.push({
        id: `lead-${p.id}`,
        position: leaderOf(device, p, narrow).to,
        // When names crowd a small stage, the one in hand stays.
        priority: on ? 2 : 0,
        content: (
          <Pill3D color={on ? palette.text : palette.muted} border={tone}>
            {p.name}
          </Pill3D>
        ),
      });
      return;
    }
    if (!on || !interactive) return;
    labels.push({
      id: `name-${p.id}`,
      position: labelSpot(device, p, targetOf(p, i)),
      priority: 2,
      content: (
        <Pill3D color={palette.text} border={tone ?? palette.line}>
          {p.name}
        </Pill3D>
      ),
    });
  });
  // On the gaming PC, picking a fan, the cooler or the case shows the air moving through it.
  const airflow = desktop && !challenge && !!selected && ["intake", "exhaust", "cooler", "case"].includes(selected);
  if (airflow) {
    for (const l of AIR_LABELS) {
      labels.push({
        id: l.id,
        position: l.at,
        priority: 1,
        content: (
          <Pill3D color={palette.signal} border={palette.signal}>
            {l.text}
          </Pill3D>
        ),
      });
    }
  }
  if (slotHover) {
    const p = set.parts.find((x) => x.id === slotHover);
    if (p) {
      labels.push({
        id: `slot-${p.id}`,
        position: labelSpot(device, p, { pos: p.out, scale: 1 }),
        content: (
          <Pill3D color={pending ? palette.signal : palette.muted} border={pending ? palette.signal : palette.line}>
            {p.clue}
          </Pill3D>
        ),
      });
    }
  }

  return (
    <Stage3D
      palette={palette}
      label={challenge ? COPY.stage.rebuild(set.noun) : COPY.stage.explore(set.noun, exploded)}
      camera={view.camera}
      target={view.target}
      fov={38}
      minDistance={desktop ? 5 : laptop ? 4 : 3}
      maxDistance={desktop ? 24 : laptop ? 18 : 14}
      onMiss={onMiss}
      labels={labels}
      // Only the laptop's and the gaming PC's fans turn on their own; parts in motion ask for frames themselves.
      animating={(laptop || desktop) && !reducedMotion}
      insets={insets}
      // The gaming PC's soft shadow sits on its desk mat's cloth.
      shadow={desktop ? { y: DESKTOP_FLOOR + 0.002, size: 18, opacity: 0.55 } : { y: 0, size: laptop ? 16 : 12, opacity: 0.45 }}
    >
      <StageFloor radius={14} color={palette.panel} y={0} />
      {/* The gaming PC stands on a desk mat under its own studio lights; the others on an anti-static work mat */}
      {desktop ? (
        <>
          <DesktopLights palette={palette} />
          <DeskMat brand={brand} />
        </>
      ) : (
        <WorkMat size={laptop ? [6.4, 4.2] : [4.6, 2.6]} position={[0, 0, laptop ? -0.4 : 0]} palette={palette} />
      )}
      {challenge && desktop && <DesktopTrayMat palette={palette} />}
      {challenge && !desktop && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, laptop ? 3.15 : 2.4]}>
          <planeGeometry args={laptop ? [9.2, 2.7] : [5.4, 2.3]} />
          <meshStandardMaterial color={palette.raised} roughness={0.9} transparent opacity={0.7} />
        </mesh>
      )}
      {airflow && <Airflow color={palette.signal} />}

      {set.parts.map((p, i) => {
        const t = targetOf(p, i);
        const state: NodeState = running
          ? pending === p.id || hintPart === p.id
            ? "pending"
            : "idle"
          : selected === p.id
            ? "selected"
            : highlight === p.id
              ? "lit"
              : "idle";
        return (
          <PartNode
            key={`${device}-${p.id}`}
            part={p}
            device={device}
            target={t}
            state={state}
            hovered={partHover === p.id}
            interactive={interactive}
            reducedMotion={reducedMotion}
            palette={palette}
            brand={brand}
            glass={glass}
            apart={leaders}
            onClick={(e) => {
              // A part already back in can sit in front of the outline the held part belongs in.
              if (running && pending && placed.includes(p.id) && slotUnder(e, "") === pending) onSlot(pending);
              else onPart(p.id);
            }}
            onHover={(on) => setHovered((h) => (on ? p.id : h === p.id ? null : h))}
          />
        );
      })}

      {leaders && <Leaders device={device} parts={namedParts} color={palette.muted} narrow={narrow} />}

      {open.map((p) => (
        <SlotGhost
          key={`slot-${p.id}`}
          part={p}
          device={device}
          state={challenge?.flash === p.id ? "bad" : hintSlot === p.id ? "hint" : pending ? "armed" : "idle"}
          hovered={slotHover === p.id}
          palette={palette}
          onClick={(e) => onSlot(slotUnder(e, p.id))}
          onHover={(on) => setHoveredSlot((h) => (on ? p.id : h === p.id ? null : h))}
        />
      ))}
    </Stage3D>
  );
}

type NodeState = "idle" | "selected" | "lit" | "pending";

function PartNode({
  part,
  device,
  target,
  state,
  hovered,
  interactive,
  reducedMotion,
  palette,
  brand,
  glass,
  apart,
  onClick,
  onHover,
}: {
  part: Part;
  device: Device;
  target: Target & { delay: number; via?: V3 };
  state: NodeState;
  hovered: boolean;
  interactive: boolean;
  reducedMotion: boolean;
  palette: ScenePalette;
  brand: SceneBrand;
  /** The gaming PC's glass side is on. */
  glass: boolean;
  /** Pulled apart and settled: a part that opens into its layers (the graphics card) does, and its tap area grows to match. */
  apart: boolean;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
  onHover: (on: boolean) => void;
}) {
  const lit = state === "selected" ? brand.primary : state === "lit" || state === "pending" ? palette.signal : null;
  // Hover gets a quieter rim than a selection, so selected things stay the brightest.
  const color = lit ?? (hovered ? palette.text : null);
  const fill = lit ? (hovered ? 0.2 : 0.14) : 0.07;
  return (
    <Rig to={target.pos} via={target.via} scale={target.scale} delay={target.delay} reducedMotion={reducedMotion}>
      <group rotation={[tiltOf(device, part.id), 0, 0]}>
        {device === "laptop" ? (
          <LaptopPart id={part.id} palette={palette} brand={brand} reducedMotion={reducedMotion} />
        ) : device === "desktop" ? (
          <DesktopPart id={part.id} brand={brand} palette={palette} reducedMotion={reducedMotion} glass={glass} apart={apart} />
        ) : (
          <PhonePart id={part.id} palette={palette} brand={brand} />
        )}
        {(apart && part.apartHits ? part.apartHits : part.hits).map((h, i) => {
          const handlers = interactive
            ? {
                onClick: (e: ThreeEvent<MouseEvent>) => {
                  if (e.delta > 6) return;
                  e.stopPropagation();
                  onClick(e);
                },
                onPointerOver: (e: ThreeEvent<PointerEvent>) => {
                  e.stopPropagation();
                  onHover(true);
                },
                onPointerOut: () => onHover(false),
              }
            : {};
          // A phone's chips are a few millimeters across, so each gets an
          // invisible fingertip-size target around it (about 44 px on a phone).
          // The gaming PC's chips, sticks and fans stand upright, so theirs grows
          // every way (not the case's thin panels, which would cover what's inside).
          const pick: V3 | null =
            device === "phone"
              ? [Math.max(h.size[0] + 0.06, PHONE_TAP), h.size[1] + 0.06, Math.max(h.size[2] + 0.06, PHONE_TAP)]
              : device === "desktop" && !part.base && Math.min(h.size[0], h.size[1]) < DESKTOP_TAP
                ? [Math.max(h.size[0] + 0.06, DESKTOP_TAP), Math.max(h.size[1] + 0.06, DESKTOP_TAP), Math.max(h.size[2] + 0.06, DESKTOP_TAP * 0.6)]
                : null;
          return (
            <group key={i} position={h.at ?? ZERO}>
              <mesh {...(pick ? {} : handlers)}>
                <boxGeometry args={[h.size[0] + 0.06, h.size[1] + 0.06, h.size[2] + 0.06]} />
                <meshBasicMaterial color={color ?? "#FFFFFF"} transparent opacity={color ? fill : 0} depthWrite={false} />
                {color && <Edges color={color} />}
              </mesh>
              {pick && (
                <mesh {...handlers}>
                  <boxGeometry args={pick} />
                  <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
                </mesh>
              )}
            </group>
          );
        })}
      </group>
    </Rig>
  );
}

/** An empty slot in the rebuild: an outline of the part, where it floats in the exploded view. */
function SlotGhost({
  part,
  device,
  state,
  hovered,
  palette,
  onClick,
  onHover,
}: {
  part: Part;
  device: Device;
  state: "idle" | "armed" | "hint" | "bad";
  hovered: boolean;
  palette: ScenePalette;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
  onHover: (on: boolean) => void;
}) {
  const color =
    state === "bad"
      ? palette.danger
      : state === "hint"
        ? palette.ok
        : state === "armed"
          ? palette.signal
          : hovered
            ? palette.text
            : palette.muted;
  const fill = state === "idle" ? (hovered ? 0.12 : 0.06) : state === "hint" ? 0.34 : hovered ? 0.26 : 0.14;
  return (
    <group position={part.out} rotation={[tiltOf(device, part.id), 0, 0]}>
      {part.hits.map((h, i) => (
        <mesh
          key={i}
          position={h.at ?? ZERO}
          // Read by slotUnder, to find the held part's own outline behind another.
          userData={{ slot: part.id }}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            if (e.delta > 6) return;
            e.stopPropagation();
            onClick(e);
          }}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            onHover(true);
          }}
          onPointerOut={() => onHover(false)}
        >
          <boxGeometry args={[h.size[0] + 0.04, Math.max(0.04, h.size[1]), h.size[2] + 0.04]} />
          <meshBasicMaterial color={color} transparent opacity={fill} depthWrite={false} />
          <Edges color={color} />
        </mesh>
      ))}
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Screens: a soft wallpaper in the brand's colors
 * ------------------------------------------------------------------------- */

function useWallpaper(brand: SceneBrand, palette: ScenePalette, w: number, h: number) {
  const tex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#0B0D12");
      g.addColorStop(1, palette.bg);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const r1 = ctx.createRadialGradient(w * 0.25, h * 0.3, 0, w * 0.25, h * 0.3, w * 0.6);
      r1.addColorStop(0, `${brand.primary}B0`);
      r1.addColorStop(1, `${brand.primary}00`);
      ctx.fillStyle = r1;
      ctx.fillRect(0, 0, w, h);
      const r2 = ctx.createRadialGradient(w * 0.85, h * 0.85, 0, w * 0.85, h * 0.85, w * 0.5);
      r2.addColorStop(0, `${brand.accent}70`);
      r2.addColorStop(1, `${brand.accent}00`);
      ctx.fillStyle = r2;
      ctx.fillRect(0, 0, w, h);
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [brand.primary, brand.accent, palette.bg, w, h]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

/** Rounded rectangle path on a 2D canvas. */
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * The laptop's screen: a desktop with a menu bar, a dock, and an "About this
 * laptop" window listing the same specs the lesson asks about, so the screen
 * teaches too. Dark mode, so it glows without blowing out.
 */
function useDesktop(brand: SceneBrand, palette: ScenePalette) {
  const tex = useMemo(() => {
    const w = 1280;
    const h = 800;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      // Wallpaper: deep base, two soft color fields and a sweeping ribbon.
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#0A0C11");
      g.addColorStop(1, palette.bg);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (const [x, y, r, c, a] of [
        [0.18, 0.25, 0.7, brand.primary, "90"],
        [0.92, 0.95, 0.6, brand.accent, "60"],
      ] as const) {
        const rg = ctx.createRadialGradient(w * x, h * y, 0, w * x, h * y, w * r);
        rg.addColorStop(0, `${c}${a}`);
        rg.addColorStop(1, `${c}00`);
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        ctx.strokeStyle = `${brand.accent}${(0x18 + i * 3).toString(16)}`;
        ctx.beginPath();
        ctx.moveTo(-40, h * 0.72 + i * 9);
        ctx.bezierCurveTo(w * 0.3, h * 0.35 + i * 14, w * 0.62, h * 1.05 - i * 6, w + 40, h * 0.42 + i * 11);
        ctx.stroke();
      }

      // Menu bar.
      ctx.fillStyle = "rgba(10,11,14,0.55)";
      ctx.fillRect(0, 0, w, 34);
      ctx.fillStyle = "#E9E6DF";
      ctx.font = "600 17px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.fillText(COPY.screen.menu, 22, 17);
      ctx.textAlign = "right";
      ctx.fillText(COPY.screen.clock, w - 22, 17);
      ctx.textAlign = "left";

      // "About this laptop" window.
      const wx = w * 0.5 - 250;
      const wy = 170;
      ctx.shadowColor = "rgba(0,0,0,0.55)";
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 14;
      ctx.fillStyle = "#1C1E24";
      roundRect(ctx, wx, wy, 500, 330, 18);
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.fillStyle = "#2A2D35";
      roundRect(ctx, wx, wy, 500, 44, 18);
      ctx.fill();
      ctx.fillRect(wx, wy + 26, 500, 18);
      ["#FF5F57", "#FEBC2E", "#28C840"].forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(wx + 24 + i * 22, wy + 22, 7, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = "#F2EFE8";
      ctx.font = "700 30px system-ui, sans-serif";
      ctx.fillText(COPY.screen.about, wx + 32, wy + 88);
      COPY.screen.rows.forEach(([k, v], i) => {
        const y = wy + 140 + i * 38;
        ctx.font = "500 20px system-ui, sans-serif";
        ctx.fillStyle = "#9A968C";
        ctx.fillText(k, wx + 32, y);
        ctx.fillStyle = "#F2EFE8";
        ctx.font = "600 20px system-ui, sans-serif";
        ctx.fillText(v, wx + 200, y);
      });

      // Dock.
      ctx.fillStyle = "rgba(30,32,38,0.7)";
      roundRect(ctx, w * 0.5 - 260, h - 92, 520, 74, 22);
      ctx.fill();
      const icons = [brand.primary, "#3E8EF7", "#34C759", "#FF9F0A", "#AF52DE", "#FF375F", brand.accent];
      icons.forEach((c, i) => {
        const x = w * 0.5 - 230 + i * 70;
        const ig = ctx.createLinearGradient(x, h - 80, x, h - 30);
        ig.addColorStop(0, c);
        ig.addColorStop(1, "#111");
        ctx.fillStyle = ig;
        roundRect(ctx, x, h - 80, 52, 52, 13);
        ctx.fill();
      });
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [brand.primary, brand.accent, palette.bg]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

/* ----------------------------------------------------------------------------
 * Laptop parts, each centered on its own origin (the lid on its hinge)
 * ------------------------------------------------------------------------- */

function LaptopPart({ id, palette, brand, reducedMotion }: { id: string; palette: ScenePalette; brand: SceneBrand; reducedMotion: boolean }) {
  switch (id) {
    case "screen":
      return <Lid palette={palette} brand={brand} />;
    case "keyboard":
      return (
        <group>
          {/* A soft, nearly full-round edge: a tight bevel catches the overhead light as a hard bright line. */}
          <RoundedBox args={[3.2, 0.06, 2.2]} radius={0.028} smoothness={4}>
            <meshStandardMaterial {...M.aluminum} />
          </RoundedBox>
          <mesh position={[0, 0.031, -0.47]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.78, 0.98]} />
            <meshStandardMaterial color="#2A2C30" roughness={0.7} />
          </mesh>
          <Keys />
          <SpeakerGrilles />
          <mesh position={[0, 0.031, 0.55]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.1, 0.66]} />
            <meshStandardMaterial color="#B2B7BD" metalness={0.7} roughness={0.5} />
          </mesh>
        </group>
      );
    case "cooler":
      return <Cooler />;
    case "fan":
      return <Fan reducedMotion={reducedMotion} />;
    case "cpu":
      return <LaptopCpu />;
    case "ram":
      return <RamSticks />;
    case "ssd":
      return <SsdStick />;
    case "wifi":
      return <WifiCard />;
    case "board":
      return (
        <group>
          <mesh>
            <boxGeometry args={[2.0, 0.025, 0.9]} />
            <meshStandardMaterial color={PCB} roughness={0.55} />
          </mesh>
          {[
            [-0.12, 0.3, 0.1, 0.08],
            [-0.12, -0.32, 0.08, 0.1],
            [0.42, -0.1, 0.14, 0.1],
            [0.64, 0.02, 0.08, 0.08],
            [0.88, 0.02, 0.1, 0.12],
            [0.3, -0.33, 0.12, 0.08],
          ].map(([x, z, w, d]) => (
            <mesh key={`${x}${z}`} position={[x, 0.018, z]}>
              <boxGeometry args={[w, 0.012, d]} />
              <meshStandardMaterial {...CHIP} />
            </mesh>
          ))}
          {/* Copper traces between the processor and memory */}
          {[-0.06, 0, 0.06].map((z) => (
            <mesh key={z} position={[-0.12, 0.0128, z]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.36, 0.008]} />
              <meshStandardMaterial {...GOLD} />
            </mesh>
          ))}
          {[
            [-0.94, -0.4],
            [0.94, -0.4],
            [-0.94, 0.4],
            [0.94, 0.4],
          ].map(([x, z]) => (
            <mesh key={`${x}${z}`} position={[x, 0.013, z]}>
              <cylinderGeometry args={[0.03, 0.03, 0.004, 16]} />
              <meshStandardMaterial {...M.steel} />
            </mesh>
          ))}
        </group>
      );
    case "ports":
      return (
        <group>
          <mesh>
            <boxGeometry args={[0.08, 0.1, 0.76]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          {(
            [
              [-0.26, 0.11, 0.035],
              [-0.08, 0.15, 0.06],
              [0.12, 0.17, 0.06],
            ] as const
          ).map(([z, w, h]) => (
            <mesh key={z} position={[-0.042, 0, z]} rotation={[0, -Math.PI / 2, 0]}>
              <planeGeometry args={[w, h]} />
              <meshBasicMaterial color="#060607" />
            </mesh>
          ))}
          <mesh position={[-0.042, 0, 0.3]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.028, 0.028, 0.004, 16]} />
            <meshBasicMaterial color="#060607" />
          </mesh>
        </group>
      );
    case "battery":
      return <LaptopBattery />;
    case "bottom":
      return (
        <group>
          <RoundedBox args={[3.2, 0.02, 2.2]} radius={0.008} smoothness={2} position={[0, -0.03, 0]}>
            <meshStandardMaterial {...SHELL} />
          </RoundedBox>
          {/* Side walls, tall enough to meet the keyboard deck so no lit slit
              shows around the closed base. Front, back and right are solid. */}
          {(
            [
              [0, -1.1 + WALL / 2, 3.2, WALL],
              [0, 1.1 - WALL / 2, 3.2, WALL],
              [1.6 - WALL / 2, 0, WALL, 2.2],
            ] as const
          ).map(([x, z, w, d]) => (
            <mesh key={`${x}${z}`} position={[x, (WALL_TOP + WALL_BOTTOM) / 2, z]}>
              <boxGeometry args={[w, WALL_TOP - WALL_BOTTOM, d]} />
              <meshStandardMaterial {...SHELL} />
            </mesh>
          ))}
          {/* The left wall has a window where the ports show through: a strip
              below it, a strip above, and a piece at each end. The window is a
              little smaller than the port block behind it. */}
          {(
            [
              [-0.01, 0.06, 0, 2.2],
              [0.115, 0.03, 0, 2.2],
              [0.06, 0.08, -1.005, 0.19],
              [0.06, 0.08, 0.455, 1.29],
            ] as const
          ).map(([y, h, z, d]) => (
            <mesh key={`${y}${z}`} position={[-1.6 + WALL / 2, y, z]}>
              <boxGeometry args={[WALL, h, d]} />
              <meshStandardMaterial {...SHELL} />
            </mesh>
          ))}
          {/* Vent slots behind the fan, facing out of the back wall */}
          {Array.from({ length: 9 }, (_, i) => (
            <mesh key={i} position={[0.78 + i * 0.07, 0.005, -1.101]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[0.035, 0.05]} />
              <meshBasicMaterial color="#0B0C0E" />
            </mesh>
          ))}
        </group>
      );
    default:
      return null;
  }
}

/** The processor: a die on a green substrate, ringed with tiny capacitors. */
function LaptopCpu() {
  return (
    <group>
      <mesh position={[0, -0.008, 0]}>
        <boxGeometry args={[0.32, 0.014, 0.32]} />
        <meshStandardMaterial color="#20402F" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.006, 0]}>
        <boxGeometry args={[0.2, 0.014, 0.15]} />
        <meshStandardMaterial color="#9AA0A8" metalness={0.9} roughness={0.2} />
      </mesh>
      {[-0.125, 0.125].flatMap((x) =>
        [-0.09, -0.03, 0.03, 0.09].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.0, z]}>
            <boxGeometry args={[0.018, 0.008, 0.03]} />
            <meshStandardMaterial color="#8C6B3E" metalness={0.6} roughness={0.4} />
          </mesh>
        ))
      )}
    </group>
  );
}

/** Two SO-DIMM sticks: memory chips, a label, and gold fingers split by the key notch. */
function RamSticks() {
  const label = useSticker(COPY.stickers.ram, 256, 48);
  return (
    <group>
      {[-0.17, 0.17].map((z) => (
        <group key={z} position={[0, 0, z]}>
          <mesh>
            <boxGeometry args={[0.68, 0.012, 0.3]} />
            <meshStandardMaterial color="#1F5A3E" roughness={0.6} />
          </mesh>
          {[-0.24, -0.08, 0.08, 0.24].map((x) => (
            <mesh key={x} position={[x, 0.011, 0.02]}>
              <boxGeometry args={[0.12, 0.01, 0.11]} />
              <meshStandardMaterial {...CHIP} />
            </mesh>
          ))}
          <mesh position={[0, 0.0065, 0.11]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.5, 0.05]} />
            <meshStandardMaterial map={label} roughness={0.7} />
          </mesh>
          {/* Gold fingers with the off-center notch that keys the stick to its slot */}
          {(
            [
              [-0.3, 0.05],
              [0.08, 0.3],
            ] as const
          ).map(([x0, x1]) => (
            <mesh key={x0} position={[(x0 + x1) / 2, 0.007, -0.135]}>
              <boxGeometry args={[x1 - x0, 0.004, 0.025]} />
              <meshStandardMaterial {...GOLD} />
            </mesh>
          ))}
          {/* Side notches where the slot's latches hold it */}
          {[-1, 1].map((sx) => (
            <mesh key={sx} position={[sx * 0.335, 0, -0.02]}>
              <boxGeometry args={[0.012, 0.014, 0.04]} />
              <meshStandardMaterial color="#0E0F11" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** An M.2 2280 SSD: flash chips under a label, a controller, the M-key notch, and the screw notch. */
function SsdStick() {
  const label = useSticker(COPY.stickers.ssd, 320, 80);
  return (
    <group>
      <mesh>
        <boxGeometry args={[0.8, 0.012, 0.22]} />
        <meshStandardMaterial color="#1A1C22" roughness={0.6} />
      </mesh>
      {[-0.12, 0.14].map((x) => (
        <mesh key={x} position={[x, 0.011, 0]}>
          <boxGeometry args={[0.2, 0.01, 0.15]} />
          <meshStandardMaterial {...CHIP} />
        </mesh>
      ))}
      <mesh position={[0.32, 0.009, 0]}>
        <boxGeometry args={[0.1, 0.006, 0.12]} />
        <meshStandardMaterial {...CHIP} />
      </mesh>
      {/* The label sticker over the flash chips */}
      <mesh position={[0.01, 0.0165, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.5, 0.125]} />
        <meshStandardMaterial map={label} roughness={0.65} />
      </mesh>
      {/* Gold fingers, split by the M-key notch */}
      {(
        [
          [-0.09, 0.04],
          [0.055, 0.09],
        ] as const
      ).map(([z0, z1]) => (
        <mesh key={z0} position={[-0.385, 0.007, (z0 + z1) / 2]}>
          <boxGeometry args={[0.025, 0.004, z1 - z0]} />
          <meshStandardMaterial {...GOLD} />
        </mesh>
      ))}
      <mesh position={[0.39, 0.01, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.012, 16]} />
        <meshStandardMaterial {...M.steel} />
      </mesh>
    </group>
  );
}

/** The Wi-Fi card under its shield, with two antenna leads running back toward the lid. */
function WifiCard() {
  const leads = useMemo(
    () =>
      [-0.05, 0.05].map((z, i) => {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.13, 0.02, z),
          new THREE.Vector3(0.2, 0.03, z - 0.06),
          new THREE.Vector3(0.19 + i * 0.04, 0.03, -0.17),
          new THREE.Vector3(0.15 + i * 0.08, 0.028, -0.25),
        ]);
        return new THREE.TubeGeometry(curve, 24, 0.008, 6, false);
      }),
    []
  );
  useEffect(() => () => leads.forEach((g) => g.dispose()), [leads]);
  return (
    <group>
      <mesh>
        <boxGeometry args={[0.3, 0.012, 0.22]} />
        <meshStandardMaterial color="#1A1C22" roughness={0.6} />
      </mesh>
      <mesh position={[0.02, 0.014, 0]}>
        <boxGeometry args={[0.18, 0.016, 0.16]} />
        <meshStandardMaterial {...M.steel} />
      </mesh>
      {[-0.05, 0.05].map((z) => (
        <mesh key={z} position={[0.13, 0.012, z]}>
          <cylinderGeometry args={[0.014, 0.014, 0.012, 12]} />
          <meshStandardMaterial {...GOLD} />
        </mesh>
      ))}
      {leads.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color={i === 0 ? "#141416" : "#8A8E95"} roughness={0.55} />
        </mesh>
      ))}
      <mesh position={[-0.145, 0.007, 0]}>
        <boxGeometry args={[0.02, 0.004, 0.16]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
    </group>
  );
}

/** Six flat pouch cells under a smoked wrapper, with a label and the cable to the board. */
function LaptopBattery() {
  const label = useSticker(COPY.stickers.battery, 320, 80);
  return (
    <group>
      {[-0.8, 0, 0.8].flatMap((x) =>
        [-0.19, 0.19].map((z) => (
          <RoundedBox key={`${x}${z}`} args={[0.76, 0.05, 0.36]} radius={0.014} smoothness={2} position={[x, -0.004, z]}>
            <meshStandardMaterial color="#9AA0A8" metalness={0.6} roughness={0.35} />
          </RoundedBox>
        ))
      )}
      {/* The wrapper: a smoked film the cells show through */}
      <RoundedBox args={[2.42, 0.066, 0.8]} radius={0.02} smoothness={2}>
        <meshPhysicalMaterial color="#1A222C" roughness={0.3} metalness={0.1} clearcoat={0.6} transparent opacity={0.62} depthWrite={false} />
      </RoundedBox>
      <mesh position={[0.35, 0.0335, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.8, 0.2]} />
        <meshStandardMaterial map={label} roughness={0.65} />
      </mesh>
      {/* Flat cable and connector to the motherboard */}
      <mesh position={[0, 0.02, -0.44]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.12, 0.12]} />
        <meshStandardMaterial color="#C98A2E" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.02, -0.52]}>
        <boxGeometry args={[0.2, 0.03, 0.06]} />
        <meshStandardMaterial {...CHIP} />
      </mesh>
    </group>
  );
}

/** Speaker grilles either side of the keys: fields of small holes, instanced. */
function SpeakerGrilles() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const holes = useMemo(() => {
    const out: [number, number][] = [];
    for (const side of [-1, 1]) {
      for (let c = 0; c < 3; c++) {
        for (let r = 0; r < 16; r++) {
          out.push([side * (1.44 + c * 0.045), -0.92 + r * 0.06 + (c % 2) * 0.03]);
        }
      }
    }
    return out;
  }, []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    o.rotation.x = -Math.PI / 2;
    holes.forEach(([x, z], i) => {
      o.position.set(x, 0, z);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [holes]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, holes.length]} position={[0, 0.0312, 0]}>
      <circleGeometry args={[0.011, 10]} />
      <meshBasicMaterial color="#0B0C0E" />
    </instancedMesh>
  );
}

function Lid({ palette, brand }: { palette: ScenePalette; brand: SceneBrand }) {
  const tex = useDesktop(brand, palette);
  return (
    <group>
      <RoundedBox args={[3.2, 2.1, 0.035]} radius={0.015} smoothness={4} position={[0, 1.05, -0.018]}>
        <meshStandardMaterial {...M.aluminum} />
      </RoundedBox>
      <mesh position={[0, 1.05, 0.0005]}>
        <planeGeometry args={[3.12, 2.03]} />
        <meshStandardMaterial {...M.gloss} />
      </mesh>
      <mesh position={[0, 1.02, 0.002]}>
        <planeGeometry args={[2.98, 1.86]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      <mesh position={[0, 2.0, 0.002]}>
        <circleGeometry args={[0.018, 16]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
    </group>
  );
}

function keyLayout() {
  const keys: { x: number; z: number; w: number; d: number }[] = [];
  const rows: number[][] = [
    Array(14).fill(0.17),
    Array(14).fill(0.17),
    [0.26, ...Array(12).fill(0.17), 0.26],
    [0.31, ...Array(11).fill(0.17), 0.4],
    [0.4, ...Array(10).fill(0.17), 0.5],
    [0.17, 0.17, 0.17, 0.22, 1.02, 0.22, 0.17, 0.17, 0.17],
  ];
  rows.forEach((widths, r) => {
    const gap = 0.02;
    const total = widths.reduce((s, w) => s + w, 0) + gap * (widths.length - 1);
    let x = -total / 2;
    const z = -0.88 + r * 0.155;
    const d = r === 0 ? 0.08 : 0.13;
    for (const w of widths) {
      keys.push({ x: x + w / 2, z, w, d });
      x += w + gap;
    }
  });
  return keys;
}

function Keys() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const keys = useMemo(() => keyLayout(), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    keys.forEach((k, i) => {
      o.position.set(k.x, 0, k.z);
      o.scale.set(k.w, 1, k.d);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [keys]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, keys.length]} position={[0, 0.04, 0]}>
      <boxGeometry args={[1, 0.016, 1]} />
      <meshStandardMaterial color="#1B1C1F" roughness={0.6} />
    </instancedMesh>
  );
}

function Cooler() {
  const tube = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.016, 0),
      new THREE.Vector3(0.5, 0.016, -0.1),
      new THREE.Vector3(1.05, 0.016, -0.34),
      new THREE.Vector3(1.4, 0.016, -0.42),
    ]);
    return new THREE.TubeGeometry(curve, 48, 0.024, 10, false);
  }, []);
  useEffect(() => () => tube.dispose(), [tube]);
  return (
    <group>
      <mesh>
        <boxGeometry args={[0.36, 0.02, 0.36]} />
        <meshStandardMaterial {...COPPER} />
      </mesh>
      <mesh geometry={tube}>
        <meshStandardMaterial {...COPPER} />
      </mesh>
      {/* Fin stack by the vent */}
      {Array.from({ length: 16 }, (_, i) => (
        <mesh key={i} position={[1.05 + i * 0.04, 0.0, -0.43]}>
          <boxGeometry args={[0.012, 0.08, 0.1]} />
          <meshStandardMaterial {...M.aluminum} />
        </mesh>
      ))}
    </group>
  );
}

function Fan({ reducedMotion }: { reducedMotion: boolean }) {
  const blades = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (blades.current && !reducedMotion) blades.current.rotation.y += dt * 6;
  });
  return (
    <group>
      <mesh position={[0, -0.035, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 0.008, 40]} />
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.3, 0.3, 0.075, 40, 1, true]} />
        <meshStandardMaterial {...M.blackPlastic} side={THREE.DoubleSide} />
      </mesh>
      {/* Outlet toward the fins */}
      <mesh position={[0, 0, -0.27]}>
        <boxGeometry args={[0.3, 0.075, 0.14]} />
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>
      <group ref={blades}>
        <mesh>
          <cylinderGeometry args={[0.09, 0.09, 0.06, 24]} />
          <meshStandardMaterial color="#2A2C30" roughness={0.5} />
        </mesh>
        {Array.from({ length: 13 }, (_, i) => {
          const a = (i / 13) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18]} rotation={[0, -a + 0.5, 0]}>
              <boxGeometry args={[0.012, 0.055, 0.16]} />
              <meshStandardMaterial color="#3A3D42" roughness={0.5} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Phone parts (lying face up, twice life size)
 * ------------------------------------------------------------------------- */

/** A flat rounded rectangle, w by d, rounded r at the corners: the outline of a phone. */
function roundedRect(w: number, d: number, r: number, hole?: { w: number; d: number; r: number }) {
  const shape = (sw: number, sd: number, sr: number, path: THREE.Shape | THREE.Path) => {
    const x = -sw / 2;
    const y = -sd / 2;
    path.moveTo(x + sr, y);
    path.lineTo(x + sw - sr, y);
    path.quadraticCurveTo(x + sw, y, x + sw, y + sr);
    path.lineTo(x + sw, y + sd - sr);
    path.quadraticCurveTo(x + sw, y + sd, x + sw - sr, y + sd);
    path.lineTo(x + sr, y + sd);
    path.quadraticCurveTo(x, y + sd, x, y + sd - sr);
    path.lineTo(x, y + sr);
    path.quadraticCurveTo(x, y, x + sr, y);
    return path;
  };
  const outer = shape(w, d, r, new THREE.Shape()) as THREE.Shape;
  if (hole) outer.holes.push(shape(hole.w, hole.d, hole.r, new THREE.Path()));
  return outer;
}

/** A rounded slab h thick, centered on its origin, lying flat (its outline in x and z). */
function useSlab(w: number, d: number, r: number, h: number, hole?: { w: number; d: number; r: number }, bevel = 0.006) {
  const hw = hole?.w ?? 0;
  const hd = hole?.d ?? 0;
  const hr = hole?.r ?? 0;
  const geo = useMemo(() => {
    // The bevel grows the outline by its size (and shrinks a hole), so draw the outline that much smaller.
    const b2 = bevel * 2;
    const g = new THREE.ExtrudeGeometry(roundedRect(w - b2, d - b2, Math.max(0.001, r - bevel), hole ? { w: hw + b2, d: hd + b2, r: hr + bevel } : undefined), {
      depth: Math.max(0.001, h - bevel * 2),
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
      curveSegments: 10,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -h / 2 + bevel, 0);
    return g;
    // The hole is read from its numbers, so a new object with the same size doesn't rebuild it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, d, r, h, hw, hd, hr, bevel]);
  useEffect(() => () => geo.dispose(), [geo]);
  return geo;
}

/** Tiny capacitors and resistors around a chip: a scatter of beige and dark specks. */
function Passives({ spots }: { spots: [number, number][] }) {
  return (
    <>
      {spots.map(([x, z], i) => (
        <mesh key={i} position={[x, 0.004, z]}>
          <boxGeometry args={[0.022, 0.012, 0.012]} />
          <meshStandardMaterial color={i % 3 === 0 ? "#2A2C30" : "#B79A6A"} metalness={0.3} roughness={0.5} />
        </mesh>
      ))}
    </>
  );
}

const PHONE_GLASS = { color: "#0B0C0E", metalness: 0.1, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05 } as const;
const PHONE_FRAME = { color: "#AEB3BA", metalness: 0.92, roughness: 0.32 } as const;
const PHONE_BACK = { color: "#1C2128", metalness: 0.25, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.15 } as const;

function PhonePart({ id, palette, brand }: { id: string; palette: ScenePalette; brand: SceneBrand }) {
  switch (id) {
    case "screen":
      return <PhoneScreen palette={palette} brand={brand} />;
    case "soc":
      return <PhoneSoc />;
    case "memory":
      return <PhoneChip lines={COPY.stickers.phoneRam} w={0.26} d={0.22} />;
    case "storage":
      return <PhoneChip lines={COPY.stickers.phoneNand} w={0.24} d={0.3} />;
    case "cameras":
      return <PhoneCameras />;
    case "board":
      return <PhoneBoard />;
    case "battery":
      return <PhoneBattery />;
    case "antennas":
      return (
        <group>
          {[-1.4, 1.4].map((x) => (
            <group key={x} position={[x, 0, 0]}>
              <RoundedBox args={[0.08, 0.08, 1.24]} radius={0.015} smoothness={2}>
                <meshStandardMaterial color="#B08D57" metalness={0.85} roughness={0.3} />
              </RoundedBox>
              {/* The plastic breaks that split the metal band into separate antennas */}
              {[-0.3, 0.3].map((z) => (
                <mesh key={z} position={[0, 0, z]}>
                  <boxGeometry args={[0.085, 0.085, 0.04]} />
                  <meshStandardMaterial {...M.blackPlastic} />
                </mesh>
              ))}
              {/* Spring contacts that press onto the board */}
              {[-0.5, 0, 0.5].map((z) => (
                <mesh key={z} position={[-Math.sign(x) * 0.05, 0.02, z]}>
                  <boxGeometry args={[0.03, 0.012, 0.05]} />
                  <meshStandardMaterial {...GOLD} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      );
    case "back":
      return <PhoneBack />;
    default:
      return null;
  }
}

/** The system on a chip: a polished lid on a green substrate, ringed with passives. */
function PhoneSoc() {
  return (
    <group>
      <mesh position={[0, -0.006, 0]}>
        <boxGeometry args={[0.3, 0.01, 0.3]} />
        <meshStandardMaterial color="#20402F" roughness={0.6} />
      </mesh>
      <RoundedBox args={[0.24, 0.016, 0.24]} radius={0.006} smoothness={2} position={[0, 0.006, 0]}>
        <meshStandardMaterial color="#9AA0A8" metalness={0.92} roughness={0.18} />
      </RoundedBox>
      {/* The pin-1 dot */}
      <mesh position={[-0.09, 0.0145, -0.09]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.012, 12]} />
        <meshBasicMaterial color="#5A5E66" />
      </mesh>
      <Passives
        spots={[
          [-0.135, -0.08],
          [-0.135, 0],
          [-0.135, 0.08],
          [0.135, -0.08],
          [0.135, 0],
          [0.135, 0.08],
        ]}
      />
    </group>
  );
}

/** A memory or storage chip: black epoxy with its marking printed on top. */
function PhoneChip({ lines, w, d }: { lines: readonly string[]; w: number; d: number }) {
  const mark = useSticker(lines, 192, 128, "#17181C", "#8C929C", false);
  return (
    <group>
      <RoundedBox args={[w, 0.02, d]} radius={0.004} smoothness={2}>
        <meshStandardMaterial {...CHIP} />
      </RoundedBox>
      <mesh position={[0, 0.0105, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w * 0.8, d * 0.6]} />
        <meshStandardMaterial map={mark} roughness={0.6} />
      </mesh>
      <mesh position={[-w / 2 + 0.03, 0.0106, -d / 2 + 0.03]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.012, 12]} />
        <meshBasicMaterial color="#5A5E66" />
      </mesh>
    </group>
  );
}

/** Two camera modules and a flash in one bracket, with the flex cable that plugs them into the board. */
function PhoneCameras() {
  return (
    <group>
      <RoundedBox args={[0.28, 0.04, 0.58]} radius={0.012} smoothness={2} position={[0, -0.03, 0]}>
        <meshStandardMaterial {...M.darkMetal} />
      </RoundedBox>
      {[-0.14, 0.14].map((z) => (
        <group key={z} position={[0, 0, z]}>
          <mesh>
            <cylinderGeometry args={[0.1, 0.1, 0.08, 28]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <mesh position={[0, 0.041, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.04, 0.085, 28]} />
            <meshStandardMaterial {...M.steel} />
          </mesh>
          <mesh position={[0, 0.041, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.04, 24]} />
            <meshPhysicalMaterial color="#10141C" roughness={0.05} metalness={0.2} clearcoat={1} />
          </mesh>
          {/* The lens's blue-violet coating catching the light */}
          <mesh position={[0.012, 0.0415, -0.012]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.012, 12]} />
            <meshBasicMaterial color="#4B4F9A" transparent opacity={0.7} />
          </mesh>
        </group>
      ))}
      {/* The flash */}
      <mesh position={[0.1, -0.005, 0]}>
        <cylinderGeometry args={[0.028, 0.028, 0.03, 16]} />
        <meshStandardMaterial color="#E9DFB8" emissive="#3A3420" roughness={0.4} />
      </mesh>
      {/* Flex cable to the board */}
      <mesh position={[0.2, -0.045, -0.05]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.16, 0.08]} />
        <meshStandardMaterial color="#C98A2E" roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/** The logic board: shielded chips, connectors and test pads around the spots the main chips sit on. */
function PhoneBoard() {
  return (
    <group>
      <RoundedBox args={[0.9, 0.025, 1.2]} radius={0.01} smoothness={2}>
        <meshStandardMaterial color={PCB_DARK} roughness={0.55} />
      </RoundedBox>
      {/* A steel shield can over the radio chips, clear of the processor, memory and storage pads */}
      <RoundedBox args={[0.3, 0.02, 0.24]} radius={0.004} smoothness={2} position={[0.28, 0.022, -0.44]}>
        <meshStandardMaterial {...M.steel} />
      </RoundedBox>
      {[
        [0.33, 0.5, 0.1, 0.08],
        [-0.3, -0.55, 0.1, 0.06],
        [0.0, 0.5, 0.08, 0.08],
        [0.4, 0.0, 0.06, 0.18],
      ].map(([x, z, w, d]) => (
        <mesh key={`${x}${z}`} position={[x, 0.018, z]}>
          <boxGeometry args={[w, 0.012, d]} />
          <meshStandardMaterial {...CHIP} />
        </mesh>
      ))}
      {/* Connectors for the screen and the battery */}
      <mesh position={[0.4, 0.022, 0.32]}>
        <boxGeometry args={[0.07, 0.02, 0.18]} />
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>
      <mesh position={[0.42, 0.02, -0.16]}>
        <boxGeometry args={[0.05, 0.016, 0.12]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      {/* Gold test pads */}
      {[-0.05, 0.02, 0.09].map((z) => (
        <mesh key={z} position={[-0.38, 0.0135, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.014, 12]} />
          <meshStandardMaterial {...GOLD} />
        </mesh>
      ))}
      <Passives
        spots={[
          [0.05, -0.05],
          [0.1, 0.42],
          [-0.12, 0.45],
          [0.3, 0.18],
          [-0.42, -0.3],
          [0.06, -0.52],
        ]}
      />
    </group>
  );
}

/** A flat pouch battery: foil under a printed wrap, white pull tabs, and the flex lead to the board. */
function PhoneBattery() {
  const label = useSticker(COPY.stickers.phoneBattery, 320, 96);
  return (
    <group>
      <RoundedBox args={[1.5, 0.07, 1.2]} radius={0.025} smoothness={3}>
        <meshStandardMaterial color="#2A2D33" roughness={0.45} metalness={0.3} />
      </RoundedBox>
      <mesh position={[0.1, 0.0355, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.9, 0.27]} />
        <meshStandardMaterial map={label} roughness={0.65} />
      </mesh>
      {/* Stretch-release pull tabs at the far end */}
      {[-0.32, 0.32].map((z) => (
        <mesh key={z} position={[0.78, 0.0, z]}>
          <boxGeometry args={[0.1, 0.012, 0.12]} />
          <meshStandardMaterial color="#E8E6E0" roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[-0.8, 0.02, 0.08]}>
        <boxGeometry args={[0.14, 0.008, 0.16]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      <mesh position={[-0.71, 0.02, 0.08]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.08, 0.1]} />
        <meshStandardMaterial color="#C98A2E" roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/** Glass back in a rounded metal frame, with the camera window, buttons, SIM tray, speaker holes and USB-C port. */
function PhoneBack() {
  const glass = useSlab(3.0, 1.46, 0.16, 0.03);
  const frame = useSlab(3.0, 1.46, 0.16, 0.16, { w: 2.93, d: 1.39, r: 0.13 }, 0.01);
  const pane = useSlab(0.42, 0.72, 0.09, 0.012, undefined, 0.003);
  return (
    <group>
      <mesh geometry={glass} position={[0, -0.01, 0]}>
        <meshPhysicalMaterial {...PHONE_BACK} />
      </mesh>
      <mesh geometry={frame} position={[0, 0.07, 0]}>
        <meshStandardMaterial {...PHONE_FRAME} />
      </mesh>
      {/* The camera window, seen from inside, under where the cameras sit */}
      <mesh geometry={pane} position={[-1.03, 0.008, 0.3]}>
        <meshPhysicalMaterial color="#0E1116" metalness={0.3} roughness={0.12} clearcoat={1} />
      </mesh>
      {[0.16, 0.44].map((z) => (
        <mesh key={z} position={[-1.03, 0.0145, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.07, 0.095, 28]} />
          <meshStandardMaterial {...M.steel} />
        </mesh>
      ))}
      {/* Volume buttons on one long side, the power button on the other */}
      {[-0.95, -0.6].map((x) => (
        <RoundedBox key={x} args={[0.24, 0.07, 0.03]} radius={0.012} smoothness={2} position={[x, 0.08, 0.742]}>
          <meshStandardMaterial {...PHONE_FRAME} />
        </RoundedBox>
      ))}
      <RoundedBox args={[0.36, 0.07, 0.03]} radius={0.012} smoothness={2} position={[-0.7, 0.08, -0.742]}>
        <meshStandardMaterial {...PHONE_FRAME} />
      </RoundedBox>
      {/* SIM tray: its outline and the pin hole that pops it out */}
      <mesh position={[0.35, 0.08, -0.732]}>
        <boxGeometry args={[0.5, 0.06, 0.006]} />
        <meshStandardMaterial color="#8E939A" metalness={0.9} roughness={0.4} />
      </mesh>
      <mesh position={[0.66, 0.08, -0.735]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.01, 0.01, 0.01, 10]} />
        <meshBasicMaterial color="#111214" />
      </mesh>
      {/* USB-C port and speaker holes at the bottom end */}
      <RoundedBox args={[0.02, 0.05, 0.2]} radius={0.009} smoothness={2} position={[1.5, 0.08, 0]}>
        <meshStandardMaterial color="#111214" roughness={0.6} />
      </RoundedBox>
      {[-1, 1].flatMap((side) =>
        [0.18, 0.23, 0.28, 0.33].map((z) => (
          <mesh key={`${side}${z}`} position={[1.5, 0.08, side * z]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.012, 0.012, 0.02, 8]} />
            <meshBasicMaterial color="#111214" />
          </mesh>
        ))
      )}
    </group>
  );
}

function PhoneScreen({ palette, brand }: { palette: ScenePalette; brand: SceneBrand }) {
  const tex = useWallpaper(brand, palette, 640, 300);
  const glass = useSlab(3.0, 1.46, 0.16, 0.05);
  const pill = useSlab(0.09, 0.3, 0.044, 0.004, undefined, 0);
  return (
    <group>
      <mesh geometry={glass}>
        <meshPhysicalMaterial {...PHONE_GLASS} />
      </mesh>
      {/* The display, inset in its thin black border */}
      <mesh position={[0, 0.0255, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.82, 1.3]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      {/* The front camera's pill-shaped cutout at the top, and the earpiece slit above it */}
      <mesh geometry={pill} position={[-1.27, 0.027, 0]}>
        <meshBasicMaterial color="#000000" />
      </mesh>
      <mesh position={[-1.27, 0.0275, 0.08]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.03, 16]} />
        <meshPhysicalMaterial color="#141A26" roughness={0.05} clearcoat={1} />
      </mesh>
      <mesh position={[-1.44, 0.0258, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.012, 0.22]} />
        <meshBasicMaterial color="#1E2026" />
      </mesh>
    </group>
  );
}
