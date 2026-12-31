"use client";

// Two skies. In the lesson you fly behind Bessie, over fields. At the air show
// you're down on the grass with everybody else, looking up.

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { flyOn, newPlane, SKY, start, STEP, wander, type Trick, type Way } from "@/lib/lula/little/bessie";
import { sfx } from "@/lib/lula/sound";
import { Burst, type Pop } from "@/components/lula/little/factory/stage";
import { ease, ToyCanvas, type StageProps } from "@/components/lula/little/sync/toy-kit";
import { Biplane } from "./plane";

const { damp, clamp, lerp } = THREE.MathUtils;
const PAINTS = ["#ffbe3d", "#f0694c", "#2fb59b", "#3f8fe0", "#fffdf5"];
const mat = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
/** The same "random" numbers every time, so nothing jumps around. */
const rnd = (i: number, k = 1) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

type Spot = { at: [number, number, number]; size?: [number, number, number]; turn?: number; color?: string };
/** Lots of one shape, set down once. */
function Many({ spots, geometry, color }: { spots: Spot[]; geometry: THREE.BufferGeometry; color?: string }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const m = mesh.current!;
    spots.forEach((s, i) => {
      o.position.set(...s.at);
      o.scale.set(...(s.size ?? [1, 1, 1]));
      o.rotation.set(0, s.turn ?? 0, 0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, new THREE.Color(s.color ?? color ?? "#ffffff"));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [spots, color]);
  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, spots.length]} frustumCulled={false}>
      <meshStandardMaterial roughness={0.9} />
    </instancedMesh>
  );
}
const BOX = new THREE.BoxGeometry(1, 1, 1);
const BALL = new THREE.SphereGeometry(0.5, 14, 10);
const CONE = new THREE.ConeGeometry(0.5, 1, 10);
const ROOF = new THREE.ConeGeometry(0.78, 1, 4).rotateY(Math.PI / 4);

/* ---------- the lesson ---------- */

export type Place = "home" | "france";
export interface Cue {
  n: number;
  way: Way;
  ok: boolean;
}
const LOOKS: Record<Place, { ground: string; fields: string[]; wall: string; roof: string; leaf: string; haze: string }> = {
  home: { ground: "#d9b54e", fields: ["#e8c661", "#c99b3b", "#a8b04a", "#f0d684", "#d4a843"], wall: "#d2503b", roof: "#7a3324", leaf: "#7c9a3c", haze: "#ffe9bd" },
  france: { ground: "#7fbe5c", fields: ["#93cf69", "#66ab4e", "#e7d36a", "#b58ad6", "#a9d97c"], wall: "#fff1d6", roof: "#3f6db3", leaf: "#3f8f4c", haze: "#d3efff" },
};
const LONG = 64;
const DOWN = -3.4;

function Country({ place }: { place: Place }) {
  const l = LOOKS[place];
  const made = useMemo(() => {
    const fields: Spot[] = [];
    for (let i = 0; i < 16; i++) for (let j = 0; j < 6; j++) fields.push({ at: [(j - 2.5) * 5.4, DOWN, -i * 4 - 2], size: [5.1, 0.06, 3.7], color: l.fields[Math.floor(rnd(i * 7 + j) * l.fields.length)] });
    const trees: Spot[] = [];
    const tall = place === "france";
    for (let i = 0; i < 46; i++) {
      const x = (rnd(i, 2) - 0.5) * 30;
      const h = tall ? 1.3 + rnd(i, 3) * 0.7 : 0.7 + rnd(i, 3) * 0.4;
      trees.push({ at: [x, DOWN + h / 2, -rnd(i, 4) * LONG], size: tall ? [0.5, h, 0.5] : [h, h, h], color: rnd(i, 5) > 0.5 ? l.leaf : new THREE.Color(l.leaf).offsetHSL(0, 0, 0.06).getStyle() });
    }
    const homes = Array.from({ length: 9 }, (_, i): Spot => ({ at: [(rnd(i, 8) > 0.5 ? 1 : -1) * (2.4 + rnd(i, 9) * 7), DOWN + 0.45, -i * 7 - 3], size: [1.3, 0.9, 1.1], turn: rnd(i, 10) * 0.8, color: l.wall }));
    const roofs = homes.map((h): Spot => ({ ...h, at: [h.at[0], DOWN + 1.2, h.at[2]], size: [1.4, 0.65, 1.2], color: l.roof }));
    const puffs: Spot[] = [];
    for (let i = 0; i < 12; i++) {
      const [x, y, z] = [(rnd(i, 12) > 0.5 ? 1 : -1) * (3.2 + rnd(i, 13) * 7), 0.4 + rnd(i, 14) * 3.4, -i * 5.3];
      for (let k = 0; k < 4; k++) puffs.push({ at: [x + (k - 1.5) * 0.72, y + (k % 2) * 0.24, z + (k % 3) * 0.2], size: [1.3 - Math.abs(k - 1.5) * 0.3, 0.9 - Math.abs(k - 1.5) * 0.2, 0.9] });
    }
    return { fields, trees, homes, roofs, puffs };
  }, [l, place]);
  return (
    <>
      <Many spots={made.fields} geometry={BOX} />
      <Many spots={made.trees} geometry={place === "france" ? CONE : BALL} />
      <Many spots={made.homes} geometry={BOX} />
      <Many spots={made.roofs} geometry={ROOF} />
      <Many spots={made.puffs} geometry={BALL} color="#ffffff" />
    </>
  );
}

export interface LessonView {
  place: Place;
  cue: Cue | null;
  /** How far the call so far has taken it from the middle. */
  from: [number, number];
  onCue: (c: Cue) => void;
}
function Lesson({ place, cue, from, onCue, still }: LessonView & { still: boolean }) {
  const one = useRef<THREE.Group>(null);
  const two = useRef<THREE.Group>(null);
  const me = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const pop = useRef<Pop>({ key: 0, at: [0, 0, 0], colors: PAINTS, wide: 0.9 });
  const s = useRef({ n: 0, t: 0, told: true, gone: 0, x: 0, y: 0, far: 0 });
  const l = LOOKS[place];
  const [H, V] = [1.25, 0.95];
  useFrame(({ camera, size, clock }, dt) => {
    const step = Math.min(dt, 0.05);
    const t = still ? 0 : clock.elapsedTime;
    const r = s.current;
    if (!still) r.gone = (r.gone + step * 7) % LONG;
    one.current!.position.z = r.gone + 6;
    two.current!.position.z = r.gone + 6 - LONG;
    if (cue && cue.n !== r.n) Object.assign(r, { n: cue.n, t: 0, told: false });
    let [gx, gy] = [from[0] * H, from[1] * V];
    let shake = 0;
    const hoop = ring.current!;
    hoop.visible = false;
    if (cue && !r.told) {
      r.t += step;
      const long = still ? 0.4 : cue.ok ? 1.15 : 0.95;
      const k = clamp(r.t / long, 0, 1);
      const [dx, dy] = STEP[cue.way];
      if (cue.ok) {
        const go = ease(clamp(k * 1.25, 0, 1));
        hoop.visible = true;
        hoop.position.set((from[0] + dx) * H, (from[1] + dy) * V, still ? 0 : lerp(-17, 0, k));
        [gx, gy] = [gx + dx * H * go, gy + dy * V * go];
      } else {
        const out = Math.sin(k * Math.PI) * 0.45;
        [gx, gy] = [gx + dx * out, gy + dy * out];
        shake = still ? 0 : Math.sin(r.t * 26) * 0.22 * (1 - k);
      }
      if (k >= 1) {
        r.told = true;
        if (cue.ok) {
          sfx.right();
          if (!still) pop.current = { key: pop.current.key + 1, at: [gx, gy, 0.2], colors: PAINTS, wide: 0.8 };
        }
        onCue(cue);
      }
    }
    const [px, py] = [r.x, r.y];
    r.x = damp(r.x, gx, still ? 99 : 9, step);
    r.y = damp(r.y, gy, still ? 99 : 9, step);
    const g = me.current!;
    g.position.set(r.x, r.y + Math.sin(t * 1.7) * 0.05, 0);
    // It leans into every turn.
    g.rotation.z = damp(g.rotation.z, clamp(((px - r.x) / step) * 0.2, -0.6, 0.6), 8, step) + shake;
    g.rotation.x = damp(g.rotation.x, clamp(((r.y - py) / step) * 0.17, -0.45, 0.45), 8, step);
    const cam = camera as THREE.PerspectiveCamera;
    const half = Math.tan((cam.fov * Math.PI) / 360);
    const D = Math.max(1.95 / half / (size.width / size.height), 1.95 / half);
    cam.position.set(r.x * 0.12, 1.15, D);
    cam.lookAt(r.x * 0.12, 0.12, 0);
  });
  return (
    <>
      <fog attach="fog" args={[l.haze, 22, 56]} />
      <hemisphereLight args={["#ffffff", l.ground, 0.25]} />
      <directionalLight position={[-4, 7, 5]} intensity={0.95} color="#fff1d6" />
      <mesh material={mats[place]} position={[0, DOWN - 0.08, -30]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[140, 110]} />
      </mesh>
      <group ref={one}>
        <Country place={place} />
      </group>
      <group ref={two}>
        <Country place={place} />
      </group>
      <mesh ref={ring} visible={false}>
        <torusGeometry args={[0.92, 0.085, 12, 44]} />
        <meshStandardMaterial color="#ffb92e" emissive="#ff9a1f" emissiveIntensity={0.55} roughness={0.35} />
      </mesh>
      <group ref={me}>
        <group scale={0.62}>
          <Biplane still={still} />
        </group>
      </group>
      <Burst pop={pop} many={48} />
    </>
  );
}
const mats = { home: mat(LOOKS.home.ground), france: mat(LOOKS.france.ground), grass: mat("#77bb58"), post: mat("#fff1cf"), bar: mat("#e8503a"), rope: mat("#8a4f2a") };

/* ---------- the air show ---------- */

export interface ShowView {
  /** Before anybody's in: two gates, or one. */
  open: boolean;
  flying: boolean;
  trick: { n: number; id: Trick } | null;
  onIn: () => void;
  onTrick: (t: Trick) => void;
}
const HOW_MANY = 28;
const GATE_X = 1.5;
const GATE_Z = 2.7;
const COATS = ["#e8503a", "#2f6fc4", "#ffbe3d", "#2fb59b", "#8d63c9", "#e77aa3", "#1c2b57"];
const DARK = ["#5a3420", "#7a4a2c", "#8f5a38", "#4a2a1a"];
const LIGHT = ["#f2c9a5", "#e5b38c", "#f7d7bb"];
/** Two lines at the start, one for each gate. Then everybody sits wherever they like. */
const PEOPLE = Array.from({ length: HOW_MANY }, (_, i) => {
  const left = i % 2 === 0;
  const k = Math.floor(i / 2);
  const seat = (i * 11) % HOW_MANY;
  const row = Math.floor(seat / 14);
  return {
    q: [(left ? -GATE_X : GATE_X) + ((k % 2) - 0.5) * 0.42 + (rnd(i, 20) - 0.5) * 0.1, GATE_Z + 0.55 + Math.floor(k / 2) * 0.4] as const,
    seat: [((seat % 14) - 6.5) * 0.6 + (row ? 0.3 : 0) + (rnd(i, 21) - 0.5) * 0.14, 1.75 - row * 0.62] as const,
    tall: 0.82 + rnd(i, 22) * 0.34,
    coat: COATS[Math.floor(rnd(i, 23) * COATS.length)],
    hat: COATS[Math.floor(rnd(i, 24) * COATS.length)],
    skin: left ? DARK[k % DARK.length] : LIGHT[k % LIGHT.length],
    wait: k * 0.24 + (left ? 0 : 0.12),
  };
});
const BODY = new THREE.CapsuleGeometry(0.13, 0.28, 4, 12);
const HEAD = new THREE.SphereGeometry(0.115, 16, 12);
const HAT = new THREE.SphereGeometry(0.128, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
const ARM = new THREE.CapsuleGeometry(0.035, 0.2, 3, 8);
const WALK = 2.6;

function Crowd({ go, cheer, still, onIn }: { go: boolean; cheer: React.RefObject<number>; still: boolean; onIn: () => void }) {
  const [body, head, hat, arm] = [useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null)];
  const o = useMemo(() => new THREE.Object3D(), []);
  const hold = useRef(o);
  const run = useRef({ t: 0, told: false });
  useLayoutEffect(() => {
    const c = new THREE.Color();
    PEOPLE.forEach((p, i) => {
      body.current!.setColorAt(i, c.set(p.coat));
      head.current!.setColorAt(i, c.set(p.skin));
      hat.current!.setColorAt(i, c.set(p.hat));
      arm.current!.setColorAt(i * 2, c.set(p.coat));
      arm.current!.setColorAt(i * 2 + 1, c.set(p.coat));
    });
  }, [body, head, hat, arm]);
  useFrame(({ clock }, dt) => {
    const step = Math.min(dt, 0.05);
    const t = still ? 0 : clock.elapsedTime;
    const r = run.current;
    if (go) r.t += still ? 99 : step;
    const loud = Math.min(1, cheer.current);
    const d = hold.current;
    const put = (m: THREE.InstancedMesh, i: number, x: number, y: number, z: number, k: number, lean = 0) => {
      d.position.set(x, y, z);
      d.scale.setScalar(k);
      d.rotation.set(0, 0, lean);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    };
    let last = 1;
    PEOPLE.forEach((p, i) => {
      const k = clamp((r.t - p.wait) / WALK, 0, 1);
      last = Math.min(last, k);
      // Over to the one gate, through it, then off to a seat.
      const gate = [-GATE_X, GATE_Z];
      const [a, b, m] = k < 0.45 ? [p.q, gate, k / 0.45] : [gate, p.seat, (k - 0.45) / 0.55];
      const [x, z] = [lerp(a[0], b[0], m), lerp(a[1], b[1], m)];
      const walking = k > 0 && k < 1;
      const hop = still ? 0 : walking ? Math.abs(Math.sin(t * 9 + i)) * 0.05 : loud * Math.abs(Math.sin(t * 7 + i * 1.7)) * 0.2;
      const s = p.tall;
      put(body.current!, i, x, 0.27 * s + hop, z, s);
      put(head.current!, i, x, 0.66 * s + hop, z, s);
      put(hat.current!, i, x, 0.685 * s + hop, z, i % 3 === 2 ? 0.001 : s);
      const wave = loud * (2.5 + Math.sin(t * 11 + i) * 0.25);
      for (const side of [-1, 1]) {
        const reach = 0.13;
        put(arm.current!, i * 2 + (side + 1) / 2, x + side * (0.155 + Math.sin(wave) * reach) * s, (0.4 - Math.cos(wave) * reach) * s + hop, z, s, side * (wave + 0.12));
      }
    });
    for (const m of [body, head, hat, arm]) m.current!.instanceMatrix.needsUpdate = true;
    if (last >= 1 && !r.told) {
      r.told = true;
      onIn();
    }
  });
  return (
    <>
      {([[body, BODY, HOW_MANY], [head, HEAD, HOW_MANY], [hat, HAT, HOW_MANY], [arm, ARM, HOW_MANY * 2]] as const).map(([ref, g, n], i) => (
        <instancedMesh key={i} ref={ref} args={[g, undefined, n]} frustumCulled={false}>
          <meshStandardMaterial roughness={0.85} />
        </instancedMesh>
      ))}
    </>
  );
}
function Gate({ x }: { x: number }) {
  return (
    <group position={[x, 0, GATE_Z]}>
      {[-0.52, 0.52].map((p) => (
        <mesh key={p} material={mats.post} position={[p, 0.62, 0]}>
          <boxGeometry args={[0.1, 1.24, 0.1]} />
        </mesh>
      ))}
      <mesh material={mats.bar} position={[0, 1.28, 0]}>
        <boxGeometry args={[1.32, 0.2, 0.12]} />
      </mesh>
      {[-0.5, 0, 0.5].map((p, i) => (
        <mesh key={p} position={[p, 1.52, 0]} geometry={CONE} scale={[0.2, 0.3, 0.08]}>
          <meshStandardMaterial color={PAINTS[i]} />
        </mesh>
      ))}
    </group>
  );
}

const TAIL = 120;
/** The ribbon behind the plane, so everybody can see the shape it drew. */
function useRibbon() {
  const made = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(TAIL * 6), 3));
    const at: number[] = [];
    for (let i = 0; i < TAIL - 1; i++) at.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(at);
    return g;
  }, []);
  return [made, useRef(made)] as const;
}

/** Where a finger is, from -1 to 1 each way. */
type Steer = React.RefObject<[number, number] | null>;
function Show({ open, flying, trick, steer, onIn, onTrick, still }: ShowView & { still: boolean; steer: Steer }) {
  const plane = useRef<THREE.Group>(null);
  const second = useRef<THREE.Group>(null);
  const cheer = useRef(0);
  const [shape, ribbon] = useRibbon();
  const tail = useRef<[number, number][]>([]);
  const pop = useRef<Pop>({ key: 0, at: [0, 0, 0], colors: PAINTS, wide: 1 });
  const s = useRef({ plane: { ...newPlane(), x: -0.1, y: 0.42, a: 0.02 }, n: 0, look: 0, up: 0, wait: 0 });
  const tools = useRef({ m: new THREE.Matrix4(), f: new THREE.Vector3(), u: new THREE.Vector3(), r: new THREE.Vector3(), q: new THREE.Quaternion(), p: new THREE.Vector3(), l: new THREE.Vector3() });
  useFrame(({ camera, size }, dt) => {
    const step = Math.min(dt, 0.04);
    const r = s.current;
    const k = tools.current;
    const cam = camera as THREE.PerspectiveCamera;
    cheer.current = Math.max(0, cheer.current - step);
    const g = second.current!;
    g.position.y = damp(g.position.y, open ? 5 : 0, 2.2, step);
    g.visible = g.position.y < 4;

    if (flying) {
      if (trick && trick.n !== r.n) {
        r.n = trick.n;
        r.plane = start(r.plane, trick.id);
        sfx.hop();
      }
      let to = wander(r.plane.x, r.plane.a);
      if (steer.current) {
        // Where the finger's pointing, out where the plane is.
        k.p.set(steer.current[0], steer.current[1], 0.5).unproject(cam).sub(cam.position);
        const far = -cam.position.z / k.p.z;
        to = [clamp(cam.position.x + k.p.x * far, -SKY.w, SKY.w), clamp(cam.position.y + k.p.y * far, SKY.low, SKY.high)];
      }
      const next = flyOn(r.plane, to, still && !r.plane.trick && !steer.current ? 0 : step);
      r.plane = next.plane;
      if (next.done) {
        cheer.current = 2.4;
        sfx.right();
        if (!still) pop.current = { key: pop.current.key + 1, at: [r.plane.x, r.plane.y, 0], colors: PAINTS, wide: 1 };
        onTrick(next.done);
      }
    }
    const p = r.plane;
    const me = plane.current!;
    k.f.set(Math.cos(p.a), Math.sin(p.a), 0);
    k.u.set(-Math.sin(p.a), Math.cos(p.a), 0).applyQuaternion(k.q.setFromAxisAngle(k.f, p.roll));
    k.r.crossVectors(k.f, k.u);
    me.quaternion.setFromRotationMatrix(k.m.makeBasis(k.r, k.u, k.f.clone().negate()));
    me.position.set(p.x, p.y, 0);

    // The ribbon. A point goes in about sixty times a second, however fast the screen is.
    if (flying) {
      r.wait += step;
      if (r.wait >= 1 / 62) {
        r.wait = 0;
        tail.current.push([p.x - Math.cos(p.a) * 0.75, p.y - Math.sin(p.a) * 0.75]);
        if (tail.current.length > TAIL) tail.current.shift();
      }
      const pts = tail.current;
      const spots = ribbon.current.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < TAIL && pts.length; i++) {
        const j = Math.min(i, pts.length - 1);
        const [a, b] = [pts[Math.max(0, j - 1)], pts[Math.min(pts.length - 1, j + 1)]];
        const here = pts[j];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const w = (0.075 * j) / Math.max(1, pts.length - 1);
        const [nx, ny] = [(-(b[1] - a[1]) / len) * w, ((b[0] - a[0]) / len) * w];
        spots.setXYZ(i * 2, here[0] + nx, here[1] + ny, -0.12);
        spots.setXYZ(i * 2 + 1, here[0] - nx, here[1] - ny, -0.12);
      }
      spots.needsUpdate = true;
    }

    // First down by the gates, then back far enough to see the whole sky.
    r.look = damp(r.look, flying ? 1 : 0, still ? 99 : 1.8, step);
    const half = Math.tan((cam.fov * Math.PI) / 360);
    const fit = (wide: number, tall: number) => Math.max(wide / 2 / (half * (size.width / size.height)), tall / 2 / half);
    const [near, far] = [fit(5.6, 3.9) + 3, fit(9.8, 6.3)];
    cam.position.set(0, lerp(3.4, 2.5, r.look), lerp(near, far, r.look));
    k.l.set(0, lerp(0.75, 2.55, r.look), lerp(2, 0, r.look));
    cam.lookAt(k.l);
  });
  return (
    <>
      <hemisphereLight args={["#ffffff", "#7fbe5c", 0.25]} />
      <directionalLight position={[-4, 8, 6]} intensity={0.95} color="#fff1d6" />
      <mesh material={mats.grass} position={[0, 0, -6]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[70, 34]} />
      </mesh>
      <Many spots={HILLS} geometry={BALL} />
      <Many spots={FENCE} geometry={BOX} />
      <Many spots={PUFFS} geometry={BALL} color="#ffffff" />
      <Gate x={-GATE_X} />
      <group ref={second}>
        <Gate x={GATE_X} />
      </group>
      <Crowd go={open} cheer={cheer} still={still} onIn={onIn} />
      <mesh geometry={shape} frustumCulled={false}>
        <meshBasicMaterial color="#ffb92e" side={THREE.DoubleSide} />
      </mesh>
      <group ref={plane}>
        <group scale={0.62}>
          <Biplane still={still} off={!flying} />
        </group>
      </group>
      <Burst pop={pop} many={60} />
    </>
  );
}
const HILLS: Spot[] = Array.from({ length: 11 }, (_, i) => ({ at: [(i - 5) * 5.2, -0.6, -15 - rnd(i, 30) * 4], size: [9, 3 + rnd(i, 31) * 3, 5], color: i % 2 ? "#5fa64f" : "#4f9650" }));
const FENCE: Spot[] = [...Array.from({ length: 34 }, (_, i): Spot => ({ at: [(i - 16.5) * 0.7, 0.3, -2.6], size: [0.09, 0.6, 0.09], color: "#fff1cf" })), { at: [0, 0.42, -2.6], size: [24, 0.09, 0.05], color: "#fff1cf" }, { at: [0, 0.2, -2.6], size: [24, 0.09, 0.05], color: "#fff1cf" }];
const PUFFS: Spot[] = Array.from({ length: 24 }, (_, i) => {
  const c = Math.floor(i / 4);
  const k = i % 4;
  return { at: [(c - 2.5) * 5 + (k - 1.5) * 0.9, 5.2 + rnd(c, 33) * 3.4 + (k % 2) * 0.3, -11 - rnd(c, 34) * 3], size: [1.7 - Math.abs(k - 1.5) * 0.4, 1.15 - Math.abs(k - 1.5) * 0.25, 1] };
});

export type View = ({ kind: "lesson" } & LessonView) | ({ kind: "show" } & ShowView);
export default function BessieStage({ awake, onReady, still, view, steer }: StageProps & { view: View; steer: Steer }) {
  return (
    <ToyCanvas awake={awake} onReady={onReady}>
      {view.kind === "lesson" ? <Lesson {...view} still={still} /> : <Show {...view} steer={steer} still={still} />}
    </ToyCanvas>
  );
}
