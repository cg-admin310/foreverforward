"use client";

/**
 * The neighborhood block in 3D: a South LA street at night. It only mounts on
 * devices that can run it (see NeighborhoodBlock); everyone else keeps the
 * drawing. Each of the five places plays its own short story when picked, so
 * the motion means something:
 *
 *   learn    light flows from the learning center to the homes, which light up
 *   train    people walk into the tower and it lights up floor by floor
 *   explore  the rooftop dish turns, locks on a satellite, and the signal
 *            comes back down to the homes (the one place space belongs)
 *   help     lines of light grow from the community hall to the shops and the
 *            clinic, and each one powers up
 *   gather   string lights come on in the park, the screen plays, people come
 *
 * The camera glides to the chosen place. Labels in the scene are mouse
 * shortcuts only (aria-hidden); the real buttons live outside the canvas.
 */

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import type { BlockPlace } from "@/lib/data/block";

type PlaceId = BlockPlace["id"];

// Lamplight palette.
const P = {
  sky: "#070F26",
  night: "#0F1E45",
  deep: "#0A1533",
  wall: "#1B2D5C",
  wall2: "#22376E",
  roof: "#22376E",
  road: "#0B1430",
  walk: "#16264F",
  lamp: "#FFC85C",
  marigold: "#F2A93B",
  cream: "#FDE7C2",
  steel: "#B8C2DC",
  sky2: "#8FA9E8",
};

/* -------------------------------------------------------------------------- */
/* Small helpers                                                               */
/* -------------------------------------------------------------------------- */

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const damp = THREE.MathUtils.damp;

/** Windows drawn into a canvas: `map` is how the wall looks, `lit` is which windows glow. */
function windowTextures(cols: number, rows: number, seed: number, litShare: number) {
  const cell = 32;
  const w = cols * cell;
  const h = rows * cell;
  const mk = () => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  };
  const a = mk();
  const b = mk();
  const ca = a.getContext("2d")!;
  const cb = b.getContext("2d")!;
  ca.fillStyle = "#2E467F";
  ca.fillRect(0, 0, w, h);
  // A floor line every row, so walls read as built, not flat.
  ca.fillStyle = "rgba(10,21,51,0.35)";
  for (let y = 1; y < rows; y++) ca.fillRect(0, y * cell - 1, w, 2);
  cb.fillStyle = "#000";
  cb.fillRect(0, 0, w, h);
  const r = rng(seed);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const on = r() < litShare;
      const px = x * cell + 11;
      const py = y * cell + 9;
      ca.fillStyle = on ? "#7A6230" : "#13224A";
      ca.fillRect(px, py, cell - 22, cell - 16);
      if (on) {
        const g = 0.55 + r() * 0.45;
        cb.fillStyle = `rgba(255,255,255,${g})`;
        cb.fillRect(px, py, cell - 22, cell - 16);
      }
    }
  }
  const map = new THREE.CanvasTexture(a);
  const lit = new THREE.CanvasTexture(b);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, lit]) {
    t.anisotropy = 4;
    t.needsUpdate = true;
  }
  return { map, lit };
}

/** A box building whose sides have windows and whose top is plain roof. */
function useBuildingMaterials(cols: number, rows: number, seed: number, litShare = 0.55) {
  return useMemo(() => {
    const { map, lit } = windowTextures(cols, rows, seed, litShare);
    const side = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      map,
      emissive: new THREE.Color(P.lamp),
      emissiveMap: lit,
      emissiveIntensity: 0.35,
      roughness: 0.85,
      metalness: 0.05,
    });
    const roof = new THREE.MeshStandardMaterial({ color: P.roof, roughness: 0.95 });
    // Box faces: +x, -x, +y (roof), -y, +z, -z.
    return [side, side, roof, roof, side, side];
  }, [cols, rows, seed, litShare]);
}

/* -------------------------------------------------------------------------- */
/* Pieces of the street                                                        */
/* -------------------------------------------------------------------------- */

function Building({
  position,
  size,
  cols,
  rows,
  seed,
  litShare,
  glow,
  onPick,
}: {
  position: [number, number, number];
  size: [number, number, number];
  cols: number;
  rows: number;
  seed: number;
  litShare?: number;
  /** 0..1 target brightness, read every frame. */
  glow: () => number;
  onPick?: () => void;
}) {
  const mats = useBuildingMaterials(cols, rows, seed, litShare);
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    const mesh = ref.current;
    if (!mesh) return;
    const side = (mesh.material as THREE.MeshStandardMaterial[])[0];
    side.emissiveIntensity = damp(side.emissiveIntensity, 0.3 + glow() * 1.9, 4, dt);
  });
  return (
    <mesh
      ref={ref}
      position={[position[0], position[1] + size[1] / 2, position[2]]}
      material={mats}
      onClick={onPick ? (e) => (e.stopPropagation(), onPick()) : undefined}
      onPointerOver={onPick ? () => (document.body.style.cursor = "pointer") : undefined}
      onPointerOut={onPick ? () => (document.body.style.cursor = "") : undefined}
    >
      <boxGeometry args={size} />
    </mesh>
  );
}

/** A triangular roof (a three-sided prism) sitting on a box of the given width and depth. */
function GableRoof({ position, width, depth, height, color = P.roof }: {
  position: [number, number, number]; width: number; depth: number; height: number; color?: string;
}) {
  const geo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-width / 2 - 0.12, 0);
    shape.lineTo(width / 2 + 0.12, 0);
    shape.lineTo(0, height);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: depth + 0.2, bevelEnabled: false });
    g.translate(0, 0, -(depth + 0.2) / 2);
    return g;
  }, [width, depth, height]);
  return (
    <mesh position={position} geometry={geo}>
      <meshStandardMaterial color={color} roughness={0.9} />
    </mesh>
  );
}

function Palm({ position, height = 3.2, lean = 0.12 }: { position: [number, number, number]; height?: number; lean?: number }) {
  const fronds = useMemo(() => Array.from({ length: 7 }, (_, i) => (i / 7) * Math.PI * 2), []);
  return (
    <group position={position} rotation={[0, 0, lean]}>
      <mesh position={[0, height / 2, 0]}>
        <cylinderGeometry args={[0.05, 0.09, height, 6]} />
        <meshStandardMaterial color="#0A1330" roughness={1} />
      </mesh>
      {fronds.map((a) => (
        <mesh key={a} position={[Math.cos(a) * 0.45, height - 0.05, Math.sin(a) * 0.45]} rotation={[0.55 * Math.sin(a), -a, -0.55 * Math.cos(a) - 0.2]}>
          <boxGeometry args={[1.0, 0.02, 0.16]} />
          <meshStandardMaterial color="#0A1330" roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

let poolTexture: THREE.CanvasTexture | null = null;
function lightPool() {
  if (poolTexture) return poolTexture;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,200,92,0.55)");
  grad.addColorStop(0.45, "rgba(255,200,92,0.18)");
  grad.addColorStop(1, "rgba(255,200,92,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  poolTexture = new THREE.CanvasTexture(c);
  return poolTexture;
}

function StreetLamp({ position }: { position: [number, number, number] }) {
  const pool = useMemo(() => lightPool(), []);
  return (
    <group position={position}>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.03, 0.04, 1.8, 6]} />
        <meshStandardMaterial color="#0A1330" />
      </mesh>
      <mesh position={[0, 1.82, 0]}>
        <sphereGeometry args={[0.09, 12, 12]} />
        <meshBasicMaterial color={P.lamp} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.8, 2.8]} />
        <meshBasicMaterial map={pool} transparent opacity={0.55} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Person({ color = "#9AA6C4" }: { color?: string }) {
  return (
    <group>
      <mesh position={[0, 0.32, 0]}>
        <capsuleGeometry args={[0.1, 0.32, 4, 8]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.66, 0]}>
        <sphereGeometry args={[0.09, 10, 10]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} roughness={0.8} />
      </mesh>
    </group>
  );
}

function Satellite({ glow = false }: { glow?: boolean }) {
  return (
    <group scale={0.95}>
      {glow && (
        <mesh>
          <sphereGeometry args={[0.55, 16, 16]} />
          <meshBasicMaterial color={P.lamp} transparent opacity={0.18} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      <mesh>
        <boxGeometry args={[0.5, 0.32, 0.32]} />
        <meshStandardMaterial color={P.steel} metalness={0.6} roughness={0.35} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.75, 0, 0]}>
          <boxGeometry args={[0.9, 0.02, 0.4]} />
          <meshStandardMaterial color="#2B4C9B" emissive="#2B4C9B" emissiveIntensity={0.4} metalness={0.4} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 0.22, 0]}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshBasicMaterial color={glow ? P.lamp : P.cream} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** A glowing tube along a curve that grows from 0 to `progress` (read each frame). */
function GrowingBeam({ curve, progress, radius = 0.045 }: { curve: THREE.Curve<THREE.Vector3>; progress: () => number; radius?: number }) {
  const geo = useMemo(() => new THREE.TubeGeometry(curve, 48, radius, 6, false), [curve, radius]);
  const ref = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const g = mesh.geometry as THREE.BufferGeometry;
    const total = g.index ? g.index.count : 0;
    const p = THREE.MathUtils.clamp(progress(), 0, 1);
    // Tube indices run segment by segment, so a draw range reveals it along the curve.
    const n = Math.floor((p * total) / 36) * 36;
    g.setDrawRange(0, n);
    mesh.visible = n > 0;
  });
  return (
    <mesh ref={ref} geometry={geo}>
      <meshBasicMaterial color={P.lamp} toneMapped={false} transparent opacity={0.95} />
    </mesh>
  );
}

/* -------------------------------------------------------------------------- */
/* Layout                                                                      */
/* -------------------------------------------------------------------------- */

const BACK = -3; // z of the main row
const FRONT = 3.6; // z of the homes across the street

const ANCHORS: Record<PlaceId, THREE.Vector3> = {
  learn: new THREE.Vector3(-9, 3.6, BACK),
  train: new THREE.Vector3(-4.5, 7.2, BACK),
  explore: new THREE.Vector3(0, 3.6, BACK),
  help: new THREE.Vector3(4.5, 4.2, BACK),
  gather: new THREE.Vector3(9.6, 3.4, BACK + 0.6),
};

const LABELS: { id: PlaceId; n: number; label: string }[] = [
  { id: "learn", n: 1, label: "Learn" },
  { id: "train", n: 2, label: "Train" },
  { id: "explore", n: 3, label: "Explore" },
  { id: "help", n: 4, label: "Tech help" },
  { id: "gather", n: 5, label: "Gather" },
];

const HOMES = [-10.4, -7.2, -3.4, -0.2, 3.2, 6.6].map((x) => new THREE.Vector3(x, 0, FRONT));

/**
 * What the street's pieces read every frame (brightness, how far a beam has
 * grown). There's one street on the page, so one shared, mutable state that
 * the story writes in useFrame and the pieces read in theirs.
 */
const S = {
  glow: { learn: 0, train: 0, explore: 0, help: 0, gather: 0 } as Record<PlaceId, number>,
  homes: HOMES.map(() => 0),
  shop: 0,
  clinic: 0,
  church: 0,
  lines: [0, 0, 0],
  beamUp: 0,
  beamDown: [0, 0, 0],
};

/* -------------------------------------------------------------------------- */
/* The scene                                                                   */
/* -------------------------------------------------------------------------- */

function Sky() {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(80, 32, 16);
    const top = new THREE.Color(P.sky);
    const bottom = new THREE.Color("#22376E");
    const colors: number[] = [];
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const t = THREE.MathUtils.clamp((pos.getY(i) + 6) / 40, 0, 1);
      const c = bottom.clone().lerp(top, Math.pow(t, 0.7));
      colors.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    return g;
  }, []);
  const stars = useMemo(() => {
    const r = rng(9);
    const pts: number[] = [];
    for (let i = 0; i < 420; i++) {
      const th = r() * Math.PI * 2;
      const ph = 0.08 + r() * 0.9;
      const rad = 70;
      pts.push(Math.cos(th) * Math.cos(ph) * rad, Math.sin(ph) * rad * 0.7 + 4, Math.sin(th) * Math.cos(ph) * rad - 10);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  return (
    <group>
      <mesh geometry={geo}>
        <meshBasicMaterial vertexColors side={THREE.BackSide} depthWrite={false} fog={false} />
      </mesh>
      {/* The moon, low over the skyline */}
      <mesh position={[-24, 15, -42]}>
        <circleGeometry args={[1.3, 48]} />
        <meshBasicMaterial color="#FDF3DC" toneMapped={false} fog={false} />
      </mesh>
      <mesh position={[-24, 15, -42.1]}>
        <circleGeometry args={[3.6, 48]} />
        <meshBasicMaterial color="#8FA9E8" transparent opacity={0.12} fog={false} depthWrite={false} />
      </mesh>
      <points geometry={stars}>
        <pointsMaterial color="#F5F7FC" size={0.22} sizeAttenuation transparent opacity={0.8} fog={false} />
      </points>
    </group>
  );
}

function Skyline() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const { map, lit } = useMemo(() => windowTextures(6, 10, 77, 0.3), []);
  const count = 46;
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const r = rng(5);
    const o = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const x = -30 + (i / count) * 60 + (r() - 0.5);
      const h = 1.2 + r() * 3.6;
      const w = 1.4 + r() * 2.0;
      o.position.set(x, h / 2, -12 - r() * 8);
      o.scale.set(w, h, 1.4);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial map={map} emissive={P.lamp} emissiveMap={lit} emissiveIntensity={0.18} color="#6A7AA6" roughness={1} />
    </instancedMesh>
  );
}

function Car({ lane, speed, offset, color }: { lane: number; speed: number; offset: number; color: string }) {
  const ref = useRef<THREE.Group>(null);
  const dir = Math.sign(speed);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const span = 36;
    const x = ((((clock.elapsedTime * speed + offset) % span) + span) % span) - span / 2;
    ref.current.position.set(x, 0, lane);
  });
  return (
    <group ref={ref} rotation={[0, dir > 0 ? 0 : Math.PI, 0]}>
      <mesh position={[0, 0.22, 0]}>
        <boxGeometry args={[1.1, 0.3, 0.55]} />
        <meshStandardMaterial color={color} metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[-0.05, 0.43, 0]}>
        <boxGeometry args={[0.6, 0.18, 0.5]} />
        <meshStandardMaterial color="#0A1330" metalness={0.3} roughness={0.3} />
      </mesh>
      {[-0.18, 0.18].map((z) => (
        <mesh key={z} position={[0.56, 0.24, z]}>
          <boxGeometry args={[0.02, 0.06, 0.1]} />
          <meshBasicMaterial color={P.cream} toneMapped={false} />
        </mesh>
      ))}
      {[-0.18, 0.18].map((z) => (
        <mesh key={`t${z}`} position={[-0.56, 0.24, z]}>
          <boxGeometry args={[0.02, 0.06, 0.1]} />
          <meshBasicMaterial color="#E0453A" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** Where the camera goes for each place, framed so the whole story is in shot. */
const FRAMES: Record<PlaceId, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  learn: { pos: new THREE.Vector3(-5.8, 8.2, 14), target: new THREE.Vector3(-6.2, 1.0, 0.2) },
  train: { pos: new THREE.Vector3(-3.4, 7.2, 14.5), target: new THREE.Vector3(-4.3, 3.0, -1.6) },
  explore: { pos: new THREE.Vector3(1.2, 6.8, 15.5), target: new THREE.Vector3(1.0, 4.4, -2.6) },
  help: { pos: new THREE.Vector3(4.4, 8.6, 13.5), target: new THREE.Vector3(4.6, 1.4, 0.1) },
  gather: { pos: new THREE.Vector3(8.4, 6.2, 12.5), target: new THREE.Vector3(9.4, 1.4, -1.2) },
};

/** Drives the camera: a slow drift, and a glide to the chosen place. */
function CameraRig({ active }: { active: PlaceId | null }) {
  const target = useRef(new THREE.Vector3(0, 2.9, -1.6));
  useFrame(({ clock, camera }, dt) => {
    const t = clock.elapsedTime;
    const f = active ? FRAMES[active] : null;
    const goalTarget = f ? f.target : new THREE.Vector3(0, 2.9, -1.6);
    const goalPos = f
      ? new THREE.Vector3(f.pos.x + Math.sin(t * 0.15) * 0.3, f.pos.y, f.pos.z)
      : new THREE.Vector3(Math.sin(t * 0.08) * 1.2, 8.4, 21);
    camera.position.x = damp(camera.position.x, goalPos.x, 2.2, dt);
    camera.position.y = damp(camera.position.y, goalPos.y, 2.2, dt);
    camera.position.z = damp(camera.position.z, goalPos.z, 2.2, dt);
    target.current.x = damp(target.current.x, goalTarget.x, 2.6, dt);
    target.current.y = damp(target.current.y, goalTarget.y, 2.6, dt);
    target.current.z = damp(target.current.z, goalTarget.z, 2.6, dt);
    camera.lookAt(target.current);
  });
  return null;
}

function Street({ active, onPick }: { active: PlaceId | null; onPick: (id: PlaceId) => void }) {
  const story = useRef({ id: null as PlaceId | null, start: 0 });
  const floors = useRef<THREE.MeshBasicMaterial[]>([]);
  const walkers = useRef<(THREE.Group | null)[]>([]);
  const crowd = useRef<(THREE.Group | null)[]>([]);
  const pulses = useRef<(THREE.Mesh | null)[]>([]);
  const dish = useRef<THREE.Group>(null);
  const sat = useRef<THREE.Group>(null);
  const screen = useRef<THREE.MeshBasicMaterial>(null);
  const bulbs = useRef<THREE.MeshBasicMaterial[]>([]);
  const warm = useRef<THREE.PointLight>(null);

  const learnPath = useMemo(
    () =>
      HOMES.slice(0, 4).map(
        (h) =>
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(-9, 0.08, BACK + 1.6),
            new THREE.Vector3((h.x - 9) / 2, 0.08, 0.4),
            new THREE.Vector3(h.x, 0.08, FRONT - 0.9),
          ]),
      ),
    [],
  );
  const satPos = useMemo(() => new THREE.Vector3(1.8, 8.4, -4.5), []);
  const beamUp = useMemo(
    () => new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.25, 3.15, BACK), new THREE.Vector3(0.6, 6.4, BACK - 1.2), satPos.clone()),
    [satPos],
  );
  const beamDowns = useMemo(
    () =>
      [HOMES[2], HOMES[3], HOMES[4]].map(
        (h) => new THREE.QuadraticBezierCurve3(satPos.clone(), new THREE.Vector3((h.x + satPos.x) / 2, 6, 0.5), new THREE.Vector3(h.x, 1.4, h.z)),
      ),
    [satPos],
  );
  const helpLines = useMemo(() => {
    const from = new THREE.Vector3(4.5, 2.6, BACK + 1.2);
    return [
      new THREE.Vector3(2.0, 1.8, BACK + 1.0), // shop
      new THREE.Vector3(7.0, 2.0, BACK + 1.0), // clinic
      new THREE.Vector3(5.2, 1.4, FRONT - 0.4), // church across the street
    ].map((to) => new THREE.QuadraticBezierCurve3(from, new THREE.Vector3((from.x + to.x) / 2, 3.6, (from.z + to.z) / 2), to));
  }, []);
  const bulbPositions = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const a = new THREE.Vector3(8.0, 1.7, BACK + 2.4);
    const b = new THREE.Vector3(11.4, 1.7, BACK + 2.4);
    for (let i = 0; i <= 11; i++) {
      const t = i / 11;
      const p = a.clone().lerp(b, t);
      p.y -= Math.sin(t * Math.PI) * 0.35;
      pts.push(p);
    }
    return pts;
  }, []);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    if (story.current.id !== active) story.current = { id: active, start: t };
    const s = t - story.current.start; // seconds into the current story
    const id = active;

    // Each place's building is bright while it's chosen.
    (Object.keys(S.glow) as PlaceId[]).forEach((k) => (S.glow[k] = id === k ? 1 : 0));

    // Homes: lit by learning (one by one) or by the satellite signal.
    const homeTargets = HOMES.map((_, i) => {
      if (id === "learn") return s > 1.2 + i * 0.5 ? 1 : 0.15;
      if (id === "explore") return i >= 2 && i <= 4 && s > 3.0 + (i - 2) * 0.35 ? 1 : 0.15;
      return 0.15;
    });
    homeTargets.forEach((v, i) => (S.homes[i] = v));

    // 1. Learn: pulses travel from the library to four homes, on repeat.
    pulses.current.forEach((m, i) => {
      if (!m) return;
      const on = id === "learn";
      m.visible = on;
      if (on) {
        const u = ((s * 0.45 + i * 0.13) % 1 + 1) % 1;
        m.position.copy(learnPath[i].getPointAt(u));
      }
    });

    // 2. Train: people cross the street into the tower; floors light bottom to top.
    walkers.current.forEach((g, i) => {
      if (!g) return;
      const on = id === "train";
      g.visible = on;
      if (!on) return;
      const u = THREE.MathUtils.clamp((s - i * 0.45) / 3.2, 0, 1);
      const from = HOMES[i + 1];
      g.position.set(THREE.MathUtils.lerp(from.x, -4.5 + (i - 1.5) * 0.25, u), 0, THREE.MathUtils.lerp(from.z - 0.8, BACK + 1.35, u));
      g.visible = u < 0.999;
    });
    floors.current.forEach((m, i) => {
      const lit = id === "train" && s > 1.4 + i * 0.32;
      m.opacity = damp(m.opacity, lit ? 0.95 : 0, 6, dt);
    });

    // 3. Explore: the dish turns to the satellite, the beam goes up, then down.
    if (dish.current) {
      const aim = id === "explore" ? -0.55 : 0.25;
      dish.current.rotation.z = damp(dish.current.rotation.z, aim, 3, dt);
      dish.current.rotation.y = damp(dish.current.rotation.y, id === "explore" ? -0.5 : 0.4, 3, dt);
    }
    if (sat.current) {
      // Idle: the satellite crosses the sky slowly. Exploring: it holds above the house.
      const ix = ((t * 0.35) % 34) - 17;
      const tx = id === "explore" ? satPos.x : ix;
      sat.current.position.x = id === "explore" ? damp(sat.current.position.x, tx, 2, dt) : ix;
      sat.current.position.y = satPos.y;
      sat.current.position.z = satPos.z;
      sat.current.rotation.y = t * 0.2;
    }
    S.beamUp = id === "explore" ? (s - 1.0) / 1.2 : 0;
    S.beamDown.forEach((_, i) => (S.beamDown[i] = id === "explore" ? (s - 2.3 - i * 0.25) / 0.9 : 0));

    // 4. Tech help: lines grow out to the neighbors, then they light up.
    S.lines.forEach((_, i) => (S.lines[i] = id === "help" ? (s - 0.6 - i * 0.5) / 1.1 : 0));
    S.shop = id === "help" && s > 1.8 ? 1 : 0;
    S.clinic = id === "help" && s > 2.3 ? 1 : 0;
    S.church = id === "help" && s > 2.8 ? 1 : 0;

    // 5. Gather: string lights on one by one, the screen plays, people arrive.
    bulbs.current.forEach((m, i) => {
      const on = id === "gather" && s > 0.4 + i * 0.12;
      m.color.set(on ? P.lamp : "#3A3F55");
    });
    if (screen.current) {
      if (id === "gather" && s > 1.2) {
        const h = 0.55 + 0.08 * Math.sin(t * 1.7);
        screen.current.color.setHSL(h, 0.55, 0.45 + 0.12 * Math.sin(t * 3.1));
      } else {
        screen.current.color.set("#24397A");
      }
    }
    crowd.current.forEach((g, i) => {
      if (!g) return;
      const on = id === "gather";
      const u = on ? THREE.MathUtils.clamp((s - 0.8 - i * 0.3) / 2.2, 0, 1) : 0;
      g.visible = u > 0;
      g.position.set(THREE.MathUtils.lerp(9.6 + (i - 2) * 1.4, 9.0 + i * 0.42, u), 0, THREE.MathUtils.lerp(FRONT, BACK + 2.9 + (i % 2) * 0.35, u));
    });

    // A warm light follows the story.
    if (warm.current) {
      const a = id ? ANCHORS[id] : null;
      warm.current.intensity = damp(warm.current.intensity, a ? 9 : 0, 3, dt);
      if (a) {
        warm.current.position.x = damp(warm.current.position.x, a.x, 3, dt);
        warm.current.position.z = damp(warm.current.position.z, a.z + 3, 3, dt);
      }
    }
  });

  const pick = (id: PlaceId) => () => onPick(id);

  return (
    <group>
      {/* Ground: sidewalks, road, lane marks */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[80, 40]} />
        <meshStandardMaterial color={P.deep} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0.3]}>
        <planeGeometry args={[60, 3.2]} />
        <meshStandardMaterial color={P.road} roughness={0.9} />
      </mesh>
      {Array.from({ length: 22 }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-26 + i * 2.5, 0.02, 0.3]}>
          <planeGeometry args={[1.1, 0.07]} />
          <meshBasicMaterial color={P.steel} transparent opacity={0.35} />
        </mesh>
      ))}

      {/* 1. Learning center */}
      <group>
        <Building position={[-9, 0, BACK]} size={[3.2, 2.4, 2.4]} cols={5} rows={3} seed={11} litShare={0.6} glow={() => S.glow.learn} onPick={pick("learn")} />
        <GableRoof position={[-9, 2.4, BACK]} width={3.2} depth={2.4} height={0.9} />
        <mesh position={[-9, 0.08, BACK + 1.45]}>
          <boxGeometry args={[1.6, 0.16, 0.5]} />
          <meshStandardMaterial color={P.wall2} />
        </mesh>
      </group>

      {/* 2. Training tower, with floor bands that light up */}
      <group>
        <Building position={[-4.5, 0, BACK]} size={[2.4, 6.4, 2.4]} cols={4} rows={10} seed={23} litShare={0.45} glow={() => S.glow.train} onPick={pick("train")} />
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} position={[-4.5, 0.55 + i * 0.72, BACK + 1.215]}>
            <planeGeometry args={[2.2, 0.12]} />
            <meshBasicMaterial
              ref={(m) => {
                if (m) floors.current[i] = m;
              }}
              color={P.lamp}
              transparent
              opacity={0}
              toneMapped={false}
            />
          </mesh>
        ))}
        <mesh position={[-4.5, 6.9, BACK]}>
          <cylinderGeometry args={[0.03, 0.03, 1.0, 6]} />
          <meshStandardMaterial color={P.steel} />
        </mesh>
        <mesh position={[-4.5, 7.42, BACK]}>
          <sphereGeometry args={[0.07, 8, 8]} />
          <meshBasicMaterial color="#E0453A" toneMapped={false} />
        </mesh>
      </group>

      {/* 3. House with a rooftop dish */}
      <group>
        <Building position={[0, 0, BACK]} size={[2.8, 1.8, 2.2]} cols={4} rows={2} seed={31} litShare={0.6} glow={() => S.glow.explore} onPick={pick("explore")} />
        <GableRoof position={[0, 1.8, BACK]} width={2.8} depth={2.2} height={1.1} />
        <group ref={dish} position={[0.25, 3.05, BACK]}>
          <mesh rotation={[0, 0, 0]}>
            <sphereGeometry args={[0.42, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2.6]} />
            <meshStandardMaterial color={P.steel} side={THREE.DoubleSide} metalness={0.4} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.6, 6]} />
            <meshStandardMaterial color={P.steel} />
          </mesh>
          <mesh position={[0, 0.62, 0]}>
            <sphereGeometry args={[0.05, 8, 8]} />
            <meshBasicMaterial color={P.lamp} toneMapped={false} />
          </mesh>
        </group>
      </group>

      {/* 4. Community hall, with the shop and clinic beside it and a church across the street */}
      <group>
        <Building position={[4.5, 0, BACK]} size={[3.0, 2.6, 2.6]} cols={5} rows={3} seed={41} litShare={0.55} glow={() => S.glow.help} onPick={pick("help")} />
        <GableRoof position={[4.5, 2.6, BACK]} width={3.0} depth={2.6} height={0.9} />
        <mesh position={[4.5, 3.75, BACK]}>
          <boxGeometry args={[0.22, 0.9, 0.22]} />
          <meshStandardMaterial color={P.roof} />
        </mesh>
        <Building position={[2.0, 0, BACK - 0.2]} size={[1.6, 1.8, 2.0]} cols={3} rows={2} seed={51} litShare={0.5} glow={() => S.shop} />
        <Building position={[7.0, 0, BACK - 0.2]} size={[1.7, 2.1, 2.0]} cols={3} rows={3} seed={57} litShare={0.5} glow={() => S.clinic} />
        <Building position={[5.2, 0, FRONT + 0.4]} size={[1.6, 1.4, 1.6]} cols={3} rows={2} seed={61} litShare={0.4} glow={() => S.church} />
        <GableRoof position={[5.2, 1.4, FRONT + 0.4]} width={1.6} depth={1.6} height={0.7} />
        {helpLines.map((c, i) => (
          <GrowingBeam key={i} curve={c} progress={() => S.lines[i]} radius={0.035} />
        ))}
      </group>

      {/* 5. The park: screen, string lights, people */}
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[9.7, 0.015, BACK + 1.3]}>
          <planeGeometry args={[4.6, 4.2]} />
          <meshStandardMaterial color="#13284A" roughness={1} />
        </mesh>
        {[8.6, 10.8].map((x) => (
          <mesh key={x} position={[x, 1.0, BACK + 0.2]}>
            <boxGeometry args={[0.08, 2.0, 0.08]} />
            <meshStandardMaterial color="#0A1330" />
          </mesh>
        ))}
        <mesh position={[9.7, 2.0, BACK + 0.22]} onClick={(e) => (e.stopPropagation(), onPick("gather"))}>
          <planeGeometry args={[2.3, 1.3]} />
          <meshBasicMaterial ref={screen} color="#24397A" toneMapped={false} />
        </mesh>
        {[8.0, 11.4].map((x) => (
          <mesh key={x} position={[x, 0.9, BACK + 2.4]}>
            <cylinderGeometry args={[0.025, 0.025, 1.8, 6]} />
            <meshStandardMaterial color="#0A1330" />
          </mesh>
        ))}
        {bulbPositions.map((p, i) => (
          <mesh key={i} position={p}>
            <sphereGeometry args={[0.045, 8, 8]} />
            <meshBasicMaterial
              ref={(m) => {
                if (m) bulbs.current[i] = m;
              }}
              color="#3A3F55"
              toneMapped={false}
            />
          </mesh>
        ))}
        {Array.from({ length: 5 }, (_, i) => (
          <group
            key={i}
            ref={(g) => {
              crowd.current[i] = g;
            }}
            visible={false}
            rotation={[0, Math.PI, 0]}
          >
            <Person />
          </group>
        ))}
      </group>

      {/* Homes across the street */}
      {HOMES.map((h, i) => (
        <group key={i}>
          <Building position={[h.x, 0, h.z]} size={[1.5, 1.2, 1.4]} cols={3} rows={2} seed={101 + i} litShare={0.7} glow={() => S.homes[i]} />
          <GableRoof position={[h.x, 1.2, h.z]} width={1.5} depth={1.4} height={0.6} />
        </group>
      ))}

      {/* Learning pulses and walkers */}
      {learnPath.map((_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            pulses.current[i] = m;
          }}
          visible={false}
        >
          <sphereGeometry args={[0.14, 12, 12]} />
          <meshBasicMaterial color={P.lamp} toneMapped={false} />
        </mesh>
      ))}
      {Array.from({ length: 4 }, (_, i) => (
        <group
          key={i}
          ref={(g) => {
            walkers.current[i] = g;
          }}
          visible={false}
        >
          <Person color="#FDE7C2" />
        </group>
      ))}

      {/* The satellite, and the signal up and down */}
      <group ref={sat} position={[satPos.x, satPos.y, satPos.z]}>
        <Satellite glow={active === "explore"} />
      </group>
      <GrowingBeam curve={beamUp} progress={() => S.beamUp} />
      {beamDowns.map((c, i) => (
        <GrowingBeam key={i} curve={c} progress={() => S.beamDown[i]} radius={0.03} />
      ))}

      {/* Street life */}
      {[-11.8, -6.8, -1.6, 2.8, 7.9, 12.6].map((x) => (
        <StreetLamp key={x} position={[x, 0, BACK + 1.7]} />
      ))}
      <Palm position={[-12.4, 0, BACK + 0.2]} height={3.6} />
      <Palm position={[-2.2, 0, BACK + 0.9]} height={3.0} lean={-0.1} />
      <Palm position={[12.2, 0, BACK + 0.6]} height={3.8} lean={-0.14} />
      <Palm position={[-8.6, 0, FRONT + 1.0]} height={2.8} />
      <Car lane={-0.15} speed={2.2} offset={0} color="#2B4C9B" />
      <Car lane={0.8} speed={-1.6} offset={11} color="#8A5300" />

      <pointLight ref={warm} position={[0, 3, 1]} color={P.lamp} intensity={0} distance={9} decay={1.6} />
    </group>
  );
}

/** DOM labels that follow their buildings; positions are written every frame (no React re-render). */
const LABEL_EL: Partial<Record<PlaceId, HTMLDivElement>> = {};
const _v = new THREE.Vector3();
function LabelProjector() {
  useFrame(({ camera, size }) => {
    for (const l of LABELS) {
      const el = LABEL_EL[l.id];
      if (!el) continue;
      const a = ANCHORS[l.id];
      _v.set(a.x, a.y + 0.45, a.z).project(camera);
      const x = ((_v.x + 1) / 2) * size.width;
      const y = ((1 - _v.y) / 2) * size.height;
      const inView = _v.z < 1 && x > -40 && x < size.width + 40 && y > -20 && y < size.height + 20;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
      el.style.opacity = inView ? "1" : "0";
    }
  });
  return null;
}

function Labels({ active, onPick }: { active: PlaceId | null; onPick: (id: PlaceId) => void }) {
  return (
    <>
      {LABELS.map((l) => {
        const on = active === l.id;
        return (
          <div
            key={l.id}
            ref={(el) => {
              if (el) LABEL_EL[l.id] = el;
              else delete LABEL_EL[l.id];
            }}
            // Mouse and touch shortcut; the real, keyboard-reachable buttons are outside the canvas.
            aria-hidden
            onClick={() => onPick(l.id)}
            className={
              "absolute left-0 top-0 flex cursor-pointer select-none items-center gap-1.5 whitespace-nowrap rounded-full border py-1 pl-1 pr-3 text-xs font-semibold opacity-0 shadow-[0_8px_24px_rgba(7,15,38,0.5)] transition-[opacity,background-color,border-color] " +
              (on ? "border-[#FFC85C] bg-[#FFC85C] text-[#0F1E45]" : "border-[#FFC85C]/60 bg-[#0F1E45]/85 ff-dark text-[#F5F7FC] hover:border-[#FFC85C]")
            }
            style={{ transform: "translate(-9999px, 0)" }}
          >
            <span className={"grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold " + (on ? "bg-[#0F1E45] ff-dark text-[#FFC85C]" : "bg-[#F2A93B] text-[#0F1E45]")}>
              {l.n}
            </span>
            {l.label}
          </div>
        );
      })}
    </>
  );
}

function Ready({ onReady }: { onReady: () => void }) {
  const done = useRef(false);
  useFrame(() => {
    if (!done.current) {
      done.current = true;
      // Wait one more frame so the first real frame is on screen before the drawing fades.
      requestAnimationFrame(onReady);
    }
  });
  return null;
}

export default function BlockScene({
  active,
  onPick,
  onReady,
  quality,
  paused,
}: {
  active: PlaceId | null;
  onPick: (id: PlaceId) => void;
  onReady: () => void;
  quality: "medium" | "high";
  paused: boolean;
}) {
  return (
    <div className="relative h-full w-full">
    <Canvas
      dpr={quality === "high" ? [1, 1.75] : [1, 1.25]}
      frameloop={paused ? "never" : "always"}
      gl={{ antialias: quality !== "high", powerPreference: "high-performance", alpha: false }}
      camera={{ position: [0, 8.4, 21], fov: 36, near: 0.5, far: 200 }}
      onCreated={({ gl, scene }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        scene.fog = new THREE.Fog("#13224A", 20, 42);
      }}
      onPointerMissed={() => (document.body.style.cursor = "")}
    >
      <Sky />
      <hemisphereLight args={["#5B7FD1", P.deep, 1.15]} />
      <directionalLight position={[-6, 12, 10]} intensity={1.1} color="#C8D6F5" />
      <directionalLight position={[8, 6, -6]} intensity={0.35} color="#FFC85C" />
      <ambientLight intensity={0.25} />
      <Skyline />
      <Street active={active} onPick={onPick} />
      <LabelProjector />
      <CameraRig active={active} />
      <Ready onReady={onReady} />
      <EffectComposer multisampling={0} enableNormalPass={false} resolutionScale={quality === "high" ? 1 : 0.5}>
          <Bloom mipmapBlur luminanceThreshold={0.78} luminanceSmoothing={0.14} intensity={quality === "high" ? 1.15 : 0.9} radius={0.7} />
          <ToneMapping mode={ToneMappingMode.NEUTRAL} />
          <Vignette offset={0.3} darkness={0.55} />
      </EffectComposer>
    </Canvas>
    <Labels active={active} onPick={onPick} />
    </div>
  );
}
