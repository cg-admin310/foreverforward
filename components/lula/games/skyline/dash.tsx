"use client";

// Races around Eastbank: the same streets and sky you walk and fly through at the
// Center. The tracks are in lib/lula/district.ts and never change, so you can learn them.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Town } from "@/components/lula/center/plaza";
import { AMBER, GOLD, Stamps, TEAL, usePieces, type Bag, type Piece } from "@/components/lula/city-kit";
import { Sign } from "@/components/lula/sign";
import { placed, TRACKS, type TrackId } from "@/lib/lula/district";
import { game } from "@/lib/lula/catalog";
import { useLula } from "@/lib/lula/progress";
import { floorAt, place, roadAt, sideOf, type Course, type Runner } from "@/lib/lula/skyline";
import type { GameProps } from "../types";
import { Track } from "./track";

const NAVY = "#24365C";
type V3 = [number, number, number];

/** What's only out during a race: boost pads, beams, masts, the drones, and both lines. */
function Things({ course, me }: { course: Course; me: React.RefObject<Runner> }) {
  const kit = usePieces();
  const bags = useMemo(() => {
    const out = new Map<Piece, Bag>();
    const o = new THREE.Object3D();
    const put = (at: { x: number; y: number; z: number; yaw: number }, piece: Piece, [x, y, z]: V3, size: V3, color: string, [rx, ry, rz]: V3 = [0, 0, 0]) => {
      const [sin, cos] = [Math.sin(at.yaw), Math.cos(at.yaw)];
      o.position.set(at.x + x * cos + z * sin, at.y + y, at.z - x * sin + z * cos);
      o.rotation.set(rx, at.yaw + ry, rz, "YXZ");
      o.scale.set(...size);
      o.updateMatrix();
      if (!out.has(piece)) out.set(piece, { m: [], c: [] });
      out.get(piece)!.m.push(o.matrix.clone());
      out.get(piece)!.c.push(new THREE.Color(color));
    };
    for (const t of placed(course)) {
      if (t.kind === "pad") for (let k = 0; k < 3; k++) for (const d of [-1, 1]) put(t, "glow", [d * 0.5, 0.06, -1.1 + k * 1.05], [1.25, 0.05, 0.3], TEAL, [0, d * 0.62, 0]);
      if (t.kind === "beam") {
        // Held up by four quiet little engines.
        put(t, "slab", [0, t.h, 0], [19, 0.9, 1.7], "#FBF3E8");
        for (const s of [-1, 1]) (put(t, "glow", [0, t.h + s * 0.26, -0.87], [17, 0.12, 0.06], AMBER), put(t, "saucer", [s * 9.6, t.h + 0.5, 0], [1.2, 0.8, 1.2], "#FBF3E8"), put(t, "glow", [s * 9.6, t.h + 0.05, 0], [0.5, 0.2, 0.5], TEAL));
      }
      if (t.kind === "mast") {
        put(t, "trunk", [0, 5.5, 0], [t.w, 15, t.w], NAVY);
        for (let y = -0.5; y < 13; y += 2.6) put(t, "lip", [0, y, 0], [t.w + 0.08, 0.3, t.w + 0.08], AMBER);
      }
    }
    for (const [s, color] of [[2, TEAL], [course.end, GOLD]] as const) {
      const run = course.first === "run";
      const at = { ...place(course, s, 0, { x: 0, z: 0, yaw: 0 }), y: floorAt(course, s) };
      const [wide, low, tall] = run ? [roadAt(course, s) + 0.7, 0, 6.2] : [10, -1, 14];
      for (const d of [-1, 1]) (put(at, "slab", [d * wide, low + tall / 2, 0], [0.9, tall, 0.9], NAVY), put(at, "glow", [d * wide, low + tall / 2, -0.47], [0.24, tall - 0.8, 0.06], color));
      put(at, "slab", [0, low + tall, 0], [wide * 2 + 1, 1.8, 0.9], NAVY);
      put(at, "glow", [0, low + tall - 0.8, -0.47], [wide * 2 - 0.6, 0.1, 0.06], color);
    }
    return [...out];
  }, [course]);
  const pods = useMemo(() => course.things.filter((t) => t.kind === "pod"), [course]);
  const shells = useRef<THREE.InstancedMesh>(null);
  const crates = useRef<THREE.InstancedMesh>(null);
  const lights = useRef<THREE.InstancedMesh>(null);
  const tmp = useMemo(() => ({ o: new THREE.Object3D(), at: { x: 0, z: 0, yaw: 0 } }), []);
  useFrame(() => {
    const { o, at } = tmp;
    pods.forEach((t, i) => {
      const u = sideOf(t, me.current.t);
      place(course, t.s, u, at);
      const y = floorAt(course, t.s) + t.h + 0.9;
      o.rotation.set(0, at.yaw, t.sway ? Math.cos(me.current.t * t.sway[1] + t.sway[2]) * -0.28 : 0);
      const put = (m: THREE.InstancedMesh, h: number, a: number, b: number, c: number) => {
        o.position.set(at.x, y + h, at.z);
        o.scale.set(a, b, c);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      };
      put(shells.current!, 0.35, t.w * 1.15, 1, t.w * 1.15);
      put(crates.current!, -0.65, t.w, 1.1, t.w);
      put(lights.current!, 0.32, t.w * 1.2, t.w * 1.2, 1);
    });
    for (const m of [shells, crates, lights]) m.current!.instanceMatrix.needsUpdate = true;
  });
  const [first, last] = [2, course.end].map((s) => ({ ...place(course, s - 0.5, 0, { x: 0, z: 0, yaw: 0 }), y: floorAt(course, s) + (course.first === "run" ? 6.2 : 13) }));
  return (
    <>
      {bags.map(([piece, bag]) => (
        <Stamps key={piece} bag={bag} shape={kit.pieces[piece][0]} paint={kit.pieces[piece][1]} />
      ))}
      <instancedMesh ref={shells} args={[kit.pieces.saucer[0], kit.pieces.saucer[1], Math.max(1, pods.length)]} frustumCulled={false} />
      <instancedMesh ref={crates} args={[kit.pieces.slab[0], undefined, Math.max(1, pods.length)]} frustumCulled={false}>
        <meshLambertMaterial color="#FF8A5C" />
      </instancedMesh>
      <instancedMesh ref={lights} args={[undefined, undefined, Math.max(1, pods.length)]} frustumCulled={false}>
        <torusGeometry args={[1, 0.06, 6, 30]} onUpdate={(g) => void (g.userData.flat ??= g.rotateX(Math.PI / 2))} />
        <meshBasicMaterial color={AMBER} toneMapped={false} />
      </instancedMesh>
      <Sign text="START" width={5} height={1.3} color="#5CF2E0" size={0.86} position={[first.x, first.y, first.z]} rotation={[0, first.yaw + Math.PI, 0]} />
      <Sign text="FINISH" width={6} height={1.3} color="#FFC93C" size={0.86} position={[last.x, last.y, last.z]} rotation={[0, last.yaw + Math.PI, 0]} />
    </>
  );
}

export function Dash({ id, onDone, race }: GameProps & { id: TrackId }) {
  const save = useLula();
  const course = TRACKS[id];
  return (
    <div className="relative h-full min-h-[24rem] touch-none select-none overflow-hidden bg-[#8C7FB6]">
      <Track course={course} race={race} go save={save} onDone={onDone} keep={`${id}-2`} label={game(id)!.name} shadows>
        {(me) => (
          <>
            <Town />
            <Things course={course} me={me} />
          </>
        )}
      </Track>
    </div>
  );
}
