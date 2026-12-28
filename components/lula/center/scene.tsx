"use client";

// The Center in 3D: whichever place you're in, you, and the friends in it with you.

import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Look } from "@/lib/lula/catalog";
import { fly, newFlight } from "@/lib/lula/flight";
import { Bowling, SKY, TABLE, type Input } from "@/lib/lula/midway";
import type { Reward } from "@/lib/lula/rewards";
import type { Friend, Pose } from "@/lib/lula/room";
import type { Show } from "@/lib/lula/shows";
import { CEILING, isTheater, near, PLANS, roof, SEATS, STATIONS, TREES, walk, type Area, type Spot, type TheaterId } from "@/lib/lula/world";
import { Sign } from "@/components/lula/sign";
import { Character } from "./character";
import type { Controls } from "./controls";
import { ArcadeRoom, CAMS, type Live } from "./midway";
import { Plaza } from "./plaza";
import { Auditorium, CabinetRoom, Lobby, MallRoom, MuseumRoom, type CabInfo } from "./rooms";

/** walk: behind you. front, back: a look at yourself, for the mall. */
export type View = "walk" | "front" | "back";
/** Where the finger or mouse is, and which way the keys push, during a game. */
export interface Hand {
  x: number;
  y: number;
  moved: boolean;
  kx: number;
  ky: number;
}
export interface SceneProps {
  area: Area;
  look: Look;
  controls: React.RefObject<Controls>;
  frozen: boolean;
  view: View;
  spots: Spot[];
  friends: Friend[];
  poses: React.RefObject<Map<string, Pose>>;
  lines: Record<string, string>;
  seat: number | null;
  live: Live | null;
  hand: React.RefObject<Hand>;
  near: string | null;
  cabs: CabInfo[];
  rewards: Reward[];
  shows: Record<TheaterId, Show[]>;
  sound: boolean;
  paused: boolean;
  onNear: (s: Spot | null) => void;
  onMove: (p: Pose) => void;
  onLand: () => void;
  onTick: () => void;
}

const turnTo = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;

function FriendBody({ friend, poses, line, pack }: { friend: Friend; poses: React.RefObject<Map<string, Pose>>; line?: string; pack: boolean }) {
  const g = useRef<THREE.Group>(null);
  const label = useRef<THREE.Group>(null);
  const walking = useRef(false);
  const flying = useRef(false);
  const sitting = useRef(false);
  useFrame(({ camera }, dt) => {
    const p = poses.current.get(friend.id);
    const b = g.current!;
    b.visible = !!p;
    if (!p) return;
    walking.current = p.walking;
    flying.current = !!p.fly;
    sitting.current = !!p.sit;
    const k = Math.hypot(p.x - b.position.x, p.z - b.position.z) > 8 ? 1 : Math.min(1, dt * 8);
    b.position.x += (p.x - b.position.x) * k;
    b.position.z += (p.z - b.position.z) * k;
    b.position.y += ((p.y ?? 0) - b.position.y) * k;
    b.rotation.y = turnTo(b.rotation.y, p.r, k);
    label.current!.quaternion.copy(b.quaternion).invert().multiply(camera.quaternion);
  });
  return (
    <group ref={g} visible={false}>
      <Character look={friend.look} walking={walking} flying={flying} sitting={sitting} pack={pack} />
      <group ref={label} position={[0, 2.75, 0]}>
        <Sign text={friend.name} width={2.6} height={0.42} color="#FFFFFF" background="#0A1533" size={0.66} />
        {line && <Sign text={line} width={2.6} height={0.56} background="#FFFFFF" size={0.6} position={[0, 0.6, 0]} />}
      </group>
    </group>
  );
}

/** Turns the finger, the mouse or the arrow keys into what each game reads. */
function Aim({ live, hand, reachRef }: { live: Live; hand: React.RefObject<Hand>; reachRef: React.RefObject<number> }) {
  const { camera } = useThree();
  const v = useMemo(() => ({ ray: new THREE.Raycaster(), at: new THREE.Vector2(), hit: new THREE.Vector3(), flat: new THREE.Plane() }), []);
  useFrame((_, dt) => {
    const [h, i] = [hand.current, live.input.current as Input];
    const lim = (n: number) => Math.max(-1, Math.min(1, n));
    if (i.tap) reachRef.current = 1;
    if (h.kx || h.ky) {
      h.moved = false;
      i.x = lim(i.x + h.kx * dt * 1.7);
      i.y = lim(i.y + h.ky * dt * 1.7);
      return;
    }
    if (!h.moved || live.id === "hoops") return;
    const s = STATIONS[live.id];
    if (live.id === "hockey") v.flat.set(new THREE.Vector3(0, 1, 0), -TABLE.y);
    else if (live.id === "bowling") v.flat.set(new THREE.Vector3(0, 1, 0), 0);
    else v.flat.set(new THREE.Vector3(0, 0, 1), -(s.z + (live.id === "skeet" ? SKY.z : -5.2)));
    v.ray.setFromCamera(v.at.set(h.x, h.y), camera);
    if (!v.ray.ray.intersectPlane(v.flat, v.hit)) return;
    const [x, y, z] = [v.hit.x - s.x, v.hit.y, v.hit.z - s.z];
    if (live.id === "skeet") [i.x, i.y] = [lim(x / SKY.w), lim(((y - SKY.low) / (SKY.high - SKY.low)) * 2 - 1)];
    else if (live.id === "pins") [i.x, i.y] = [lim(x / 1.5), lim((y - 1.75) / 1.1)];
    else if (live.id === "bowling") i.x = lim(x / 0.62);
    else {
      const { half, near: n, far: f, paddle: m } = TABLE;
      const mid = (n + f) / 2;
      [i.x, i.y] = [lim(x / (half - m)), lim(((n - m - z) / (n - mid - m * 2)) * 2 - 1)];
    }
  }, -2);
  return null;
}

/** Which way gets you off the roof you're coming down on: toward the plaza, or away from a tree. */
function off(x: number, z: number): [number, number] {
  const tree = TREES.find(([a, b]) => Math.hypot(x - a, z - b) < 1.4);
  const [dx, dz] = tree ? [x - tree[0], z - tree[1]] : Math.hypot(x, z) < 6 ? [x, z] : Math.abs(x) > Math.abs(z) ? [-x, 0] : [0, -z];
  const l = Math.hypot(dx, dz);
  return l > 0.05 ? [dx / l, dz / l] : [0, 1];
}

function Player(p: SceneProps & { reachRef: React.RefObject<number> }) {
  const { area, controls, view, seat, live, spots, reachRef } = p;
  const g = useRef<THREE.Group>(null);
  const label = useRef<THREE.Group>(null);
  const walking = useRef(false);
  const flying = useRef(false);
  const sitting = useRef(false);
  const st = useRef({ area: null as Area | null, at: null as string | null, flight: newFlight(), look: new THREE.Vector3(0, 1.6, 0), t: 0, x: 999, y: 0, z: 999, mode: -1 });
  const { camera, size } = useThree();
  const v = useMemo(() => ({ want: new THREE.Vector3(), aim: new THREE.Vector3() }), []);
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05);
    const s = st.current;
    const c = controls.current;
    const b = g.current!;
    const moved = s.area !== area;
    s.area = area;
    let snap = moved;
    if (c.jump) {
      b.position.set(c.jump.x, 0, c.jump.z);
      b.rotation.y = c.jump.face;
      // eslint-disable-next-line react-hooks/immutability -- controls are changed in place, many times a second
      c.yaw = c.jump.face;
      c.jump = null;
      s.flight = newFlight();
      snap = true;
    }
    reachRef.current = Math.max(0, reachRef.current - dt * 2.6);
    const outside = area === "plaza";
    const still = p.frozen || seat !== null || !!live;
    const m = still ? 0 : Math.min(1, Math.hypot(c.x, c.y));
    const f = s.flight;
    let inAir = false;
    if (outside) {
      const top = roof(area, b.position.x, b.position.z);
      const air = fly(f, c, f.up >= top ? top : 0, CEILING, dt, p.frozen);
      if (air.landed) p.onLand();
      if (!air.clear) {
        const [ox, oz] = off(b.position.x, b.position.z);
        [b.position.x, b.position.z] = [b.position.x + ox * 7 * dt, b.position.z + oz * 7 * dt];
      }
      inAir = f.up > 0.05;
    } else if (f.up || f.v) s.flight = newFlight();
    flying.current = outside && c.fly && inAir;
    walking.current = m > 0.12;
    if (walking.current) {
      // Steering turns the camera a little, so keys alone can take you anywhere.
      c.yaw -= c.x * dt * 1.1;
      const dir = c.yaw + Math.atan2(-c.x, c.y);
      const speed = m * (inAir ? 13 : outside ? 7.5 : 5.5) * dt;
      const [x, z] = walk(area, b.position.x, b.position.z, Math.sin(dir) * speed, Math.cos(dir) * speed, s.flight.up);
      b.position.x = x;
      b.position.z = z;
      b.rotation.y = turnTo(b.rotation.y, dir, Math.min(1, dt * 12));
    }
    b.position.y = s.flight.up;
    sitting.current = seat !== null;
    if (seat !== null) {
      b.position.set(SEATS[seat].x, SEATS[seat].y, SEATS[seat].z);
      b.rotation.y = Math.PI;
    }
    if (live) {
      const at = STATIONS[live.id];
      const x = live.game instanceof Bowling ? live.game.x - 0.55 : live.id === "hoops" ? -0.05 : live.id === "hockey" ? 0 : -0.25;
      b.position.set(at.x + x, 0, at.z + (live.id === "bowling" ? 0.1 : live.id === "hockey" ? 0.25 : 0.05));
      b.rotation.y = Math.PI;
    }

    /* The camera */
    const { x, y, z } = b.position;
    const wide = size.width / size.height;
    const tall = wide < 1;
    const { want, aim } = v;
    if (live) {
      const at = STATIONS[live.id];
      const cam = CAMS[live.id];
      // On a phone held upright, step back until the whole game fits.
      const back = Math.max(1, ({ hoops: 0.62, pins: 0.8, bowling: 0.5, skeet: 1.45, hockey: 0.72 }[live.id] ?? 1) / wide);
      aim.set(at.x + cam.look[0], cam.look[1], at.z + cam.look[2]);
      want.set(at.x + cam.at[0], cam.at[1], at.z + cam.at[2]).sub(aim).multiplyScalar(back).add(aim);
    } else if (seat !== null) {
      const far = Math.max(SEATS[seat].z + 14, 7 / (0.52 * wide));
      want.set(SEATS[seat].x * (tall ? 0 : 0.35), 4.1 + SEATS[seat].y, -9.3 + far);
      aim.set(0, 3.9, -9.3);
    } else if (view !== "walk") {
      const r = b.rotation.y + (view === "back" ? Math.PI - 0.5 : 0);
      const back = tall ? 6.2 : 3.5;
      want.set(x + Math.sin(r) * back, 1.75, z + Math.cos(r) * back);
      // Leave room for the panel: below on a phone, to the side on a computer.
      if (tall) aim.set(x, 0.1, z);
      else aim.set(x + Math.cos(r) * 1.1, 1.2, z - Math.sin(r) * 1.1);
    } else {
      const d = (tall ? 8.5 : 7) - (outside ? 0 : 1);
      want.set(x - Math.sin(c.yaw) * d, y + 3.9, z - Math.cos(c.yaw) * d);
      aim.set(x + Math.sin(c.yaw) * 2, y + (outside ? 1.7 : 1.9), z + Math.cos(c.yaw) * 2);
    }
    const k = snap ? 1 : Math.min(1, dt * 7);
    camera.position.lerp(want, k);
    s.look.lerp(aim, k);
    camera.lookAt(s.look);
    label.current!.quaternion.copy(b.quaternion).invert().multiply(camera.quaternion);

    const here = still || inAir ? null : near(spots, x, z);
    if (moved || (here?.id ?? null) !== s.at) {
      s.at = here?.id ?? null;
      p.onNear(here);
    }
    const mode = seat !== null ? 3 : flying.current ? 2 : walking.current ? 1 : 0;
    s.t += dt;
    const far = Math.abs(x - s.x) + Math.abs(z - s.z) + Math.abs(y - s.y) > 0.03 || s.mode !== mode;
    if (s.t > 2 || (far && s.t > 0.12)) {
      Object.assign(s, { t: 0, x, y, z, mode });
      p.onMove({ x, z, r: Math.atan2(Math.sin(b.rotation.y), Math.cos(b.rotation.y)), walking: mode === 1, fly: mode === 2, sit: mode === 3, y });
    }
  });
  return (
    <group ref={g} position={[PLANS[area].start.x, 0, PLANS[area].start.z]} rotation={[0, Math.PI, 0]}>
      <Character look={p.look} walking={walking} flying={flying} sitting={sitting} reach={reachRef} pack={area === "plaza" || view === "back"} />
      <group ref={label} position={[0, 3, 0]}>
        {p.lines.me && <Sign text={p.lines.me} width={2.3} height={0.5} background="#FFFFFF" size={0.6} />}
      </group>
    </group>
  );
}

export function CenterScene(p: SceneProps) {
  const { area, live } = p;
  const reachRef = useRef(0);
  return (
    <Canvas flat dpr={[1, 1.75]} frameloop={p.paused ? "never" : "always"} camera={{ fov: 55, near: 0.1, far: 400, position: [0, 4, 16] }} aria-hidden>
      {area === "plaza" && <Plaza />}
      {area === "arcade" && <ArcadeRoom live={live} near={p.near} onTick={p.onTick} />}
      {area === "cabinets" && <CabinetRoom cabs={p.cabs} near={p.near} />}
      {area === "mall" && <MallRoom rewards={p.rewards} />}
      {area === "theater" && <Lobby shows={p.shows} />}
      {area === "museum" && <MuseumRoom />}
      {isTheater(area) && <Auditorium key={area} id={area} list={p.shows[area]} sound={p.sound} />}
      {!live &&
        p.spots
          .filter((s) => !s.quiet && !s.id.startsWith("cab:"))
          .map((s) => (
            <mesh key={s.id} rotation={[-Math.PI / 2, 0, 0]} position={[s.x, 0.03, s.z]}>
              <ringGeometry args={[1.1, 1.3, 40]} />
              <meshBasicMaterial color={p.near === s.id ? "#FFFFFF" : "#FFC93C"} toneMapped={false} />
            </mesh>
          ))}
      {p.friends.map((f) => (
        <FriendBody key={f.id} friend={f} poses={p.poses} line={p.lines[f.id]} pack={area === "plaza"} />
      ))}
      {live && <Aim live={live} hand={p.hand} reachRef={reachRef} />}
      <Player {...p} reachRef={reachRef} />
    </Canvas>
  );
}
