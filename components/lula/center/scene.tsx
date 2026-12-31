"use client";

// The Center in 3D: whichever place you're in, you, and the friends in it with you.

import { useSharp } from "@/components/lula/use-sharp";
import { useMemo, useRef } from "react";
import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Look } from "@/lib/lula/catalog";
import type { DroneLook } from "@/lib/lula/drone";
import { Bowling, SKY, TABLE, type Input } from "@/lib/lula/midway";
import type { Reward } from "@/lib/lula/rewards";
import { nameColor, nameSize, nameWidth, stepAside, type Friend, type Pose } from "@/lib/lula/room";
import { guess } from "@/lib/lula/pace";
import { actOf, move, newMover, SPEED, type Beat } from "@/lib/lula/parkour";
import { sfx } from "@/lib/lula/sound";
import type { Show } from "@/lib/lula/shows";
import { isTheater, near, PLANS, room, SEATS, STATIONS, walk, type Area, type Spot, type TheaterId } from "@/lib/lula/world";
import { Sign } from "@/components/lula/sign";
import { SoloUnit } from "@/components/lula/solo-unit";
import { Arrival, justCame, settled } from "./calls";
import { Character } from "./character";
import { Lively } from "./lively";
import type { Controls } from "./controls";
import { ArcadeRoom, CAMS, type Live } from "./midway";
import { PANEL_SIDE } from "./panel";
import { Plaza } from "./plaza";
import { MallRoom } from "./mall";
import { MuseumRoom } from "./museum";
import { Auditorium, CabinetRoom, Lobby, type CabInfo } from "./rooms";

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
  solo: DroneLook;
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
  /** Handles of the friends who are here. */
  mates: string[];
  onMove: (p: Pose) => void;
  onLand: () => void;
  /** Jumped off something high enough, or toward the river: armor on. */
  onFly: () => void;
  onTick: () => void;
}

const turnTo = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;

/** Floats by your shoulder on the plaza, and comes up front while you pick. Inside, it waits outside. */
function Pal({ look, posing, high = 2.25 }: { look: DroneLook; posing?: boolean; high?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const bob = Math.sin(clock.elapsedTime * 2.4) * 0.08;
    if (posing) g.current!.position.set(0.72, 1.85 + bob, 0.15);
    else g.current!.position.set(0.72, high + bob, -0.15);
  });
  return (
    <group ref={g}>
      <SoloUnit look={look} />
    </group>
  );
}

/** While you're trying things on, whoever stands between you and the camera isn't drawn, so you can see yourself. */
const CLEAR = (width: number) => (width < PANEL_SIDE ? 7.2 : 4.6);
function FriendBody({ friend, poses, mate, line, armor, posing }: { posing: boolean; friend: Friend; poses: React.RefObject<Map<string, Pose>>; line?: string; mate: boolean; armor: boolean }) {
  const g = useRef<THREE.Group>(null);
  const label = useRef<THREE.Group>(null);
  const walking = useRef(false);
  const flying = useRef(false);
  const sitting = useRef(false);
  const spot = useRef({ x: 0, y: 0, z: 0, r: 0 });
  const doing = useRef(0);
  /** They just got here. */
  const lit = useRef(false);
  /** Here, but in the way of the camera. */
  const hid = useRef(false);
  useFrame(({ camera, size }, dt) => {
    const p = poses.current.get(friend.id);
    const b = g.current!;
    const was = b.visible || hid.current;
    b.visible = !!p;
    if (!p) return void (hid.current = false);
    walking.current = p.walking;
    flying.current = !!p.fly;
    sitting.current = !!p.sit;
    doing.current = p.act ?? 0;
    const to = guess(p, (performance.now() - (p.at ?? 0)) / 1000, spot.current);
    const far = Math.hypot(to.x - b.position.x, to.z - b.position.z) > 8;
    if ((!was || far) && settled()) lit.current = true;
    const k = !was || far ? 1 : Math.min(1, dt * 8);
    b.position.x += (to.x - b.position.x) * k;
    b.position.z += (to.z - b.position.z) * k;
    b.position.y += (to.y - b.position.y) * k;
    b.rotation.y = turnTo(b.rotation.y, to.r, k);
    hid.current = false;
    if (posing && Math.hypot(camera.position.x - b.position.x, camera.position.z - b.position.z) < CLEAR(size.width)) [b.visible, hid.current] = [false, true];
    label.current!.scale.setScalar(nameSize(camera.position.distanceTo(b.position)));
    label.current!.quaternion.copy(b.quaternion).invert().multiply(camera.quaternion);
  });
  return (
    <group ref={g} visible={false}>
      <Arrival onRef={lit} />
      {armor ? <Lively doing={doing} look={friend.look} walking={walking} flying={flying} sitting={sitting} armor /> : <Character look={friend.look} walking={walking} flying={flying} sitting={sitting} />}
      {armor && <Pal look={friend.drone} high={2.1} />}
      <group ref={label} position={[0, 2.75, 0]}>
        <Sign text={friend.name} width={nameWidth(friend.name)} height={0.42} color={nameColor(mate)} background="#0A1533" size={0.66} />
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

const SOUND: Partial<Record<Beat, () => void>> = { jump: sfx.off, vault: sfx.snap, slide: sfx.off, wall: sfx.off, kick: sfx.hop, climb: sfx.snap, takeoff: sfx.hop, landed: sfx.snap, roll: sfx.off };
function Player(p: SceneProps & { reachRef: React.RefObject<number> }) {
  const { area, controls, view, seat, live, spots, reachRef } = p;
  const g = useRef<THREE.Group>(null);
  const label = useRef<THREE.Group>(null);
  const walking = useRef(false);
  const flying = useRef(false);
  const sitting = useRef(false);
  const lit = useRef(false);
  const doing = useRef(0);
  const st = useRef({ area: null as Area | null, at: null as string | null, fresh: true, me: newMover(0, 0, Math.PI), fov: 55, look: new THREE.Vector3(0, 1.6, 0) });
  const { camera, size } = useThree();
  const calm = useMemo(() => matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const v = useMemo(() => ({ want: new THREE.Vector3(), aim: new THREE.Vector3() }), []);
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05);
    const s = st.current;
    const c = controls.current;
    const b = g.current!;
    const moved = s.area !== area;
    s.area = area;
    let snap = moved;
    if (moved || c.jump) s.fresh = true;
    if (moved || c.jump) justCame();
    if (c.jump) {
      b.position.set(c.jump.x, 0, c.jump.z);
      b.rotation.y = c.jump.face;
      // eslint-disable-next-line react-hooks/immutability -- controls are changed in place, many times a second
      c.yaw = c.jump.face;
      if (c.jump.glow) lit.current = true;
      s.me = newMover(c.jump.x, c.jump.z, c.jump.face, c.jump.up ?? 0);
      c.jump = null;
      snap = true;
    }
    reachRef.current = Math.max(0, reachRef.current - dt * 2.6);
    const outside = area === "plaza";
    const still = p.frozen || seat !== null || !!live;
    const m = still ? 0 : Math.min(1, Math.hypot(c.x, c.y));
    const q = s.me;
    let inAir = false;
    // Trying on a trail, they float a little so it shows.
    const trying = view === "back";
    walking.current = m > 0.12;
    if (walking.current || c.fly || c.hop || seat !== null || live) s.fresh = false;
    if (s.fresh) {
      const [dx, dz] = stepAside(p.poses.current, b.position.x, b.position.z, b.rotation.y, dt);
      [b.position.x, b.position.z] = walk(area, b.position.x, b.position.z, dx, dz);
      [q.x, q.z] = [b.position.x, b.position.z];
    }
    const speed = Math.hypot(q.vx, q.vz);
    // Steering turns the camera a little, so keys alone can take you anywhere.
    if (walking.current) c.yaw -= c.x * dt * (outside ? 1.1 + Math.min(0.7, speed * 0.03) : 1.1);
    const dir = c.yaw + Math.atan2(-c.x, c.y);
    if (outside) {
      // Choppy computers take small steps, so nobody runs through a wall.
      const n = Math.max(1, Math.ceil(dt / 0.017));
      const wish = { x: Math.sin(dir) * (walking.current ? m : 0), z: Math.cos(dir) * (walking.current ? m : 0), run: c.run, hop: c.hop && !still, fly: c.fly, lift: still ? 0 : c.lift, roll: still ? 0 : c.roll };
      [c.hop, c.roll] = [false, 0];
      for (let i = 0; i < n; i++) {
        for (const e of move(q, wish, dt / n)) {
          SOUND[e]?.();
          if (e === "takeoff") (wish.fly = true, p.onFly());
          if (e === "landed") (wish.fly = false, p.onLand());
        }
        [wish.hop, wish.roll] = [false, 0];
      }
      inAir = q.mode !== "ground";
      b.position.set(q.x, q.y, q.z);
      b.rotation.y = q.r;
      doing.current = actOf(q);
    } else {
      c.hop = false;
      if (walking.current) {
        const go = m * (c.run ? 8 : 5.5) * dt;
        const [x, z] = walk(area, b.position.x, b.position.z, Math.sin(dir) * go, Math.cos(dir) * go);
        b.position.x = x;
        b.position.z = z;
        b.rotation.y = turnTo(b.rotation.y, dir, Math.min(1, dt * 12));
      }
      b.position.y = trying ? THREE.MathUtils.lerp(b.position.y, 0.6, Math.min(1, dt * 5)) : 0;
    }
    flying.current = trying || (outside && q.mode === "fly");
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
      const below = size.width < PANEL_SIDE;
      const back = below ? 6.2 : tall ? 5.4 : 3.5;
      want.set(x + Math.sin(r) * back, 1.75, z + Math.cos(r) * back);
      // Leave room for the panel: below on a phone, to the side on a computer.
      const over = tall ? 1.25 : 1.1;
      if (below) aim.set(x, 0.1, z);
      else aim.set(x + Math.cos(r) * over, trying ? 1.6 : 1.2, z - Math.sin(r) * over);
    } else {
      // Faster is a little farther back.
      const full = (tall ? 8.5 : 7) - (outside ? 0 : 1) + (outside ? Math.min(1.6, speed * 0.05) : 0);
      const big = !isTheater(area);
      const d = big ? room(area, x, z, y + (outside ? 3.4 : 2.7), -Math.sin(c.yaw), -Math.cos(c.yaw), full) : full;
      want.set(x - Math.sin(c.yaw) * d, y + (outside ? 3.4 : big ? 2.7 : 3.9), z - Math.cos(c.yaw) * d);
      // Stay inside the big halls: their walls are solid from the back.
      if (big && !outside) want.set(THREE.MathUtils.clamp(want.x, -PLANS[area].w - 0.4, PLANS[area].w + 0.4), want.y, THREE.MathUtils.clamp(want.z, -PLANS[area].d - 0.4, PLANS[area].d + 0.4));
      aim.set(x + Math.sin(c.yaw) * 2, y + (outside ? 1.7 : big ? 2.3 : 1.9), z + Math.cos(c.yaw) * 2);
    }
    const k = snap ? 1 : 1 - Math.exp(-dt * (outside && view === "walk" ? 11 : 7));
    camera.position.lerp(want, k);
    s.look.lerp(aim, k);
    camera.lookAt(s.look);
    s.fov = THREE.MathUtils.damp(s.fov, 55 + (outside && view === "walk" && !calm ? Math.max(0, Math.min(15, (speed - SPEED.jog) * 0.85)) : 0), 4, dt);
    const cam = camera as THREE.PerspectiveCamera;
    // eslint-disable-next-line react-hooks/immutability -- the camera isn't React's
    if (Math.abs(cam.fov - s.fov) > 0.05) (Object.assign(cam, { fov: s.fov }), cam.updateProjectionMatrix());
    label.current!.quaternion.copy(b.quaternion).invert().multiply(camera.quaternion);

    const here = still || inAir ? null : near(spots, x, z);
    if (moved || (here?.id ?? null) !== s.at) {
      s.at = here?.id ?? null;
      p.onNear(here);
    }
    const mode = seat !== null ? 3 : flying.current ? 2 : walking.current ? 1 : 0;
    p.onMove({ x, z, r: Math.atan2(Math.sin(b.rotation.y), Math.cos(b.rotation.y)), walking: mode === 1, fly: mode === 2, sit: mode === 3, y, act: outside ? doing.current : 0 });
  });
  return (
    <group ref={g} position={[PLANS[area].start.x, 0, PLANS[area].start.z]} rotation={[0, Math.PI, 0]}>
      <Arrival onRef={lit} />
      {area === "plaza" ? <Lively doing={doing} look={p.look} walking={walking} flying={flying} sitting={sitting} reach={reachRef} armor /> : <Character look={p.look} walking={walking} flying={flying} sitting={sitting} reach={reachRef} armor={view === "back" && "show"} />}
      {(area === "plaza" || view === "front") && !live && <Pal look={p.solo} posing={view === "front"} />}
      <group ref={label} position={[0, 3, 0]}>
        {p.lines.me && <Sign text={p.lines.me} width={2.3} height={0.5} background="#FFFFFF" size={0.6} />}
      </group>
    </group>
  );
}

export function CenterScene(p: SceneProps) {
  const { area, live } = p;
  const reachRef = useRef(0);
  const { sharp, soften, sharpen } = useSharp(1.75);
  return (
    <Canvas flat shadows dpr={sharp} frameloop={p.paused ? "never" : "always"} camera={{ fov: 55, near: 0.1, far: 900, position: [0, 4, 16] }} aria-hidden>
      <PerformanceMonitor bounds={() => [32, 52]} flipflops={3} onDecline={soften} onFallback={soften} onIncline={sharpen} />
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
        <FriendBody key={f.id} friend={f} mate={p.mates.includes(f.handle)} poses={p.poses} line={p.lines[f.id]} posing={p.view !== "walk"} armor={area === "plaza"} />
      ))}
      {live && <Aim live={live} hand={p.hand} reachRef={reachRef} />}
      <Player {...p} reachRef={reachRef} />
    </Canvas>
  );
}
