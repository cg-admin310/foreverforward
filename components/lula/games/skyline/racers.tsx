"use client";

// Everybody on the course: you, your friends, the runaway, and what there is to grab.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Character } from "@/components/lula/center/character";
import { noAct } from "@/components/lula/center/teen";
import { Sign } from "@/components/lula/sign";
import { SoloUnit } from "@/components/lula/solo-unit";
import type { Look } from "@/lib/lula/catalog";
import type { DroneLook } from "@/lib/lula/drone";
import { chase, newChased, type Chased } from "@/lib/lula/pace";
import { nameSize } from "@/lib/lula/room";
import { FALL_FOR, floorAt, place, ROLL_FOR, SLIDE_FOR, type Course, type Runner } from "@/lib/lula/skyline";
import type { Race, RacePose } from "../types";
import { TEAL } from "@/components/lula/city-kit";

/** Where a body is and what it's doing, however we found out. */
export interface Motion {
  s: number;
  u: number;
  h: number;
  /** Sideways and up, in meters a second. */
  vu: number;
  vh: number;
  mode: Mode;
}
/** Sent to friends by number, so only add to the end. */
const MODES = ["run", "fly", "slide", "vault", "air", "done", "fall", "wallLeft", "wallRight", "rollLeft", "rollRight"] as const;
export type Mode = (typeof MODES)[number];
export const modeAt = (n: number): Mode => MODES[n] ?? "run";
export const modeOf = (p: Runner): Mode => (p.fall < FALL_FOR ? "fall" : p.part === "fly" ? (p.roll < ROLL_FOR ? (p.rollTo > 0 ? "rollRight" : "rollLeft") : "fly") : p.wall ? (p.wall.u > 0 ? "wallRight" : "wallLeft") : p.vault < 0.62 && p.air ? "vault" : p.air ? "air" : p.slide < SLIDE_FOR ? "slide" : p.done && p.speed < 1 ? "done" : "run");
export const poseOf = (p: Runner, wait = 0): RacePose => ({ u: p.u, h: p.h, m: MODES.indexOf(modeOf(p)), t: p.done ? p.t : -Math.max(0, wait) });

const near = THREE.MathUtils.damp;
const set = <T extends object>(o: T, v: Partial<T>) => void Object.assign(o, v);

/** A player on the course. `read` says where they are this frame. */
export function Body({ course, look, solo, name, read, paused }: { course: Course; look: Look; solo: DroneLook; name?: string; read: (dt: number) => Motion | null; paused?: boolean }) {
  const root = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const pal = useRef<THREE.Group>(null);
  const label = useRef<THREE.Group>(null);
  const shade = useRef<THREE.Mesh>(null);
  const walking = useRef(false);
  const flying = useRef(false);
  const act = useRef(noAct());
  const lag = useRef({ x: 0, y: 0, spin: 0, wall: 0, roll: 9, to: 1 });
  const at = useMemo(() => ({ x: 0, z: 0, yaw: 0 }), []);
  const gaps = useMemo(() => course.things.filter((t) => t.kind === "gap"), [course]);
  useFrame(({ camera, clock }, raw) => {
    const dt = Math.min(raw, 0.05);
    const m = read(dt);
    const g = root.current!;
    g.visible = !!m;
    if (!m) return;
    const { mode } = m;
    place(course, m.s, m.u, at);
    g.position.set(at.x, m.h + floorAt(course, m.s), at.z);
    const rolling = mode === "rollLeft" || mode === "rollRight";
    const fly = mode === "fly" || rolling;
    walking.current = !paused && !fly && mode !== "done";
    flying.current = fly;
    const a = act.current;
    set(a, {
      jump: near(a.jump, mode === "air" || mode === "fall" ? 1 : 0, 13, dt),
      vault: near(a.vault, mode === "vault" ? 1 : 0, 15, dt),
      slide: near(a.slide, mode === "slide" ? 1 : 0, 15, dt),
      dive: near(a.dive, fly && !paused ? 1 : 0, 5, dt),
    });
    const turn = fly ? 0.012 : 0.034;
    g.rotation.y = at.yaw - m.vu * turn;
    const t = tilt.current!;
    // A tuck and a spin on the way back up.
    const l = lag.current;
    if (rolling && l.roll > ROLL_FOR) set(l, { roll: 0, to: mode === "rollRight" ? 1 : -1 });
    set(l, { spin: mode === "fall" ? l.spin + dt * 6.6 : 0, roll: l.roll + dt, wall: near(l.wall, mode === "wallLeft" ? 1 : mode === "wallRight" ? -1 : 0, 13, dt) });
    const spin = l.roll < ROLL_FOR ? l.to * Math.PI * 2 * (l.roll / ROLL_FOR) : 0;
    t.rotation.set(a.dive * (1.28 - m.vh * 0.03) - a.slide * 0.98 + a.vault * 0.42 + l.spin, spin - a.slide * 0.75, (spin ? 0 : m.vu * (fly ? 0.042 : 0.014)) - a.vault * 0.55 + l.wall * 0.5);
    t.position.y = 1.05 - a.slide * 0.62 + a.vault * 0.25;
    const now = clock.elapsedTime;
    set(l, { x: near(l.x, -m.vu * 0.05, 5, dt), y: near(l.y, -m.vh * 0.05, 5, dt) });
    pal.current!.position.set(-1.25 - l.x, 2.15 + l.y + Math.sin(now * 2.6) * 0.1, fly ? 0.9 : 0.35);
    shade.current!.visible = !fly && mode !== "fall" && !gaps.some((t) => m.s > t.s && m.s < t.s + t.len);
    shade.current!.position.y = 0.05 - m.h;
    if (label.current) {
      label.current.quaternion.copy(g.quaternion).invert().multiply(camera.quaternion);
      label.current.scale.setScalar(nameSize(camera.position.distanceTo(g.position)) * 1.2);
    }
  });
  return (
    <group ref={root}>
      <group ref={tilt} position={[0, 1.05, 0]}>
        <group position={[0, -1.05, 0]}>
          <Character look={look} walking={walking} flying={flying} act={act} armor />
        </group>
      </group>
      <mesh ref={shade} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.45, 20]} />
        <meshBasicMaterial color="#1B1233" transparent opacity={0.38} depthWrite={false} />
      </mesh>
      <group ref={pal}>
        <SoloUnit look={solo} />
      </group>
      {name && (
        <group ref={label} position={[0, 2.9, 0]}>
          <Sign text={name} width={2.6} height={0.42} color="#FFFFFF" background="#0A1533" size={0.72} />
        </group>
      )}
    </group>
  );
}

/** A friend. Their spot comes a few times a second, and this fills in between: see pace.ts. */
export function Rival({ course, race, id, name, look, solo }: { course: Course; race: Race; id: string; name: string; look: Look; solo: DroneLook }) {
  const now = useRef<(Chased & { mode: Mode }) | null>(null);
  const read = (dt: number): Motion | null => {
    const f = race.rivals().find((r) => r.id === id);
    if (!f?.pose) return null;
    const mode = modeAt(f.pose.m);
    const n = (now.current ??= { ...newChased(f.dist, f.pose.u, f.pose.h), mode });
    chase(n, f.dist, f.pose, dt);
    n.mode = mode;
    return n;
  };
  return <Body course={course} look={look} solo={solo} name={name} read={read} />;
}

/** A delivery drone that lost its route and took somebody's box with it. */
export function Runaway({ course, me }: { course: Course; me: React.RefObject<Runner> }) {
  const root = useRef<THREE.Group>(null);
  const props = useRef<THREE.Group>(null);
  const light = useRef<THREE.MeshBasicMaterial>(null);
  const now = useRef({ u: 0, h: 4 });
  const at = useMemo(() => ({ x: 0, z: 0, yaw: 0 }), []);
  useFrame(({ clock }, raw) => {
    const dt = Math.min(raw, 0.05);
    const p = me.current;
    if (p.prey === null) return;
    const t = clock.elapsedTime;
    const n = now.current;
    // Caught, it flies along behind your shoulder.
    const s = p.caught ? p.s + 1.5 : p.prey;
    const ring = p.caught ? undefined : course.things.find((o) => o.kind === "ring" && o.s > s - 2 && o.s < s + 45);
    const [u, h] = p.caught ? [p.u + 1.6, p.h + 2.6] : ring ? [ring.u, ring.h] : [Math.sin(t * 1.3) * 3, 3.6 + Math.sin(t * 2.1) * 0.5];
    set(n, { u: near(n.u, u, p.caught ? 7 : 2.2, dt), h: near(n.h, h, p.caught ? 7 : 2.2, dt) });
    place(course, s, n.u, at);
    root.current!.position.set(at.x, n.h, at.z);
    root.current!.rotation.set(0.22, at.yaw, Math.sin(t * 2.4) * 0.16);
    root.current!.scale.setScalar(p.caught ? 0.6 : 1.25);
    props.current!.children.forEach((c) => void (c.rotation.y = t * 26));
    light.current!.color.set(p.caught ? TEAL : "#FF7A2E");
  });
  return (
    <group ref={root}>
      <mesh>
        <boxGeometry args={[0.9, 0.32, 1.1]} />
        <meshLambertMaterial color="#F3F5FA" />
      </mesh>
      <mesh position={[0, 0.02, -0.57]}>
        <boxGeometry args={[0.6, 0.12, 0.06]} />
        <meshBasicMaterial ref={light} color="#FF7A2E" toneMapped={false} />
      </mesh>
      <mesh position={[0, -0.48, 0]}>
        <boxGeometry args={[0.72, 0.6, 0.72]} />
        <meshLambertMaterial color="#D59A5B" />
      </mesh>
      <mesh position={[0, -0.48, 0]}>
        <boxGeometry args={[0.16, 0.62, 0.74]} />
        <meshLambertMaterial color="#FFC93C" />
      </mesh>
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x * 0.5, 0.1, z * 0.5]} rotation={[0, x === z ? -Math.PI / 4 : Math.PI / 4, 0]}>
          <boxGeometry args={[0.09, 0.08, 1]} />
          <meshLambertMaterial color="#24365C" />
        </mesh>
      ))}
      <group ref={props}>
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => (
          <mesh key={`${x}${z}`} position={[x * 0.8, 0.24, z * 0.8]}>
            <boxGeometry args={[1, 0.03, 0.1]} />
            <meshLambertMaterial color="#C4CEE8" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Gold chips and teal rings. They're gone once you've had them. */
export function Goods({ course, me }: { course: Course; me: React.RefObject<Runner> }) {
  const chips = useMemo(() => course.things.filter((t) => t.kind === "chip"), [course]);
  const rings = useMemo(() => course.things.filter((t) => t.kind === "ring"), [course]);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const hoops = useRef<(THREE.Group | null)[]>([]);
  const tmp = useMemo(() => ({ o: new THREE.Object3D(), at: { x: 0, z: 0, yaw: 0 } }), []);
  const spots = useMemo(() => rings.map((t) => place(course, t.s, t.u, { x: 0, z: 0, yaw: 0 })), [course, rings]);
  useFrame(({ clock }, dt) => {
    const p = me.current;
    const { o, at } = tmp;
    chips.forEach((t, i) => {
      const seen = !p.used.has(t) && t.s > p.s - 0.6 && t.s < p.s + 200;
      o.scale.setScalar(seen ? 1 : 0);
      if (seen) {
        place(course, t.s, t.u, at);
        o.position.set(at.x, t.h + floorAt(course, t.s), at.z);
        o.rotation.set(0, clock.elapsedTime * 2.6 + t.s, 0);
      }
      o.updateMatrix();
      mesh.current!.setMatrixAt(i, o.matrix);
    });
    mesh.current!.instanceMatrix.needsUpdate = true;
    rings.forEach((t, i) => {
      const g = hoops.current[i];
      if (!g) return;
      const got = p.used.has(t);
      if (got) g.scale.setScalar(g.scale.x + dt * 5);
      g.visible = t.s > p.s - 4 && t.s < p.s + 260 && g.scale.x < 2.2;
    });
  });
  return (
    <>
      <instancedMesh ref={mesh} args={[undefined, undefined, chips.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.36, 0.36, 0.12, 6]} onUpdate={(g) => void (g.userData.up ??= g.rotateX(Math.PI / 2))} />
        <meshBasicMaterial color="#FFC93C" toneMapped={false} />
      </instancedMesh>
      {rings.map((t, i) => (
        <group key={t.s} ref={(g) => void (hoops.current[i] = g)} position={[spots[i].x, t.h + 0.9 + floorAt(course, t.s), spots[i].z]} rotation={[0, spots[i].yaw, 0]}>
          <mesh>
            <torusGeometry args={[t.w, 0.15, 10, 48]} />
            <meshBasicMaterial color={TEAL} toneMapped={false} />
          </mesh>
          <mesh>
            <torusGeometry args={[t.w, 0.42, 8, 48]} />
            <meshBasicMaterial color={TEAL} transparent opacity={0.22} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </>
  );
}
