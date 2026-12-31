"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Look } from "@/lib/lula/catalog";
import { DRONE_GLOWS, type DroneLook } from "@/lib/lula/drone";
import { fly, newFlight } from "@/lib/lula/flight";
import { nameColor, nameSize, nameWidth, stepAside, type Friend, type Pose } from "@/lib/lula/room";
import { guess } from "@/lib/lula/pace";
import { botAt, DOWN_SECS, FIGHT_R, REACH, SHIELD, type Bot } from "@/lib/lula/outpost/bots";
import { FIND_R, FINDS } from "@/lib/lula/outpost/finds";
import type { JobId } from "@/lib/lula/outpost/jobs";
import { BOARD, CEILING, CENTER_DOOR, floorAt, jobSpot, move, roofAt, SOLIDS, START, WATER, WORK_R } from "@/lib/lula/outpost/world";
import { sfx } from "@/lib/lula/sound";
import { Arrival, justCame, settled } from "@/components/lula/center/calls";
import { Character } from "@/components/lula/center/character";
import type { Controls } from "@/components/lula/center/controls";
import { PANEL_SIDE } from "@/components/lula/center/panel";
import { Sign } from "@/components/lula/sign";
import { SoloUnit } from "@/components/lula/solo-unit";
import { Buildings, FindLights, KayaSky, Land, Plants } from "./land";
import { RogueBody } from "./rogue";

export type Near = "board" | "center" | "job" | `find:${string}` | null;
export interface Ride extends Controls {
  zap: boolean;
}
/** The fight, kept outside React: it changes many times a second. */
export interface Fight {
  id: JobId;
  /** When the job began, by the clock. */
  at: number;
  bots: Bot[];
  left: number[];
  shield: number;
  downTill: number;
}
export interface Target {
  x: number;
  z: number;
}

const floor = (x: number, z: number) => Math.max(WATER - 0.35, floorAt(x, z));
const turnTo = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;

/** Which way is off the roof you're over. */
function off(x: number, z: number): [number, number] {
  const s = SOLIDS.find(([sx, sz, r]) => Math.hypot(x - sx, z - sz) < r + 0.6);
  if (!s) return [0, 0];
  const l = Math.hypot(x - s[0], z - s[1]);
  return l > 0.1 ? [(x - s[0]) / l, (z - s[1]) / l] : [0, 1];
}

function FriendBody({ friend, poses, mate, line }: { friend: Friend; poses: React.RefObject<Map<string, Pose>>; line?: string; mate: boolean }) {
  const g = useRef<THREE.Group>(null);
  const label = useRef<THREE.Group>(null);
  const pal = useRef<THREE.Group>(null);
  const walking = useRef(false);
  const flying = useRef(false);
  const up = useRef(0);
  const spot = useRef({ x: 0, y: 0, z: 0, r: 0 });
  /** They just got here. */
  const lit = useRef(false);
  useFrame(({ camera, clock }, dt) => {
    const p = poses.current.get(friend.id);
    const b = g.current!;
    const was = b.visible;
    b.visible = !!p;
    if (!p) return;
    walking.current = p.walking;
    flying.current = !!p.fly;
    const to = guess(p, (performance.now() - (p.at ?? 0)) / 1000, spot.current);
    const far = Math.hypot(to.x - b.position.x, to.z - b.position.z) > 25;
    if ((!was || far) && settled()) lit.current = true;
    const k = !was || far ? 1 : Math.min(1, dt * 8);
    b.position.x += (to.x - b.position.x) * k;
    b.position.z += (to.z - b.position.z) * k;
    up.current += (to.y - up.current) * k;
    b.position.y = floor(b.position.x, b.position.z) + up.current;
    b.rotation.y = turnTo(b.rotation.y, to.r, k);
    label.current!.scale.setScalar(nameSize(camera.position.distanceTo(b.position)));
    label.current!.quaternion.copy(b.quaternion).invert().multiply(camera.quaternion);
    pal.current!.position.y = 2.2 + Math.sin(clock.elapsedTime * 2.4) * 0.12;
  });
  return (
    <group ref={g} visible={false}>
      <Arrival onRef={lit} />
      <Character look={friend.look} walking={walking} armor flying={flying} />
      <group ref={pal} position={[0.75, 2.2, -0.15]}>
        <SoloUnit look={friend.drone} />
      </group>
      <group ref={label} position={[0, 2.9, 0]}>
        <Sign text={friend.name} width={nameWidth(friend.name)} height={0.42} color={nameColor(mate)} background="#0A1533" size={0.66} />
        {line && <Sign text={line} width={2.6} height={0.56} background="#FFFFFF" size={0.6} position={[0, 0.6, 0]} />}
      </group>
    </group>
  );
}

const SHOTS = 10;
interface Props {
  look: Look;
  drone: DroneLook;
  controls: React.RefObject<Ride>;
  frozen: boolean;
  mirror: boolean;
  friends: Friend[];
  poses: React.RefObject<Map<string, Pose>>;
  lines: Record<string, string>;
  target: Target | null;
  jobId: JobId | null;
  fightRef: React.RefObject<Fight | null>;
  /** The robots on this job, and a key that's new for each run of it. */
  bots: Bot[];
  run: number;
  /** Which robots are reset, so the bodies redraw. */
  calm: boolean[];
  seen: string[];
  compass: React.RefObject<HTMLDivElement | null>;
  onNear: (n: Near) => void;
  /** Handles of the friends who are here. */
  mates: string[];
  onMove: (p: Pose) => void;
  onHit: (bot: number, left: number) => void;
  onShield: (n: number) => void;
  onFight: (on: boolean) => void;
  /** They touched down. */
  onLand: () => void;
  paused: boolean;
}

function World(p: Props) {
  const { controls } = p;
  useEffect(justCame, []);
  const { camera, size } = useThree();
  const me = useRef<THREE.Group>(null);
  const pal = useRef<THREE.Group>(null);
  const label = useRef<THREE.Group>(null);
  const bots = useRef<(THREE.Group | null)[]>([]);
  const beam = useRef<THREE.Mesh>(null);
  const bolt = useRef<THREE.Mesh>(null);
  const shots = useRef<(THREE.Mesh | null)[]>([]);
  const bubble = useRef<THREE.Mesh>(null);
  const walking = useRef(false);
  const flying = useRef(false);
  const lit = useRef(false);
  const st = useRef({
    flight: newFlight(),
    fresh: true,
    near: null as Near,
    fighting: false,
    cool: 0,
    boltTill: 0,
    look: new THREE.Vector3(0, 1.6, 0),
    shots: Array.from({ length: SHOTS }, () => ({ live: false, x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0, age: 0 })),
    beats: [] as number[],
    hurt: 0,
  });
  const v = useMemo(() => ({ want: new THREE.Vector3(), aim: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3() }), []);
  const glow = DRONE_GLOWS[p.drone.glow].color;

  useFrame(({ clock }, raw) => {
    const dt = Math.min(raw, 0.05);
    const s = st.current;
    const c = controls.current;
    const b = me.current!;
    const now = clock.elapsedTime;
    let snap = false;
    if (c.jump) {
      justCame();
      b.position.set(c.jump.x, 0, c.jump.z);
      b.rotation.y = c.jump.face;
      // eslint-disable-next-line react-hooks/immutability -- controls are changed in place, many times a second
      c.yaw = c.jump.face;
      if (c.jump.glow) lit.current = true;
      const up = c.jump.up ?? 0;
      c.jump = null;
      snap = true;
      s.fresh = true;
      s.flight = { ...newFlight(), up };
    }
    /* Moving. Steering turns the camera a little, so keys alone can take you anywhere. */
    const m = p.frozen ? 0 : Math.min(1, Math.hypot(c.x, c.y));
    const go = m > 0.12;
    const f0 = s.flight;
    const roof = roofAt(b.position.x, b.position.z);
    const air = fly(f0, c, f0.up >= roof ? roof : 0, CEILING, dt, p.frozen);
    if (air.landed) p.onLand();
    const inAir = f0.up > 0.05;
    flying.current = c.fly && inAir;
    // In the air this only leans you forward.
    walking.current = go;
    if (!air.clear) {
      const [ox, oz] = off(b.position.x, b.position.z);
      [b.position.x, b.position.z] = [b.position.x + ox * 7 * dt, b.position.z + oz * 7 * dt];
    }
    if (go || c.fly) s.fresh = false;
    if (s.fresh) {
      const [dx, dz] = stepAside(p.poses.current, b.position.x, b.position.z, b.rotation.y, dt);
      [b.position.x, b.position.z] = move(b.position.x, b.position.z, dx, dz);
    }
    if (go) {
      c.yaw -= c.x * dt * (inAir ? 1.4 : 1.1);
      const dir = c.yaw + Math.atan2(-c.x, c.y);
      const v0 = m * (inAir ? 19 : 7.5) * dt;
      [b.position.x, b.position.z] = move(b.position.x, b.position.z, Math.sin(dir) * v0, Math.cos(dir) * v0, f0.up);
      b.rotation.y = turnTo(b.rotation.y, dir, Math.min(1, dt * 10));
    }
    const { x, z } = b.position;
    const y = floor(x, z) + f0.up + (inAir ? Math.sin(now * 3) * 0.05 : 0);
    b.position.y = snap ? y : b.position.y + (y - b.position.y) * Math.min(1, dt * 16);
    b.rotation.z = inAir ? b.rotation.z + (-(p.frozen ? 0 : c.x) * 0.22 - b.rotation.z) * Math.min(1, dt * 6) : 0;

    /* Camera. */
    const tall = size.height > size.width;
    if (p.mirror) {
      const r = b.rotation.y;
      const below = size.width < PANEL_SIDE;
      const back = below ? 6.4 : tall ? 5.6 : 3.8;
      v.want.set(x + Math.sin(r) * back, y + 1.8, z + Math.cos(r) * back);
      if (below) v.aim.set(x, y + 0.2, z);
      else v.aim.set(x + Math.cos(r) * 1.3, y + 1.3, z - Math.sin(r) * 1.3);
    } else {
      const d = (tall ? 9 : 7.2) + (inAir ? 2.6 : 0);
      const [cx, cz] = [x - Math.sin(c.yaw) * d, z - Math.cos(c.yaw) * d];
      v.want.set(cx, Math.max(y + (inAir ? 4 : 3.6), floor(cx, cz) + 1.4), cz);
      v.aim.set(x + Math.sin(c.yaw) * 4, y + 1.9, z + Math.cos(c.yaw) * 4);
    }
    const k = snap ? 1 : Math.min(1, dt * 7);
    camera.position.lerp(v.want, k);
    s.look.lerp(v.aim, k);
    camera.lookAt(s.look);
    label.current!.quaternion.copy(b.quaternion).invert().multiply(camera.quaternion);

    /* The SOLO keeps to your shoulder. */
    const d = pal.current!;
    const r = b.rotation.y;
    // While you pick, it comes up front on the panel's side, so it stays in view.
    const [side, ahead, high] = p.mirror ? [0.72, 0.15, 1.85] : [-0.75, -0.15, 2.25];
    v.a.set(x + Math.cos(r) * side + Math.sin(r) * ahead, y + high + Math.sin(now * 2.4) * 0.12, z - Math.sin(r) * side + Math.cos(r) * ahead);
    d.position.lerp(v.a, snap ? 1 : Math.min(1, dt * 5));
    d.rotation.y = turnTo(d.rotation.y, r + Math.sin(now * 0.7) * 0.3, Math.min(1, dt * 5));

    /* Rogue robots. */
    const f = p.fightRef.current;
    let close = -1;
    let best = REACH;
    if (f) {
      const t = (Date.now() - f.at) / 1000;
      const spot = jobSpot(f.id);
      const inIt = !p.frozen && f.left.some((h) => h > 0) && Math.hypot(x - spot.x, z - spot.z) < FIGHT_R;
      if (inIt !== s.fighting) {
        s.fighting = inIt;
        p.onFight(inIt);
      }
      const down = Date.now() < f.downTill;
      f.bots.forEach((bot, i) => {
        const g = bots.current[i];
        if (!g) return;
        const at = botAt(bot, i, f.id, t);
        const gy = floor(at.x, at.z);
        if (f.left[i] > 0) {
          g.position.set(at.x, gy + at.lift, at.z);
          g.rotation.y = turnTo(g.rotation.y, Math.atan2(x - at.x, z - at.z), Math.min(1, dt * 4));
          g.scale.setScalar(1);
          const far = Math.hypot(x - at.x, z - at.z);
          if (far < best) {
            best = far;
            close = i;
          }
          s.beats[i] = (s.beats[i] ?? bot.beat) - (inIt && !down ? dt : 0);
          // It swells before it fires. That's your cue to move.
          if (s.beats[i] < 0.5) g.scale.setScalar(1 + (0.5 - s.beats[i]) * 0.35);
          if (s.beats[i] <= 0) {
            s.beats[i] = bot.beat;
            const q = s.shots.find((o) => !o.live);
            if (q) {
              const [ox, oy, oz] = [at.x, gy + at.lift + 1.1, at.z];
              const l = Math.hypot(x - ox, y + 1 - oy, z - oz) || 1;
              Object.assign(q, { live: true, x: ox, y: oy, z: oz, dx: ((x - ox) / l) * 12, dy: ((y + 1 - oy) / l) * 12, dz: ((z - oz) / l) * 12, age: 0 });
            }
          }
        } else {
          // Reset: it waves, then heads home.
          g.position.y += dt * (g.position.y < gy + 14 ? 1.6 : 0);
          g.rotation.y += dt * 2;
          g.scale.multiplyScalar(1 - dt * 0.35);
        }
      });
      s.shots.forEach((q, i) => {
        const mesh = shots.current[i]!;
        mesh.visible = q.live;
        if (!q.live) return;
        q.x += q.dx * dt;
        q.y += q.dy * dt;
        q.z += q.dz * dt;
        q.age += dt;
        mesh.position.set(q.x, q.y, q.z);
        if (q.age > 3.5 || !inIt) q.live = false;
        else if (!down && Math.hypot(q.x - x, q.y - y - 1, q.z - z) < 0.85) {
          q.live = false;
          f.shield -= 1;
          s.hurt = 0.35;
          sfx.wrong();
          if (f.shield <= 0) {
            f.downTill = Date.now() + DOWN_SECS * 1000;
            f.shield = SHIELD;
            p.onShield(0);
            setTimeout(() => p.onShield(SHIELD), DOWN_SECS * 1000);
          } else p.onShield(f.shield);
        }
      });
      /* Your pulse finds the closest robot, so aiming never gets in the way. */
      s.cool -= dt;
      if (c.zap && inIt && !down && s.cool <= 0 && close >= 0) {
        s.cool = 0.38;
        s.boltTill = now + 0.12;
        const hp = Math.max(0, f.left[close] - 1);
        // The fight is a ref, shared with the room.
        // eslint-disable-next-line react-hooks/immutability
        f.left[close] = hp;
        p.onHit(close, hp);
        (hp === 0 ? sfx.right : sfx.tick)();
        const g = bots.current[close]!;
        v.b.copy(g.position).setY(g.position.y + 1.1);
        v.a.copy(d.position);
        const line = bolt.current!;
        line.position.copy(v.a).add(v.b).multiplyScalar(0.5);
        line.scale.set(1, 1, v.a.distanceTo(v.b));
        line.lookAt(v.b);
      }
    } else {
      if (s.fighting) {
        s.fighting = false;
        p.onFight(false);
      }
      s.shots.forEach((q, i) => ((q.live = false), (shots.current[i]!.visible = false)));
    }
    bolt.current!.visible = now < s.boltTill;
    s.hurt -= dt;
    const isDown = !!f && Date.now() < f.downTill;
    bubble.current!.visible = s.hurt > 0 || isDown;
    (bubble.current!.material as THREE.MeshBasicMaterial).opacity = isDown ? 0.35 + Math.sin(now * 10) * 0.12 : 0.4;

    /* Which way to go. Written straight to the page so it doesn't re-render. */
    if (beam.current) beam.current.rotation.y += dt * 0.4;
    const el = p.compass.current;
    if (el && p.target) {
      const far = Math.hypot(p.target.x - x, p.target.z - z);
      const a = Math.atan2(p.target.x - x, p.target.z - z) - c.yaw;
      (el.children[0] as HTMLElement).style.transform = `rotate(${-a}rad)`;
      el.children[1].textContent = `${Math.round(far)} m`;
    }

    /* What you're standing next to. */
    let here: Near = null;
    if (f0.up > 1.6) here = null;
    else if (Math.hypot(x - BOARD.x, z - BOARD.z) < 5) here = "board";
    else if (Math.hypot(x - CENTER_DOOR.x, z - CENTER_DOOR.z) < 3) here = "center";
    else if (p.jobId) {
      const spot = jobSpot(p.jobId);
      if (Math.hypot(x - spot.x, z - spot.z) < WORK_R) here = "job";
    }
    if (!here && f0.up < 2.5) {
      const find = FINDS.find((q) => Math.hypot(x - q.x, z - q.z) < FIND_R && !p.seen.includes(`f:${q.id}`));
      if (find) here = `find:${find.id}`;
    }
    if (here !== s.near) {
      s.near = here;
      p.onNear(here);
    }
    const mode = inAir ? 2 : go ? 1 : 0;
    p.onMove({ x, z, r: Math.atan2(Math.sin(b.rotation.y), Math.cos(b.rotation.y)), walking: mode === 1, fly: inAir, y: f0.up });
  });

  const spot = p.jobId ? jobSpot(p.jobId) : null;
  return (
    <>
      <group ref={me} position={[START.x, 0, START.z]} rotation={[0, START.face, 0]}>
        <Arrival onRef={lit} />
        <Character look={p.look} walking={walking} armor flying={flying} />
        <mesh ref={bubble} position={[0, 1.1, 0]} visible={false}>
          <sphereGeometry args={[1.35, 20, 14]} />
          <meshBasicMaterial color="#8FF5E2" transparent opacity={0.4} depthWrite={false} toneMapped={false} />
        </mesh>
        <group ref={label} position={[0, 3.1, 0]}>
          {p.lines.me && <Sign text={p.lines.me} width={2.3} height={0.5} background="#FFFFFF" size={0.6} />}
        </group>
      </group>
      <group ref={pal} position={[START.x, 3, START.z]}>
        <SoloUnit look={p.drone} />
      </group>
      <mesh ref={bolt} visible={false}>
        <boxGeometry args={[0.13, 0.13, 1]} />
        <meshBasicMaterial color={glow} toneMapped={false} />
      </mesh>
      {Array.from({ length: SHOTS }, (_, i) => (
        <mesh key={i} ref={(q) => void (shots.current[i] = q)} visible={false}>
          <sphereGeometry args={[0.28, 12, 10]} />
          <meshBasicMaterial color="#FF5A3C" toneMapped={false} />
        </mesh>
      ))}
      {p.bots.map((bot, i) => (
        <group key={`${p.run}:${i}`} ref={(g) => void (bots.current[i] = g)} position={[0, -50, 0]}>
          <RogueBody kind={bot.kind} calm={!!p.calm[i]} />
        </group>
      ))}
      {spot && (
        <group position={[spot.x, floorAt(spot.x, spot.z), spot.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
            <ringGeometry args={[2.2, 2.6, 6]} />
            <meshBasicMaterial color="#FFC93C" toneMapped={false} />
          </mesh>
          <mesh ref={beam} position={[0, 45, 0]}>
            <cylinderGeometry args={[1.3, 2.2, 90, 6, 1, true]} />
            <meshBasicMaterial color="#FFE08A" transparent opacity={0.34} side={THREE.DoubleSide} depthWrite={false} fog={false} toneMapped={false} />
          </mesh>
        </group>
      )}
    </>
  );
}

export function OutpostScene(p: Props) {
  return (
    <Canvas dpr={[1, 1.5]} frameloop={p.paused ? "never" : "always"} camera={{ fov: 60, near: 0.2, far: 1400, position: [0, 6, 26] }} aria-hidden>
      <fog attach="fog" args={["#EFD9BE", 130, 560]} />
      <KayaSky />
      <hemisphereLight args={["#E4F6FF", "#B98A6A", 2]} />
      <directionalLight position={[120, 160, 60]} intensity={2} color="#FFE7C2" />
      <Land />
      <Plants />
      <Buildings />
      <FindLights seen={p.seen} />
      {p.friends.map((f) => (
        <FriendBody key={f.id} friend={f} mate={p.mates.includes(f.handle)} poses={p.poses} line={p.lines[f.id]} />
      ))}
      <World {...p} />
    </Canvas>
  );
}
