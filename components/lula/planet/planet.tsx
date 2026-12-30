"use client";

// The planet itself. Everything growing on it is built into one shape, so a
// slow school computer has only a few things to draw.

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { bucket, BUCKETS, type BucketId, type Points } from "@/lib/lula/buckets";
import { rng } from "@/lib/lula/math";
import { moons, MOST, plants, radius } from "@/lib/lula/planet";

const DRY = new THREE.Color("#8F7A58");
const UP = new THREE.Vector3(0, 1, 0);
export const GLASS = 1.5;

/** Spots spread evenly over a ball. The top fills first, where you can see it. */
const SPOTS = (() => {
  const r = rng(77);
  const n = MOST * BUCKETS.length;
  return Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n;
    const a = i * 2.39996;
    const s = Math.sqrt(1 - y * y);
    return { at: new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s), rank: -y + r() * 0.9, turn: r() * 6.28 };
  }).sort((a, b) => a.rank - b.rank);
})();

type Part = [geo: THREE.BufferGeometry, color: string, x?: number, y?: number, z?: number, tilt?: number];
const ball = (r: number) => new THREE.IcosahedronGeometry(r, 1);
/** One of each thing, standing at 0 and pointing up. The second list glows. */
function grow(kind: BucketId): { solid: Part[]; glow?: Part[] } {
  const color = bucket(kind).color;
  if (kind === "math")
    return { solid: [[new THREE.OctahedronGeometry(0.075).scale(1, 2.1, 1), color, 0, 0.13], [new THREE.OctahedronGeometry(0.05).scale(1, 1.9, 1), "#FFA28C", 0.075, 0.07, 0.02, -0.4], [new THREE.OctahedronGeometry(0.045).scale(1, 1.8, 1), "#E24A2B", -0.06, 0.06, 0.04, 0.45]] };
  if (kind === "words")
    return {
      solid: [
        [new THREE.CylinderGeometry(0.012, 0.016, 0.2, 5), "#2F8F4E", 0, 0.1],
        ...Array.from({ length: 5 }, (_, i): Part => [ball(0.036), color, Math.cos((i * 6.283) / 5) * 0.055, 0.215, Math.sin((i * 6.283) / 5) * 0.055]),
        [ball(0.032), "#FF6B4A", 0, 0.225],
      ],
    };
  if (kind === "science")
    return { solid: [[new THREE.CylinderGeometry(0.02, 0.03, 0.14, 6), "#8A5A3B", 0, 0.07], [new THREE.ConeGeometry(0.11, 0.18, 7), "#12A088", 0, 0.2], [new THREE.ConeGeometry(0.08, 0.15, 7), color, 0, 0.29]] };
  if (kind === "talk")
    return {
      solid: [[new THREE.BoxGeometry(0.13, 0.1, 0.11), "#F3F5FF", 0, 0.05], [new THREE.ConeGeometry(0.115, 0.09, 4).rotateY(Math.PI / 4), color, 0, 0.145]],
      glow: [[new THREE.BoxGeometry(0.035, 0.04, 0.115), "#FFD766", 0.03, 0.055], [new THREE.BoxGeometry(0.035, 0.04, 0.115), "#FFD766", -0.03, 0.055]],
    };
  return { solid: [[ball(0.055), "#FFD3E6", 0, 0.27], [ball(0.042), color, 0.06, 0.262, 0.01], [ball(0.04), "#FFE6F1", -0.058, 0.262, 0.01]] };
}

function paint(geo: THREE.BufferGeometry, color: THREE.Color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute("uv");
  const n = g.attributes.position.count;
  g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [color.r, color.g, color.b][i % 3]), 3));
  // Flat faces, like cut paper.
  g.computeVertexNormals();
  return g;
}

function ground(r: number, dry: number) {
  const g = new THREE.IcosahedronGeometry(1, 4);
  g.deleteAttribute("uv");
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const hills = (q: THREE.Vector3) => Math.sin(q.x * 3.1 + 1) * Math.sin(q.y * 2.7 + 2) + Math.sin(q.z * 3.7 + q.x * 2) * 0.6;
  const color = new Float32Array(p.count * 3);
  const mid = new THREE.Vector3();
  const [grass, moss, pond, sand] = ["#58B96A", "#3E9C5C", "#3FA9D6", "#E8CE93"].map((c, i) => new THREE.Color(c).lerp(i === 2 ? new THREE.Color("#B9A273") : DRY, dry * (i === 2 ? 0.9 : 0.8)));
  for (let f = 0; f < p.count; f += 3) {
    mid.set(0, 0, 0);
    for (let k = 0; k < 3; k++) mid.add(v.fromBufferAttribute(p, f + k));
    const h = hills(mid.divideScalar(3));
    const c = h < -0.85 ? pond : h < -0.7 ? sand : h > 0.45 ? moss : grass;
    for (let k = 0; k < 3; k++) c.toArray(color, (f + k) * 3);
  }
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const h = Math.max(-0.85, hills(v));
    p.setXYZ(i, ...v.multiplyScalar(r * (1 + h * 0.025)).toArray());
  }
  g.setAttribute("color", new THREE.BufferAttribute(color, 3));
  g.computeVertexNormals();
  return g;
}

function build(points: Points, credits: number, health: number) {
  const dry = 1 - health;
  const r = radius(points, credits);
  const solid: THREE.BufferGeometry[] = [ground(r, dry)];
  const glow: THREE.BufferGeometry[] = [];
  const put = (parts: Part[], into: THREE.BufferGeometry[], place: THREE.Matrix4, fade: number) => {
    for (const [geo, color, x = 0, y = 0, z = 0, tilt = 0] of parts) {
      if (tilt) geo.rotateZ(tilt);
      geo.translate(x, y, z);
      into.push(paint(geo, new THREE.Color(color).lerp(DRY, dry * fade)).applyMatrix4(place));
    }
  };
  const stand = (spot: (typeof SPOTS)[number], size: number, droop: number) => {
    const q = new THREE.Quaternion().setFromUnitVectors(UP, spot.at).multiply(new THREE.Quaternion().setFromAxisAngle(UP, spot.turn));
    // Wilting things lean over and sink a little.
    q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), droop * dry));
    return new THREE.Matrix4().compose(spot.at.clone().multiplyScalar(r * 0.985), q, new THREE.Vector3(size, size * (1 - 0.25 * dry), size));
  };
  BUCKETS.forEach((b, s) => {
    const x = plants(points[b.id]);
    for (let k = 0; k < x; k++) {
      const parts = grow(b.id);
      // Turns the order around so every subject gets some of the best spots.
      const spot = SPOTS[k * BUCKETS.length + ((s + k * 2) % BUCKETS.length)];
      const place = stand(spot, 0.45 + 0.75 * Math.min(1, (x - k) / 2), b.id === "math" || b.id === "talk" ? 0.12 : b.id === "mind" ? 0 : 0.95);
      put(parts.solid, solid, place, 0.8);
      if (parts.glow) put(parts.glow, glow, place, 1);
    }
  });
  // Day one: a single sprout to look after.
  if (solid.length === 1)
    put([[new THREE.CylinderGeometry(0.014, 0.02, 0.16, 5), "#2F8F4E", 0, 0.08], [ball(0.05).scale(1.5, 0.5, 0.8), "#7BDB6B", 0.06, 0.17, 0, 0.5], [ball(0.05).scale(1.5, 0.5, 0.8), "#7BDB6B", -0.06, 0.15, 0, -0.5]], solid, stand({ at: new THREE.Vector3(0.1, 0.93, 0.35).normalize(), turn: 0, rank: 0 }, 1.5, 0.9), 0.8);
  const join = (list: THREE.BufferGeometry[]) => {
    const all = list.length ? mergeGeometries(list) : null;
    list.forEach((g) => g.dispose());
    return all;
  };
  return { solid: join(solid)!, glow: join(glow) };
}

export function Planet({ points, credits, health, turn, still }: { points: Points; credits: number; health: number; turn?: React.RefObject<number>; still?: boolean }) {
  const world = useRef<THREE.Group>(null);
  const sky = useRef<THREE.Group>(null);
  const all = useRef<THREE.Group>(null);
  const key = [...BUCKETS.map((b) => points[b.id]), credits, health.toFixed(2)].join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const { solid, glow } = useMemo(() => build(points, credits, health), [key]);
  useEffect(
    () => () => {
      solid.dispose();
      glow?.dispose();
    },
    [solid, glow]
  );
  useFrame(({ clock }) => {
    const t = still ? 0 : clock.elapsedTime;
    // It turns slower when it's wilting.
    world.current!.rotation.y = (turn?.current ?? 0) + t * (0.06 + 0.1 * health);
    sky.current!.rotation.y = t * 0.25;
    all.current!.position.y = Math.sin(t * 0.8) * 0.05;
  });
  return (
    <group ref={all}>
      <group rotation={[0.28, 0, 0.12]}>
        <group ref={world}>
          <mesh geometry={solid}>
            <meshLambertMaterial vertexColors />
          </mesh>
          {glow && (
            <mesh geometry={glow}>
              <meshBasicMaterial vertexColors toneMapped={false} />
            </mesh>
          )}
        </group>
      </group>
      <group ref={sky} rotation={[0.35, 0, 0]}>
        {Array.from({ length: moons(credits) }, (_, i) => (
          <mesh key={i} position={[Math.cos(i * 2.1) * 1.72, 0.25 - i * 0.2, Math.sin(i * 2.1) * 1.72]}>
            <icosahedronGeometry args={[0.13 - i * 0.022, 1]} />
            <meshLambertMaterial color={["#FFF1C9", "#C9D1FF", "#FFD3E6"][i]} flatShading />
          </mesh>
        ))}
      </group>
      {/* The glass, and what keeps it up. */}
      <mesh>
        <sphereGeometry args={[GLASS, 40, 28]} />
        <meshPhongMaterial color="#BFD8FF" transparent opacity={0.13} shininess={120} specular="#FFFFFF" depthWrite={false} />
      </mesh>
      <mesh position={[0, -1.36, 0]}>
        <cylinderGeometry args={[0.66, 0.5, 0.2, 28]} />
        <meshLambertMaterial color="#F3F5FF" />
      </mesh>
      <mesh position={[0, -1.29, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.68, 0.045, 8, 36]} />
        <meshLambertMaterial color="#FFC93C" />
      </mesh>
      <mesh position={[0, -1.5, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.4, 0.34, 24, 1, true]} />
        <meshBasicMaterial color="#5CF2D6" transparent opacity={0.3 + 0.35 * health} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  );
}
