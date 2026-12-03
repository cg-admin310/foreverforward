"use client";

// The machine a Tech Ready Youth member builds: a small rover-satellite, an
// explorer that gains one part per finished chapter. Parts not earned yet
// show as a faint outline, so members can see what's coming. Point at (or
// tap) a part to see its name and the chapter it comes from.
//
// It's drawn to read at about 200 px: chunky silhouettes, a few lit details
// (the core, the lens, the vault seam, the thruster throats) and plain
// surfaces everywhere else.
//
// A part whose chapter challenge was cleared glows: a soft rim of light that
// breathes, brighter and whiter for a speed-bonus clear. At the end of the
// course the finished machine powers up part by part and launches (see
// `launch`), then lands again for its picture.

import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Stage3D, type SceneLabel } from "@/components/network/scenes/stage-3d";
import { M, glow } from "@/components/network/scenes/kit";
import { cue } from "@/components/network/scenes/feedback";
import type { ScenePalette } from "@/components/network/scenes/theme";
import { MACHINE_PARTS, type MachinePart, type PartGlow } from "@/lib/network/game";

type V3 = [number, number, number];

/** Where each part's label sits, in the craft's own space. */
const ANCHOR: Record<MachinePart, V3> = {
  core: [0, 1.12, -0.12],
  chassis: [0, 0.62, 0.62],
  dish: [-0.4, 1.36, -0.32],
  vault: [0.62, 0.98, -0.12],
  mind: [0, 1.08, 0.36],
  arm: [-0.72, 0.98, 0.3],
  thrusters: [0, 0.62, -0.78],
};

/** How far above its place a newly unlocked part starts its drop. */
const DROP_HEIGHT = 1.2;

/** Every part: the finished machine. */
const ALL_PARTS = new Set<MachinePart>(MACHINE_PARTS.map((p) => p.id));

/**
 * The finale's timeline, in seconds from the start of a launch: the parts
 * light one by one in chapter order, the thrusters fire, the craft pitches
 * its nose up and climbs out of the top of the frame, then it comes back down
 * onto the pad, lit up, for the picture.
 */
const SHOW = {
  power: 0.6,
  gap: 0.28,
  ignite: 2.9,
  pitch: 3.7,
  climb: 4.3,
  /** Well out of frame: the page's text settles in. */
  gone: 5.5,
  back: 6.6,
  land: 8.4,
} as const;

/** The craft pitches about a point near its middle. */
const PIVOT_Y = 0.45;
/**
 * The launch frames the craft itself (a little roomier than it, so it fills
 * about half the stage's height on the pad) and stays put, so the craft can
 * climb out of the frame.
 */
const LAUNCH_FRAME = { center: [0, 0.74, -0.05] as V3, size: [2.0, 1.6, 1.9] as V3 };
/** The pad's radius: wide for the progress view, snug round the craft in the launch. */
const PAD = { wide: 2.2, snug: 1.12 } as const;
/** Exhaust puffs in the trail. */
const TRAIL = 180;

/** What the launch is doing right now, read every frame by the parts and the thrusters. */
interface ShowState {
  /** 0..1 per part: lit or not yet. */
  power: Record<MachinePart, number>;
  /** The burst of light as a part powers up, fading. */
  flash: Record<MachinePart, number>;
  /** 0..1: how hard the thrusters are firing. */
  thrust: number;
}

function newShow(): ShowState {
  const zero = () => Object.fromEntries(MACHINE_PARTS.map((p) => [p.id, 0])) as Record<MachinePart, number>;
  return { power: zero(), flash: zero(), thrust: 0 };
}

/** Set inside the launch only. */
const ShowContext = createContext<React.RefObject<ShowState> | null>(null);

export type LaunchPhase = "gone" | "landed";

function setCursor(on: boolean) {
  document.body.style.cursor = on ? "pointer" : "";
}

export default function Machine3D({
  parts,
  highlight,
  palette,
  accent,
  reducedMotion,
  earnedIn,
  glows,
  launch,
}: {
  parts: Set<MachinePart>;
  highlight?: MachinePart;
  palette: ScenePalette;
  accent: string;
  reducedMotion: boolean;
  /** The chapter title each part comes from, for the hover label. Optional. */
  earnedIn?: Partial<Record<MachinePart, string>>;
  /** Parts whose chapter challenge was cleared glow; a speed-bonus clear glows brighter. */
  glows?: Partial<Record<MachinePart, PartGlow>>;
  /**
   * The finale: the complete machine powers up part by part and launches.
   * A new `run` launches it again. `onPhase` hears when the craft has left
   * the frame and when it's back on the pad. With reduced motion it's simply
   * there, lit up, and both phases arrive at once.
   */
  launch?: { run: number; onPhase?: (phase: LaunchPhase, run: number) => void };
}) {
  const [hovered, setHovered] = useState<MachinePart | null>(null);
  const [landedRun, setLandedRun] = useState<number | null>(null);
  // Never leave the pointer cursor behind when the view goes away.
  useEffect(() => () => setCursor(false), []);

  // While the craft is flying, the parts aren't where their labels would be.
  const resting = !launch || landedRun === launch.run;
  const shownHover = resting ? hovered : null;
  const built = launch ? ALL_PARTS : parts;

  const labels: SceneLabel[] = [];
  if (shownHover) {
    const name = MACHINE_PARTS.find((p) => p.id === shownHover)?.label ?? shownHover;
    const chapter = earnedIn?.[shownHover];
    const has = built.has(shownHover);
    const lit = has ? glows?.[shownHover] : undefined;
    labels.push({
      id: `part-${shownHover}`,
      position: ANCHOR[shownHover],
      content: (
        <span
          className="block whitespace-nowrap rounded px-2 py-1 text-center leading-tight"
          style={{ background: "rgba(0,0,0,0.72)", border: `1px solid ${has ? palette.signal : palette.line}` }}
        >
          <span className="block text-[12px] font-semibold" style={{ color: palette.text }}>
            {name}
          </span>
          {chapter && (
            <span className="block text-[11px]" style={{ color: palette.muted }}>
              Earned in: {chapter}
            </span>
          )}
          {lit && (
            <span className="block text-[11px]" style={{ color: palette.signal }}>
              {lit === "fast" ? "Challenge cleared, with the speed bonus" : "Challenge cleared"}
            </span>
          )}
          {!has && (
            <span className="block text-[11px]" style={{ color: palette.muted }}>
              Not built yet
            </span>
          )}
        </span>
      ),
    });
  }

  const p: PartShared = {
    parts: built,
    highlight: launch ? undefined : highlight,
    hovered: shownHover,
    onHover: setHovered,
    hoverable: resting,
    palette,
    reducedMotion,
    glows,
  };

  return (
    <Stage3D
      palette={palette}
      label={
        launch
          ? `Your finished machine, all ${MACHINE_PARTS.length} parts built${reducedMotion ? " and lit up" : ", launching"}`
          : `Your machine, ${parts.size} of ${MACHINE_PARTS.length} parts built`
      }
      camera={[2.5, 1.9, 3.4]}
      target={[0, 0.6, 0]}
      fov={36}
      minDistance={2.6}
      maxDistance={9}
      autoRotate={!reducedMotion && !shownHover && resting}
      labels={labels}
      onMiss={() => setHovered(null)}
      shadow={{ y: 0, size: launch ? 4 : 8, opacity: 0.55 }}
      frame={launch ? LAUNCH_FRAME : undefined}
    >
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[launch ? PAD.snug : PAD.wide, 48]} />
        <meshStandardMaterial color={palette.panel} roughness={0.9} />
      </mesh>
      {launch ? (
        <Launch
          run={launch.run}
          reducedMotion={reducedMotion}
          palette={palette}
          onPhase={(phase, run) => {
            if (phase === "landed") setLandedRun(run);
            launch?.onPhase?.(phase, run);
          }}
        >
          <Craft {...p} accent={accent} />
        </Launch>
      ) : (
        <>
          <PadRing palette={palette} radius={PAD.wide} />
          <Craft {...p} accent={accent} />
        </>
      )}
    </Stage3D>
  );
}

/* ----------------------------------------------------------------------------
 * The launch: one clock drives the power-up, the flight, the shake and the trail
 * ------------------------------------------------------------------------- */

/** Scratch values for the trail, reused every frame. */
const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const tmpQ = new THREE.Quaternion();
const tmpM = new THREE.Matrix4();
const tmpC = new THREE.Color();

const smooth = (u: number) => {
  const x = Math.min(1, Math.max(0, u));
  return x * x * (3 - 2 * x);
};

/** The landing pad's lit edge. */
function PadRing({ palette, radius, material }: { palette: ScenePalette; radius: number; material?: React.Ref<THREE.MeshBasicMaterial> }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
      <ringGeometry args={[radius - 0.15, radius - 0.1, 64]} />
      <meshBasicMaterial ref={material} color={palette.signal} transparent opacity={0.5} toneMapped={false} />
    </mesh>
  );
}

/** Carries the craft (its children) through the finale, and draws the pad's light and the trail. */
function Launch({
  run,
  reducedMotion,
  palette,
  onPhase,
  children,
}: {
  run: number;
  reducedMotion: boolean;
  palette: ScenePalette;
  onPhase: (phase: LaunchPhase, run: number) => void;
  children: React.ReactNode;
}) {
  const show = useRef<ShowState>(newShow());
  const flight = useRef<THREE.Group>(null);
  const pivot = useRef<THREE.Group>(null);
  const craft = useRef<THREE.Group>(null);
  const ring = useRef<THREE.MeshBasicMaterial>(null);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const trail = useRef<THREE.InstancedMesh>(null);
  const clock = useRef({ run: -1, t: 0, said: new Set<string>(), spawn: 0, shaking: false });
  const puffs = useRef({
    pos: new Float32Array(TRAIL * 3),
    vel: new Float32Array(TRAIL * 3),
    born: new Float32Array(TRAIL).fill(-1),
    life: new Float32Array(TRAIL),
    next: 0,
  });
  const hot = useMemo(() => glow("#FFE4BC", 2.8), []);
  const cool = useMemo(() => glow(palette.signal, 1.3), [palette.signal]);
  const ringBase = useMemo(() => new THREE.Color(palette.signal), [palette.signal]);

  // Every puff starts hidden.
  useLayoutEffect(() => {
    const m = trail.current;
    if (!m) return;
    const none = new THREE.Matrix4().makeScale(0, 0, 0);
    const black = new THREE.Color(0, 0, 0);
    for (let i = 0; i < TRAIL; i++) {
      m.setMatrixAt(i, none);
      m.setColorAt(i, black);
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, []);

  // A shake left on the camera would skew every later frame.
  useEffect(() => () => (camera as THREE.PerspectiveCamera).clearViewOffset(), [camera]);

  useFrame((_, delta) => {
    const c = clock.current;
    const sh = show.current;
    const f = flight.current;
    const pv = pivot.current;
    const body = craft.current;
    if (!f || !pv || !body) return;
    const dt = Math.min(delta, 0.05);
    const P = puffs.current;
    const m = trail.current;
    if (c.run !== run) {
      // A new launch: from the top, with the old trail cleared away.
      c.run = run;
      c.t = 0;
      c.said.clear();
      c.spawn = 0;
      P.born.fill(-1);
      if (m) {
        const none = new THREE.Matrix4().makeScale(0, 0, 0);
        for (let i = 0; i < TRAIL; i++) m.setMatrixAt(i, none);
        m.instanceMatrix.needsUpdate = true;
      }
    } else {
      // A long frame (a busy page) slows the show down rather than skipping it.
      c.t += dt;
    }
    const t = c.t;
    const once = (key: string, act: () => void) => {
      if (c.said.has(key)) return;
      c.said.add(key);
      act();
    };

    if (reducedMotion) {
      // The complete machine, lit up, staying on the pad.
      for (const part of MACHINE_PARTS) {
        sh.power[part.id] = 1;
        sh.flash[part.id] = 0;
      }
      sh.thrust = 0;
      f.position.set(0, 0, 0);
      f.visible = true;
      pv.rotation.x = 0;
      once("gone", () => onPhase("gone", run));
      once("landed", () => onPhase("landed", run));
      return;
    }

    // Power up, part by part, in chapter order.
    MACHINE_PARTS.forEach((part, i) => {
      const since = t - (SHOW.power + i * SHOW.gap);
      sh.power[part.id] = since < 0 ? 0 : Math.min(1, since / 0.12);
      sh.flash[part.id] = since < 0 ? 0 : 1.5 * Math.exp(-since * 4);
    });

    // The flight.
    let y = 0;
    let z = 0;
    let pitch = 0;
    let thrust = 0;
    let shake = 0;
    if (t < SHOW.ignite) {
      // Still powering up.
    } else if (t < SHOW.pitch) {
      // Ignition: the thrusters build, the craft strains on the pad.
      const u = (t - SHOW.ignite) / (SHOW.pitch - SHOW.ignite);
      thrust = 0.2 + 0.4 * u;
      y = 0.06 * smooth(u) + Math.sin(t * 61) * 0.004 * u;
      shake = 1 + 1.5 * u;
    } else if (t < SHOW.climb) {
      // Off the pad, nose coming up.
      const u = (t - SHOW.pitch) / (SHOW.climb - SHOW.pitch);
      const e = smooth(u);
      thrust = 0.6 + 0.3 * u;
      y = 0.06 + 0.24 * e;
      pitch = -0.5 * e;
      shake = 2.5;
    } else if (t < SHOW.back) {
      // Full burn, up and out of the frame.
      const u = t - SHOW.climb;
      thrust = 1;
      y = 0.3 + 0.9 * u + 5 * u * u;
      z = 0.5 * u * u;
      pitch = -0.5 - 0.12 * Math.min(1, u);
      shake = 5 * Math.exp(-u * 1.8);
    } else if (t < SHOW.land) {
      // Back down onto the pad, easing in, thrusters throttling back.
      const v = (t - SHOW.back) / (SHOW.land - SHOW.back);
      const e = 1 - (1 - v) ** 3;
      y = 5.5 * (1 - e);
      pitch = -0.3 * (1 - e);
      thrust = 0.15 + 0.45 * (1 - v);
    } else {
      // Down. A bump as it settles, and the thrusters wind down.
      const u = t - SHOW.land;
      thrust = Math.max(0, 0.15 - u * 0.4);
      shake = 3 * Math.exp(-u * 9);
    }
    f.position.set(0, y, z);
    f.visible = y < 12;
    pv.rotation.x = pitch;
    sh.thrust = thrust;

    if (t >= SHOW.ignite) once("ignite", () => cue("start"));
    if (t >= SHOW.climb) once("liftoff", () => cue("done"));
    if (t >= SHOW.gone) once("gone", () => onPhase("gone", run));
    if (t >= SHOW.land) once("landed", () => onPhase("landed", run));

    // A little camera shake, as a nudge of the picture (it never moves the orbit).
    const cam = camera as THREE.PerspectiveCamera;
    if (shake > 0.05) {
      const dx = shake * Math.sin(t * 57.3) * Math.cos(t * 13.1);
      const dy = shake * Math.sin(t * 49.7 + 1.1);
      cam.setViewOffset(size.width, size.height, dx, dy, size.width, size.height);
      c.shaking = true;
    } else if (c.shaking) {
      cam.clearViewOffset();
      c.shaking = false;
    }

    // The pad lights up under the thrusters, and pulses as the craft lands.
    const r = ring.current;
    if (r) {
      const heat = thrust * Math.max(0, 1 - y / 1.2) + (t > SHOW.land ? 2 * Math.exp(-(t - SHOW.land) * 3) : 0);
      r.color.copy(ringBase).multiplyScalar(1 + 3 * heat);
    }

    // The trail: puffs from both nozzles, hot at first, cooling to the stage's color as they fade.
    if (!m) return;
    if (thrust > 0.35 && f.visible) {
      body.updateWorldMatrix(true, false);
      c.spawn += dt * 60 * thrust;
      while (c.spawn >= 1) {
        c.spawn -= 1;
        for (const side of [-1, 1]) {
          const i = P.next;
          P.next = (P.next + 1) % TRAIL;
          const from = body.localToWorld(tmpA.set(side * 0.36, 0.42, -0.44));
          const dir = body.localToWorld(tmpB.set(side * 0.36, 0.42, -1.44)).sub(from).normalize();
          const speed = 1.4 + Math.random() * 0.6;
          P.pos[i * 3] = from.x + (Math.random() - 0.5) * 0.04;
          P.pos[i * 3 + 1] = from.y + (Math.random() - 0.5) * 0.04;
          P.pos[i * 3 + 2] = from.z + (Math.random() - 0.5) * 0.04;
          P.vel[i * 3] = dir.x * speed + (Math.random() - 0.5) * 0.25;
          P.vel[i * 3 + 1] = dir.y * speed + (Math.random() - 0.5) * 0.25;
          P.vel[i * 3 + 2] = dir.z * speed + (Math.random() - 0.5) * 0.25;
          P.born[i] = t;
          P.life[i] = 0.9 + Math.random() * 0.6;
        }
      }
    }
    let any = false;
    for (let i = 0; i < TRAIL; i++) {
      if (P.born[i] < 0) continue;
      any = true;
      const a = (t - P.born[i]) / P.life[i];
      if (a >= 1 || a < 0) {
        P.born[i] = -1;
        m.setMatrixAt(i, tmpM.makeScale(0, 0, 0));
        continue;
      }
      const drag = 1 - Math.min(1, dt * 2.2);
      P.vel[i * 3] *= drag;
      P.vel[i * 3 + 1] = P.vel[i * 3 + 1] * drag + dt * 0.25;
      P.vel[i * 3 + 2] *= drag;
      P.pos[i * 3] += P.vel[i * 3] * dt;
      P.pos[i * 3 + 1] = Math.max(0.02, P.pos[i * 3 + 1] + P.vel[i * 3 + 1] * dt);
      P.pos[i * 3 + 2] += P.vel[i * 3 + 2] * dt;
      const s = 0.035 + 0.3 * a;
      tmpA.set(P.pos[i * 3], P.pos[i * 3 + 1], P.pos[i * 3 + 2]);
      m.setMatrixAt(i, tmpM.compose(tmpA, tmpQ, tmpB.set(s, s, s)));
      m.setColorAt(i, tmpC.copy(hot).lerp(cool, Math.min(1, a * 2.5)).multiplyScalar((1 - a) * (1 - a)));
    }
    if (any) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  });

  return (
    <ShowContext.Provider value={show}>
      <PadRing palette={palette} radius={PAD.snug} material={ring} />
      <group ref={flight}>
        <group ref={pivot} position={[0, PIVOT_Y, 0]}>
          <group ref={craft} position={[0, -PIVOT_Y, 0]}>
            {children}
          </group>
        </group>
      </group>
      {/* Faint (opacity under 0.6), so the stage keeps it off the floor's shadow. */}
      <instancedMesh ref={trail} args={[undefined, undefined, TRAIL]} frustumCulled={false}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshBasicMaterial transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </instancedMesh>
    </ShowContext.Provider>
  );
}

/* ----------------------------------------------------------------------------
 * The glow: a soft rim of light over a part, drawn on top of its own surfaces
 * ------------------------------------------------------------------------- */

const RIM_VERTEX = /* glsl */ `
varying vec3 vNormal;
varying vec3 vView;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

const RIM_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform float uStrength;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  float edge = 1.0 - abs(dot(normalize(vNormal), normalize(vView)));
  float rim = 0.1 + 0.9 * pow(edge, 2.4);
  gl_FragColor = vec4(uColor * rim * uStrength, 1.0);
}
`;

function rimMaterial(color: THREE.Color): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: color }, uStrength: { value: 0 } },
    vertexShader: RIM_VERTEX,
    fragmentShader: RIM_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    // Drawn over the part's own faces, so it must win the depth test against them.
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    toneMapped: false,
  });
}

/** How bright each kind of glow is (the launch lights every part at least softly). */
const GLOW_LEVEL: Record<PartGlow, number> = { cleared: 1, fast: 1.7 };

/* ----------------------------------------------------------------------------
 * One part: dropping in when it's new, a ghost until it's earned, glowing when its challenge is cleared
 * ------------------------------------------------------------------------- */

interface PartShared {
  parts: Set<MachinePart>;
  highlight?: MachinePart;
  hovered: MachinePart | null;
  onHover: (id: MachinePart | null) => void;
  /** False while the craft is in flight: no labels then. */
  hoverable: boolean;
  palette: ScenePalette;
  reducedMotion: boolean;
  glows?: Partial<Record<MachinePart, PartGlow>>;
}

function Part({ id, parts, highlight, hovered, onHover, hoverable, palette, reducedMotion, glows, children }: PartShared & { id: MachinePart; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const lift = useRef<THREE.Group>(null);
  const show = useContext(ShowContext);
  const earned = parts.has(id);
  const kind = glows?.[id];
  // The glow sits on top of being earned. In the launch every part lights up.
  const glowing = earned && (!!kind || !!show);
  const fx = useRef<{
    material: THREE.ShaderMaterial;
    rims: THREE.Mesh[];
    lit: { material: THREE.MeshBasicMaterial; base: THREE.Color }[];
  } | null>(null);
  // The newly unlocked part drops into place. With reduced motion it's simply there.
  const dropping = earned && highlight === id && !reducedMotion;
  // The drop owns the height: the part is lifted once when the drop starts,
  // never through a position prop that a re-render could apply again mid-fall.
  useLayoutEffect(() => {
    if (ref.current) ref.current.position.y = dropping ? DROP_HEIGHT : 0;
  }, [dropping]);

  // A glowing part gets a rim of light over each of its solid surfaces (a
  // second draw of the same shape, so it follows every moving piece), and
  // its lit details are kept so the launch can power them up.
  useLayoutEffect(() => {
    const root = lift.current;
    if (!root || !glowing) return;
    const tint = new THREE.Color(palette.signal);
    // The speed bonus burns a little whiter as well as brighter.
    if (kind === "fast") tint.lerp(new THREE.Color("#FFFFFF"), 0.35);
    const material = rimMaterial(glow(`#${tint.getHexString()}`, kind === "fast" ? 2.1 : 1.6));
    material.visible = false;
    const meshes: THREE.Mesh[] = [];
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh && !mesh.userData.rim) meshes.push(mesh);
    });
    const rims: THREE.Mesh[] = [];
    const lit: { material: THREE.MeshBasicMaterial; base: THREE.Color }[] = [];
    for (const mesh of meshes) {
      if (Array.isArray(mesh.material)) continue;
      const own = mesh.material as THREE.MeshBasicMaterial;
      if (own.isMeshBasicMaterial && own.toneMapped === false) lit.push({ material: own, base: own.color.clone() });
      // Glass, plumes and rings already glow or see through: no rim on those.
      if (own.transparent) continue;
      const rim = new THREE.Mesh(mesh.geometry, material);
      rim.userData.rim = true;
      rim.raycast = () => {};
      mesh.add(rim);
      rims.push(rim);
    }
    fx.current = { material, rims, lit };
    return () => {
      for (const rim of rims) rim.removeFromParent();
      for (const l of lit) l.material.color.copy(l.base);
      material.dispose();
      fx.current = null;
    };
  }, [glowing, kind, palette.signal]);

  const hot = hovered === id;
  const phase = MACHINE_PARTS.findIndex((p) => p.id === id) * 0.9;
  useFrame(({ clock }, d) => {
    const g = ref.current;
    if (g && dropping && g.position.y !== 0) {
      // A long first frame (the stage is still warming up) shouldn't swallow the whole drop.
      const y = g.position.y * (1 - Math.min(d, 0.05) * 4);
      g.position.y = y < 0.001 ? 0 : y;
    }
    // The part under the pointer lifts a touch, so it's clear which one the label means.
    const l = lift.current;
    if (l) {
      const goal = hot ? 0.035 : 0;
      l.position.y = reducedMotion ? goal : l.position.y + (goal - l.position.y) * Math.min(1, d * 12);
    }
    const f = fx.current;
    if (!f) return;
    const s = show?.current;
    const level = kind ? GLOW_LEVEL[kind] : 0;
    const power = s ? s.power[id] : 1;
    const flash = s ? s.flash[id] : 0;
    // A slow breath, quicker for the speed bonus. Still with reduced motion.
    const breath = reducedMotion ? 1 : 0.85 + 0.15 * Math.sin(clock.elapsedTime * (kind === "fast" ? 3.4 : 2.1) + phase);
    const strength = (s ? Math.max(0.5, level) : level) * breath * power + flash;
    f.material.uniforms.uStrength.value = strength;
    // Off entirely when dark: nothing to draw.
    f.material.visible = strength > 0.01;
    if (s) {
      // Dark until it powers up, a burst as it does.
      const k = 0.1 + 0.9 * power + 0.5 * flash;
      for (const lit of f.lit) lit.material.color.copy(lit.base).multiplyScalar(k);
    }
  });
  return (
    <group
      ref={ref}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        if (!hoverable) return;
        e.stopPropagation();
        onHover(id);
        setCursor(true);
      }}
      onPointerOut={() => {
        onHover(null);
        setCursor(false);
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        // On a touch screen there's no hover: a tap shows the label instead.
        if (!hoverable || e.delta > 6) return;
        e.stopPropagation();
        onHover(hot ? null : id);
      }}
    >
      <group ref={lift}>
        {/* Until it's earned, a ghost of the part: wireframe outline only */}
        {earned ? children : <Ghost color={hot ? palette.text : palette.signal}>{children}</Ghost>}
      </group>
    </group>
  );
}

/** Renders its children as a faint hologram in the stage's signal color: a part still to earn. */
function Ghost({ color, children }: { color: string; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const material = useMemo(() => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false }), [color]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(() => {
    ref.current?.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh && mesh.material !== material) mesh.material = material;
    });
  });
  return <group ref={ref}>{children}</group>;
}

/* ----------------------------------------------------------------------------
 * The craft
 * ------------------------------------------------------------------------- */

/** A parabolic profile for a lathe, opening toward +y. */
function bowl(radius: number, depth: number, steps = 10): THREE.Vector2[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const r = (i / steps) * radius;
    return new THREE.Vector2(r, (r * r * depth) / (radius * radius));
  });
}

function Craft({ accent, ...p }: PartShared & { accent: string }) {
  const { parts, palette, reducedMotion } = p;
  const show = useContext(ShowContext);
  const coreRod = useRef<THREE.Mesh>(null);
  const dish = useRef<THREE.Group>(null);
  const rings = useRef<THREE.Group>(null);
  const plumes = useRef<(THREE.Mesh | null)[]>([]);
  const flames = useRef<(THREE.Mesh | null)[]>([]);
  const thrustersBuilt = parts.has("thrusters");

  const lit = useMemo(() => glow(palette.signal, 2.4), [palette.signal]);
  const soft = useMemo(() => glow(palette.signal, 1.3), [palette.signal]);
  const ringGlow = useMemo(() => glow(accent, 1.5), [accent]);
  // The hot core of a firing thruster: warm white, bright enough to bloom.
  const flameGlow = useMemo(() => glow("#FFE4BC", 3), []);
  const dishProfile = useMemo(() => bowl(0.27, 0.09), []);
  const bell = useMemo(
    () => [new THREE.Vector2(0.045, 0), new THREE.Vector2(0.052, -0.03), new THREE.Vector2(0.068, -0.07), new THREE.Vector2(0.088, -0.11), new THREE.Vector2(0.1, -0.13)],
    []
  );
  // Three struts from the dish's rim to the feed at its focus.
  const struts = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0);
    const to = new THREE.Vector3(0, 0.2, 0);
    return [0, 1, 2].map((k) => {
      const a = (k / 3) * Math.PI * 2;
      const from = new THREE.Vector3(Math.cos(a) * 0.24, 0.075, Math.sin(a) * 0.24);
      const dir = to.clone().sub(from);
      const mid = from.clone().add(to).multiplyScalar(0.5);
      return {
        position: [mid.x, mid.y, mid.z] as V3,
        quaternion: new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize()),
        length: dir.length(),
      };
    });
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    // The plumes idle with a flicker; in the launch they stretch and burn as
    // hard as the thrusters are firing. (Only once built: a ghost's material
    // is shared, and isn't the plume's to change.)
    const thrust = show?.current.thrust ?? 0;
    if (thrustersBuilt) {
      plumes.current.forEach((m, i) => {
        if (!m) return;
        const flicker = reducedMotion ? 0 : Math.sin(t * (9 + thrust * 22) + i * 1.7) * (0.12 + thrust * 0.15);
        const len = 1 + thrust * 5 + flicker;
        const wide = 1 + thrust * 0.6;
        m.scale.set(wide, len, wide);
        // Grow away from the nozzle (the cone is 0.16 long, its base at the nozzle).
        m.position.z = -0.24 - 0.08 * len;
        (m.material as THREE.MeshBasicMaterial).opacity = 0.16 + thrust * 0.34;
      });
      flames.current.forEach((m, i) => {
        if (!m) return;
        m.visible = thrust > 0.02;
        if (!m.visible) return;
        const len = (1 + thrust * 3.6) * (1 + (reducedMotion ? 0 : Math.sin(t * 31 + i * 2.3) * 0.08));
        m.scale.set(1, len, 1);
        m.position.z = -0.24 - 0.08 * len;
      });
    }
    if (reducedMotion) return;
    if (coreRod.current) coreRod.current.scale.set(1 + Math.sin(t * 2.4) * 0.12, 1, 1 + Math.sin(t * 2.4) * 0.12);
    if (dish.current) dish.current.rotation.y = Math.sin(t * 0.35) * 0.9;
    if (rings.current) rings.current.rotation.y = t * 0.5;
  });

  // A warm off-white that stays below the glow threshold under the studio light.
  const paint = { color: "#CFCDC6", metalness: 0.12, roughness: 0.5 } as const;
  const seam = { color: "#2A2D33", metalness: 0.4, roughness: 0.6 } as const;

  return (
    <group>
      {/* Chassis and processor: a sculpted hull with panel lines, rocker legs and four wheels */}
      <Part id="chassis" {...p}>
        {/* Lower hull */}
        <RoundedBox args={[1.12, 0.24, 0.92]} radius={0.07} smoothness={3} position={[0, 0.4, 0]}>
          <meshStandardMaterial {...paint} />
        </RoundedBox>
        {/* Upper deck, set back from the nose */}
        <RoundedBox args={[0.98, 0.1, 0.74]} radius={0.04} smoothness={3} position={[0, 0.56, -0.04]}>
          <meshStandardMaterial {...paint} roughness={0.36} />
        </RoundedBox>
        {/* Sloped nose */}
        <RoundedBox args={[0.9, 0.16, 0.24]} radius={0.05} smoothness={3} position={[0, 0.47, 0.42]} rotation={[-0.5, 0, 0]}>
          <meshStandardMaterial {...paint} />
        </RoundedBox>
        {/* Panel lines across the deck and along both sides */}
        {[-0.2, 0.12].map((z) => (
          <mesh key={z} position={[0, 0.612, z]}>
            <boxGeometry args={[0.96, 0.004, 0.008]} />
            <meshStandardMaterial {...seam} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 0.561, 0.42, 0]}>
              <boxGeometry args={[0.004, 0.008, 0.8]} />
              <meshStandardMaterial {...seam} />
            </mesh>
            {/* Side skirt with a trim in the accent color */}
            <mesh position={[s * 0.565, 0.33, 0]}>
              <boxGeometry args={[0.02, 0.05, 0.86]} />
              <meshStandardMaterial {...M.darkMetal} />
            </mesh>
            <mesh position={[s * 0.577, 0.33, 0]}>
              <boxGeometry args={[0.004, 0.016, 0.7]} />
              <meshStandardMaterial color={accent} metalness={0.3} roughness={0.45} />
            </mesh>
          </group>
        ))}
        {/* Processor: a heat spreader on a board, with pins along two edges */}
        <group position={[0.24, 0.615, 0.18]}>
          <mesh>
            <boxGeometry args={[0.26, 0.012, 0.2]} />
            <meshStandardMaterial color="#14301F" roughness={0.6} />
          </mesh>
          <RoundedBox args={[0.15, 0.025, 0.13]} radius={0.006} position={[0, 0.016, 0]}>
            <meshStandardMaterial {...M.steel} />
          </RoundedBox>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.095, 0.01, 0]}>
              <boxGeometry args={[0.02, 0.006, 0.17]} />
              <meshStandardMaterial color="#F2A93B" metalness={0.9} roughness={0.3} />
            </mesh>
          ))}
          <mesh position={[0.1, 0.008, 0.085]}>
            <boxGeometry args={[0.02, 0.008, 0.012]} />
            <meshBasicMaterial color={lit} toneMapped={false} />
          </mesh>
        </group>
        {/* Rocker legs and wheels */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.62, 0, 0]}>
            <mesh position={[0, 0.27, 0]} rotation={[0.12, 0, 0]}>
              <boxGeometry args={[0.05, 0.05, 0.62]} />
              <meshStandardMaterial {...M.darkMetal} />
            </mesh>
            <mesh position={[-s * 0.04, 0.3, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.04, 0.04, 0.08, 14]} />
              <meshStandardMaterial {...M.steel} />
            </mesh>
            {[-0.3, 0.3].map((z) => (
              <group key={z} position={[s * 0.04, 0.16, z]}>
                <mesh rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.16, 0.16, 0.12, 28]} />
                  <meshStandardMaterial {...M.blackPlastic} roughness={0.85} />
                </mesh>
                {/* Tread blocks round the tire */}
                {Array.from({ length: 8 }, (_, k) => {
                  const a = (k / 8) * Math.PI * 2;
                  return (
                    <mesh key={k} position={[0, Math.cos(a) * 0.162, Math.sin(a) * 0.162]} rotation={[a, 0, 0]}>
                      <boxGeometry args={[0.124, 0.014, 0.04]} />
                      <meshStandardMaterial {...M.blackPlastic} roughness={0.9} />
                    </mesh>
                  );
                })}
                <mesh position={[s * 0.062, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.09, 0.09, 0.012, 20]} />
                  <meshStandardMaterial {...M.aluminum} />
                </mesh>
                <mesh position={[s * 0.07, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.028, 0.028, 0.012, 12]} />
                  <meshStandardMaterial color={accent} metalness={0.4} roughness={0.4} />
                </mesh>
              </group>
            ))}
          </group>
        ))}
      </Part>

      {/* Power core: a glass cylinder with a lit rod, steel caps and a cage */}
      <Part id="core" {...p}>
        <group position={[0, 0.61, -0.12]}>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.15, 0.17, 0.06, 28]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.105, 0.105, 0.3, 28, 1, true]} />
            <meshPhysicalMaterial color="#BFE6FF" transparent opacity={0.28} roughness={0.05} metalness={0} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh ref={coreRod} position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 0.28, 18]} />
            <meshBasicMaterial color={lit} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.39, 0]}>
            <cylinderGeometry args={[0.13, 0.12, 0.05, 28]} />
            <meshStandardMaterial {...M.steel} />
          </mesh>
          {Array.from({ length: 4 }, (_, k) => {
            const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
            return (
              <mesh key={k} position={[Math.cos(a) * 0.125, 0.22, Math.sin(a) * 0.125]}>
                <boxGeometry args={[0.016, 0.32, 0.016]} />
                <meshStandardMaterial {...M.steel} />
              </mesh>
            );
          })}
        </group>
      </Part>

      {/* Signal dish: a mast, a parabolic dish, and a feed held at its focus */}
      <Part id="dish" {...p}>
        <group position={[-0.38, 0.61, -0.3]}>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.07, 0.08, 0.06, 18]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.018, 0.022, 0.36, 10]} />
            <meshStandardMaterial {...M.steel} />
          </mesh>
          <group ref={dish} position={[0, 0.42, 0]}>
            <group rotation={[0.75, 0, 0]}>
              <mesh>
                <latheGeometry args={[dishProfile, 32]} />
                <meshStandardMaterial {...M.whitePlastic} side={THREE.DoubleSide} />
              </mesh>
              <mesh position={[0, 0.09, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.27, 0.01, 6, 36]} />
                <meshStandardMaterial {...M.aluminum} />
              </mesh>
              {/* Three struts to the feed */}
              {struts.map((st, k) => (
                <mesh key={k} position={st.position} quaternion={st.quaternion}>
                  <cylinderGeometry args={[0.005, 0.005, st.length, 6]} />
                  <meshStandardMaterial {...M.steel} />
                </mesh>
              ))}
              <mesh position={[0, 0.215, 0]}>
                <cylinderGeometry args={[0.022, 0.032, 0.05, 12]} />
                <meshStandardMaterial {...M.darkMetal} />
              </mesh>
              <mesh position={[0, 0.186, 0]}>
                <sphereGeometry args={[0.018, 12, 8]} />
                <meshBasicMaterial color={lit} toneMapped={false} />
              </mesh>
            </group>
          </group>
        </group>
      </Part>

      {/* Vault: an armored safe with a lit seam round its door and a dial */}
      <Part id="vault" {...p}>
        <group position={[0.36, 0.76, -0.14]}>
          <RoundedBox args={[0.32, 0.3, 0.34]} radius={0.035} smoothness={3}>
            <meshStandardMaterial {...M.darkMetal} />
          </RoundedBox>
          {/* Door on the outer side, with the seam lit round it */}
          <RoundedBox args={[0.02, 0.22, 0.26]} radius={0.008} position={[0.165, 0, 0]}>
            <meshStandardMaterial {...M.darkMetal} roughness={0.3} />
          </RoundedBox>
          {[
            [0, 0.118, 0.004, 0.27],
            [0, -0.118, 0.004, 0.27],
            [0.138, 0, 0.23, 0.004],
            [-0.138, 0, 0.23, 0.004],
          ].map(([z, y, h, d]) => (
            <mesh key={`${z},${y}`} position={[0.161, y, z]}>
              <boxGeometry args={[0.006, h, d]} />
              <meshBasicMaterial color={soft} toneMapped={false} />
            </mesh>
          ))}
          {/* The dial: a knurled knob on a ring of ticks */}
          <group position={[0.18, 0.01, 0]} rotation={[0, 0, Math.PI / 2]}>
            <mesh>
              <cylinderGeometry args={[0.07, 0.07, 0.012, 32]} />
              <meshStandardMaterial {...M.steel} />
            </mesh>
            <mesh position={[0, -0.016, 0]}>
              <cylinderGeometry args={[0.045, 0.05, 0.03, 18]} />
              <meshStandardMaterial {...M.aluminum} />
            </mesh>
            {Array.from({ length: 12 }, (_, k) => {
              const a = (k / 12) * Math.PI * 2;
              return (
                <mesh key={k} position={[Math.cos(a) * 0.062, -0.007, Math.sin(a) * 0.062]}>
                  <boxGeometry args={[0.006, 0.004, 0.006]} />
                  <meshStandardMaterial {...M.darkMetal} />
                </mesh>
              );
            })}
            <mesh position={[0.03, -0.034, 0]}>
              <boxGeometry args={[0.012, 0.006, 0.012]} />
              <meshBasicMaterial color={lit} toneMapped={false} />
            </mesh>
          </group>
          {/* Hinges */}
          {[-0.07, 0.07].map((y) => (
            <mesh key={y} position={[0.17, y, -0.135]}>
              <cylinderGeometry args={[0.012, 0.012, 0.05, 10]} />
              <meshStandardMaterial {...M.steel} />
            </mesh>
          ))}
        </group>
      </Part>

      {/* AI mind: a sensor head on a neck, with a big lens and soft lit rings */}
      <Part id="mind" {...p}>
        <group position={[0, 0.61, 0.24]}>
          <mesh position={[0, 0.09, 0]}>
            <cylinderGeometry args={[0.035, 0.045, 0.18, 14]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <group position={[0, 0.26, 0.02]}>
            <RoundedBox args={[0.34, 0.18, 0.2]} radius={0.06} smoothness={3}>
              <meshStandardMaterial {...paint} roughness={0.32} />
            </RoundedBox>
            <mesh position={[0, 0, 0.1]}>
              <boxGeometry args={[0.28, 0.12, 0.01]} />
              <meshStandardMaterial {...M.gloss} />
            </mesh>
            {/* Main lens: a bezel, dark glass, and a lit iris */}
            <mesh position={[-0.05, 0, 0.108]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.048, 0.01, 8, 28]} />
              <meshStandardMaterial {...M.steel} />
            </mesh>
            <mesh position={[-0.05, 0, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
              <sphereGeometry args={[0.045, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshPhysicalMaterial color="#0B1320" roughness={0.05} metalness={0.3} clearcoat={1} />
            </mesh>
            <mesh position={[-0.05, 0, 0.147]}>
              <circleGeometry args={[0.016, 20]} />
              <meshBasicMaterial color={lit} toneMapped={false} />
            </mesh>
            {/* A second, smaller sensor */}
            <mesh position={[0.08, 0.015, 0.11]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.022, 0.022, 0.016, 16]} />
              <meshStandardMaterial {...M.gloss} />
            </mesh>
            <mesh position={[0.08, -0.035, 0.106]}>
              <boxGeometry args={[0.05, 0.008, 0.004]} />
              <meshBasicMaterial color={soft} toneMapped={false} />
            </mesh>
            {/* Soft rings round the head */}
            <group ref={rings}>
              {[0, 1].map((k) => (
                <mesh key={k} rotation={[Math.PI / 2 + (k ? 0.35 : -0.35), 0, 0]}>
                  <torusGeometry args={[0.27 + k * 0.03, 0.005, 6, 48]} />
                  <meshBasicMaterial color={ringGlow} transparent opacity={0.55} toneMapped={false} depthWrite={false} />
                </mesh>
              ))}
            </group>
          </group>
        </group>
      </Part>

      {/* Maker arm: a turret, two links with joints, and a two-finger gripper */}
      <Part id="arm" {...p}>
        <group position={[-0.32, 0.61, 0.2]}>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.08, 0.09, 0.06, 20]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <mesh position={[0, 0.08, 0]}>
            <sphereGeometry args={[0.05, 18, 12]} />
            <meshStandardMaterial {...M.steel} />
          </mesh>
          {/* Upper link, out and up */}
          <group position={[0, 0.08, 0]} rotation={[0, 0, 0.75]}>
            <RoundedBox args={[0.06, 0.32, 0.06]} radius={0.02} position={[0, 0.16, 0]}>
              <meshStandardMaterial {...paint} />
            </RoundedBox>
            <mesh position={[0, 0.16, 0.031]}>
              <boxGeometry args={[0.02, 0.18, 0.004]} />
              <meshStandardMaterial color={accent} roughness={0.45} />
            </mesh>
            <group position={[0, 0.32, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.042, 0.042, 0.08, 18]} />
                <meshStandardMaterial {...M.darkMetal} />
              </mesh>
              {/* Forearm, folded back down toward the deck */}
              <group rotation={[0, 0, -1.9]}>
                <RoundedBox args={[0.05, 0.26, 0.05]} radius={0.018} position={[0, 0.13, 0]}>
                  <meshStandardMaterial {...paint} />
                </RoundedBox>
                <group position={[0, 0.27, 0]}>
                  <mesh>
                    <sphereGeometry args={[0.03, 14, 10]} />
                    <meshStandardMaterial {...M.steel} />
                  </mesh>
                  <mesh position={[0, 0.035, 0]}>
                    <boxGeometry args={[0.09, 0.025, 0.05]} />
                    <meshStandardMaterial {...M.darkMetal} />
                  </mesh>
                  {[-1, 1].map((s) => (
                    <mesh key={s} position={[s * 0.034, 0.075, 0]} rotation={[0, 0, -s * 0.18]}>
                      <boxGeometry args={[0.014, 0.07, 0.03]} />
                      <meshStandardMaterial {...M.aluminum} />
                    </mesh>
                  ))}
                </group>
              </group>
            </group>
          </group>
        </group>
      </Part>

      {/* Launch thrusters: two pods at the back, each with a bell nozzle and a faint lit throat */}
      <Part id="thrusters" {...p}>
        <group>
          {[-1, 1].map((s, i) => (
            <group key={s} position={[s * 0.36, 0.42, -0.5]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.075, 0.075, 0.22, 22]} />
                <meshStandardMaterial {...M.darkMetal} />
              </mesh>
              <mesh position={[0, 0, 0.115]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.078, 0.078, 0.02, 22]} />
                <meshStandardMaterial color={accent} metalness={0.4} roughness={0.4} />
              </mesh>
              <group position={[0, 0, -0.11]} rotation={[Math.PI / 2, 0, 0]}>
                <mesh>
                  <latheGeometry args={[bell, 24]} />
                  <meshStandardMaterial {...M.steel} roughness={0.35} side={THREE.DoubleSide} />
                </mesh>
              </group>
              <mesh position={[0, 0, -0.125]} rotation={[0, Math.PI, 0]}>
                <circleGeometry args={[0.05, 20]} />
                <meshBasicMaterial color={soft} toneMapped={false} />
              </mesh>
              <mesh ref={(el) => void (plumes.current[i] = el)} position={[0, 0, -0.32]} rotation={[-Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.07, 0.16, 18, 1, true]} />
                <meshBasicMaterial color={palette.signal} transparent opacity={0.16} toneMapped={false} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
              </mesh>
              {/* The flame's hot core: only while the thrusters fire, in the launch */}
              <mesh ref={(el) => void (flames.current[i] = el)} position={[0, 0, -0.32]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
                <coneGeometry args={[0.04, 0.16, 14, 1, true]} />
                <meshBasicMaterial color={flameGlow} transparent opacity={0.85} toneMapped={false} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
              </mesh>
            </group>
          ))}
        </group>
      </Part>
    </group>
  );
}
