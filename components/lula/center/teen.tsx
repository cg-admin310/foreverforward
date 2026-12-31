"use client";

// One of the twelve teens, walking around in 3D. The models are light copies of
// Design/Teen_Master_01, made by its scripts/avatar/avatar.py. Each file holds
// five loops: idle, walk, run, fly and sit. Feet are timed to the ground they
// cover, so nobody skates. They walk in their clothes and fly in their armor.

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { Look } from "@/lib/lula/catalog";
import { PLAYERS } from "@/lib/lula/players";
import { StandIn } from "./stand-in";
import { inkPaint, teenPaint, type Line } from "./teen-paint";
import { Flame } from "./flames";
import { KID, useDeck } from "./side";

/** Goes up when the models change, so nobody keeps an old copy. */
const MADE = 3;
const read = (l: THREE.Loader) => void (l as GLTFLoader).setMeshoptDecoder(MeshoptDecoder);
const file = (id: string, kind: "glb" | "webp") => `/models/teens/${id}.${kind}?v=${MADE}`;

/** World units a second each loop was made for. Must match avatar.py. */
const PACE = { walk: 1.6, run: 6.5 };
const LOOPS = ["idle", "walk", "run", "fly", "sit"] as const;
type Loop = (typeof LOOPS)[number];
const ease = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);

export interface Moves {
  walking: React.RefObject<boolean>;
  flying?: React.RefObject<boolean>;
  sitting?: React.RefObject<boolean>;
  /** A throw or a swing: 0 is at rest, 1 is arm up and out. */
  reach?: React.RefObject<number>;
  /** Racing moves, on top of the loops. */
  act?: React.RefObject<Act>;
}
/** How much of each racing move shows, 0 to 1. */
export interface Act {
  jump: number;
  vault: number;
  slide: number;
  /** Flying flat out, one arm ahead. */
  dive: number;
}
export const noAct = (): Act => ({ jump: 0, vault: 0, slide: 0, dive: 0 });
/** Each move: which bones turn around the player's left-to-right line, and how far. Minus is forward and up. */
const POSES: Record<keyof Act, [bone: string, turn: number][]> = {
  jump: [["thigh_l", -1.15], ["calf_l", 1.35], ["thigh_r", 0.35], ["calf_r", 0.7], ["upperarm_r", -0.9], ["upperarm_l", 0.5], ["spine_02", 0.12]],
  vault: [["thigh_l", -1.45], ["calf_l", 1.5], ["thigh_r", -1.05], ["calf_r", 1.35], ["upperarm_l", -0.35], ["upperarm_r", 0.8], ["spine_02", 0.4], ["head", -0.35]],
  slide: [["thigh_l", -0.7], ["calf_l", 0.1], ["thigh_r", -1.45], ["calf_r", 1.8], ["upperarm_l", 0.75], ["upperarm_r", -2], ["spine_02", 0.35], ["head", 0.35]],
  dive: [["upperarm_l", -2.75], ["upperarm_r", 0.3], ["neck_01", -0.45], ["head", -0.55], ["thigh_l", 0.1], ["calf_r", 0.22]],
};
const MOVED = [...new Set(Object.values(POSES).flatMap((l) => l.map(([b]) => b)))];

/** Sets how much of each loop shows, and where in it we are. */
function mix(loops: Record<Loop, THREE.AnimationAction>, now: Record<Loop, [weight: number, time: number]>) {
  for (const n of LOOPS) {
    loops[n].setEffectiveWeight(now[n][0]);
    loops[n].time = now[n][1];
  }
}

/** Below everybody's shoes, and above everybody's hair. */
const [LOW, HIGH] = [-0.25, 2.75];
/** Seconds to change. */
const CHANGE = 0.55;
/** How far into the armor they are, from 0 to 1. The armor says when it has loaded. */
interface Suit {
  on: number;
  ready: boolean;
}
const change = (s: Suit, up: boolean, dt: number) => void (s.on = THREE.MathUtils.clamp(s.on + (up && s.ready ? dt : -dt) / CHANGE, 0, 1));
const setReady = (s: React.RefObject<Suit>, ready: boolean) => void (s.current.ready = ready);
const setLine = (line: Line, on: number) => void (line.at.value = LOW + (HIGH - LOW) * on);

const showAll = (list: THREE.Object3D[], on: boolean) => list.forEach((o) => void (o.visible = on));

/** Suspends while the clothes load. The armor comes after, and only where they can fly. If it can't load, they fly in their clothes. */
export function Teen({ look, armor, ...moves }: Moves & { look: Look; armor?: boolean | "show" }) {
  const id = PLAYERS[look.teen - 1].model;
  const suit = useRef<Suit>({ on: 0, ready: false });
  // Everybody breathes at their own time.
  const [start] = useState(() => Math.random() * 9);
  const { flying } = moves;
  useFrame((_, dt) => change(suit.current, armor === "show" || (!!armor && !!flying?.current), Math.min(dt, 0.1)));
  return (
    <>
      <Outfit id={id} suit={suit} start={start} {...moves} />
      {armor && (
        <StandIn instead={null}>
          <Suspense fallback={null}>
            <Outfit id={`${id}-armor`} armored trail={look.jet} suit={suit} start={start} {...moves} />
          </Suspense>
        </StandIn>
      )}
    </>
  );
}

function Outfit({ id, armored, trail = 0, suit, start, walking, flying, sitting, reach, act }: Moves & { id: string; armored?: boolean; trail?: number; suit: React.RefObject<Suit>; start: number }) {
  const small = useDeck();
  const size = small ? KID.size : 1;
  const gltf = useLoader(GLTFLoader, file(id, "glb"), read);
  const picture = useLoader(THREE.TextureLoader, file(id, "webp"));
  const root = useRef<THREE.Group>(null);
  const lean = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const boots = useRef<(THREE.Group | null)[]>([]);

  const kid = useMemo(() => {
    const scene = clone(gltf.scene) as THREE.Group;
    const line: Line = { at: { value: LOW }, keep: { value: armored ? 1 : -1 } };
    const paint = teenPaint(picture, line);
    const skins: THREE.SkinnedMesh[] = [];
    scene.traverse((o) => void ((o as THREE.SkinnedMesh).isSkinnedMesh && skins.push(o as THREE.SkinnedMesh)));
    const lines: THREE.SkinnedMesh[] = [];
    for (const s of skins) {
      s.material = paint;
      // The bones move the points, so the box around the resting pose can't be trusted.
      s.frustumCulled = false;
      const ink = new THREE.SkinnedMesh(s.geometry, inkPaint(line));
      ink.bind(s.skeleton, s.bindMatrix);
      ink.frustumCulled = false;
      ink.position.copy(s.position);
      ink.quaternion.copy(s.quaternion);
      ink.scale.copy(s.scale);
      s.parent!.add(ink);
      lines.push(ink);
    }
    scene.updateMatrixWorld(true);
    const bone = (n: string) => scene.getObjectByName(n)!;
    const feet = ["foot_l", "foot_r"].map((n) => {
      const b = bone(n);
      const at = scene.matrixWorld.clone().invert().multiply(b.matrixWorld);
      return { bone: b, at: new THREE.Vector3().setFromMatrixPosition(at), toRoot: at.invert() };
    });
    const mixer = new THREE.AnimationMixer(scene);
    const loops = Object.fromEntries(
      LOOPS.map((n) => {
        const a = mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations, n)!);
        // The clock below moves them, not the mixer.
        a.timeScale = 0;
        a.setEffectiveWeight(n === "idle" ? 1 : 0);
        return [n, a];
      })
    ) as Record<Loop, THREE.AnimationAction>;
    return { scene, self: [scene], paint, lines, line, mixer, loops, feet, arm: bone("upperarm_r"), bones: Object.fromEntries(MOVED.map((n) => [n, bone(n)])) };
  }, [gltf, picture, armored]);
  useEffect(() => {
    for (const n of LOOPS) kid.loops[n].play();
    return () => {
      kid.mixer.stopAllAction();
      kid.paint.dispose();
      for (const l of kid.lines) (l.material as THREE.Material).dispose();
    };
  }, [kid]);

  useEffect(() => {
    if (!armored) return;
    setReady(suit, true);
    return () => setReady(suit, false);
  }, [armored, suit]);

  const now = useRef({ x: NaN, z: NaN, speed: 0, step: 0, t: start, air: 0, sit: 0, tip: 0 });
  const tmp = useMemo(() => ({ v: new THREE.Vector3(), m: new THREE.Matrix4(), a: new THREE.Quaternion(), b: new THREE.Quaternion(), turn: new THREE.Quaternion(), side: new THREE.Vector3(1, 0, 0) }), []);
  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.1);
    const s = now.current;
    const g = root.current!;
    g.getWorldPosition(tmp.v);
    const moved = Number.isNaN(s.x) || delta <= 0 ? 0 : Math.hypot(tmp.v.x - s.x, tmp.v.z - s.z) / delta;
    [s.x, s.z] = [tmp.v.x, tmp.v.z];
    const far = camera.position.distanceToSquared(tmp.v);
    const up = !!flying?.current;
    // A jump across the map isn't a run.
    const speed = walking.current && !up && moved < (act ? 40 : 20) ? moved : 0;
    s.speed += (speed - s.speed) * Math.min(1, dt * 12);
    const k = Math.min(1, dt * 9);
    s.air += ((up ? 1 : 0) - s.air) * k;
    s.sit += ((sitting?.current ? 1 : 0) - s.sit) * k;
    s.tip += ((up && walking.current ? 0.4 : 0) - s.tip) * k;
    const a = act?.current;
    const busy = a ? Math.min(1, a.jump + a.vault + a.slide) : 0;
    const go = ease(0.15, 1.1, s.speed) * (1 - busy);
    const run = ease(2.4, 4.4, s.speed);
    const { loops } = kid;
    const [walkFor, runFor] = [loops.walk.getClip().duration, loops.run.getClip().duration];
    // One stride covers this much ground, so the feet keep up with whatever the speed is.
    // Racing speed takes longer strides, not a blur of feet.
    const stride = THREE.MathUtils.lerp(PACE.walk * walkFor, PACE.run * runFor, run) * Math.max(1, s.speed / 9) * size;
    s.step = (s.step + (s.speed * dt) / stride) % 1;
    s.t += dt;
    // Only what shows gets moved. Both show for the half second it takes to change.
    const { on } = suit.current;
    const seen = armored ? on > 0 : on < 1;
    showAll(kid.self, seen);
    shadow.current!.visible = seen && !act && s.air < 0.5 && (!armored || on === 1);
    setLine(kid.line, on);
    boots.current.forEach((b) => b && (b.visible = on > 0.35));
    if (!seen) return;
    const ground = (1 - s.air) * (1 - s.sit);
    mix(loops, {
      idle: [ground * (1 - go) + s.air * (a?.dive ?? 0), s.t % loops.idle.getClip().duration],
      walk: [ground * go * (1 - run), s.step * walkFor],
      run: [ground * go * run, s.step * runFor],
      fly: [s.air * (1 - s.sit) * (1 - (a?.dive ?? 0)), s.t % loops.fly.getClip().duration],
      sit: [s.sit, s.t % loops.sit.getClip().duration],
    });
    kid.mixer.update(0);
    if (small) kid.bones.head.scale.setScalar(KID.head);
    /** Turns a bone around the player's own left-to-right line. */
    const swing = (bone: THREE.Object3D, by: number) => {
      bone.parent!.getWorldQuaternion(tmp.a);
      g.getWorldQuaternion(tmp.b);
      tmp.a.premultiply(tmp.b.invert());
      tmp.turn.setFromAxisAngle(tmp.side, by);
      bone.quaternion.premultiply(tmp.turn.premultiply(tmp.b.copy(tmp.a).invert()).multiply(tmp.a));
    };
    const r = reach?.current ?? 0;
    if (r > 0.001) swing(kid.arm, -r * 2.4);
    if (a) for (const [name, list] of Object.entries(POSES)) if (a[name as keyof Act] > 0.01) for (const [b, by] of list) swing(kid.bones[b], by * a[name as keyof Act]);
    lean.current!.rotation.x = s.tip;
    // Shorter legs, same seat.
    lean.current!.position.y = s.sit * (1 - size) * 0.55;
    // Far away the ink line is about as thin as a dot, so skip drawing it.
    showAll(kid.lines, far < 18 * 18);
    if (!armored) return;
    kid.scene.updateMatrixWorld(true);
    kid.feet.forEach((f, i) => {
      const b = boots.current[i];
      if (!b) return;
      tmp.m.copy(kid.scene.matrixWorld).invert().multiply(f.bone.matrixWorld).multiply(f.toRoot);
      tmp.m.decompose(b.position, b.quaternion, b.scale);
    });
  });
  return (
    <group ref={root} scale={size}>
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <circleGeometry args={[0.42, 20]} />
        <meshBasicMaterial color="#050B1E" transparent opacity={0.35} depthWrite={false} />
      </mesh>
      <group ref={lean}>
        <primitive object={kid.scene} />
        {armored &&
          kid.feet.map((f, i) => (
            <group key={i} ref={(g) => void (boots.current[i] = g)} visible={false}>
              <group position={[f.at.x, 0.03, f.at.z]}>
                <Flame trail={trail} />
              </group>
            </group>
          ))}
      </group>
    </group>
  );
}
