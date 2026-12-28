"use client";

// Drone, rover and wind turbine. The first ones, rebuilt.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { droneFacts, LOADS, turbineFacts } from "@/lib/lula/machines";
import { Ball, Box, CORNERS, ease, Part, Pipe, Ring, Rod, round, Slab, Spin, useShop, Wing, type V } from "./parts";

const SHELL = "#F4F6FB";
const STEEL = "#B9C3DA";
const DARK = "#1C2847";
const COPPER = "#E08A4B";

export function Drone() {
  const shop = useShop();
  const { dials, calm } = shop;
  const fly = useRef<THREE.Group>(null);
  useFrame((state) => {
    const g = fly.current!;
    const t = shop.clock();
    if (t === null) {
      g.position.lerp(new THREE.Vector3(0, 1.4 + (calm || shop.apart > 0.05 ? 0 : Math.sin(state.clock.elapsedTime * 1.6) * 0.04), 0), 0.1);
      g.rotation.x *= 0.9;
      return;
    }
    const { up, weight } = droneFacts(dials);
    const off = up / weight - 1;
    const k = ease(t / 1.2);
    // Too weak sags to the ground, too strong keeps climbing, right holds level.
    const drift = Math.abs(off) <= 0.04 ? 0 : Math.max(-0.42, Math.min(0.5, off * 1.6)) * Math.max(0, t - 0.8);
    const lift = 0.45 * k + drift;
    g.position.y = Math.max(1.06 - (LOADS[dials.load] ? 0 : 0.02), Math.min(3.4, 1.4 + lift));
    const go = dials.way && g.position.y > 1.3 ? ease((t - 1) / 1) : 0;
    g.rotation.x = 0.3 * go * (1 - ease((t - 4.2) / 0.8));
    g.position.z = Math.sin(Math.max(0, t - 1) * 0.8) * 0.5 * go;
  });
  const turn = (x: number, z: number) => () => {
    const way = x * z > 0 ? 1 : -1;
    if (shop.clock() !== null) return way * (8 + dials.power * 0.34) * (dials.way && z < 0 ? 1.35 : 1);
    return calm ? 0 : way * 5;
  };
  return (
    <group ref={fly} position={[0, 1.4, 0]}>
      <Part id="brain" out={[0, 1.15, 0]}>
        <Box p={[0, 0.04, 0]} s={[1.02, 0.26, 1.42]} c={SHELL} round={0.12} r={0.35} />
        <Box p={[0, 0.2, -0.04]} s={[0.74, 0.12, 1.02]} c="#19C3A6" round={0.05} r={0.3} />
        {/* The board under a clear lid. */}
        <Box p={[0, 0.265, 0.12]} s={[0.46, 0.03, 0.46]} c="#0E5B3F" round={0.01} />
        <Box p={[0, 0.3, 0.12]} s={[0.17, 0.045, 0.17]} c={DARK} round={0.01} m={0.5} />
        {[[-0.15, 0.25], [0.15, 0.26], [-0.16, -0.02], [0.14, -0.03]].map(([x, z]) => (
          <Box key={`${x}${z}`} p={[x, 0.29, z]} s={[0.08, 0.03, 0.05]} c="#E4C15A" round={0.005} m={0.7} />
        ))}
        <Box p={[0, 0.3, 0.12]} s={[0.56, 0.12, 0.56]} c="#BFEFFF" round={0.04} see={0.25} r={0.1} />
        <Rod p={[0, 0.3, -0.36]} rad={0.15} h={0.1} c={SHELL} />
        <Ball p={[0, 0.35, -0.36]} rad={0.13} squash={[1, 0.5, 1]} c={SHELL} />
        {[-0.3, 0.3].map((x) => (
          <Ball key={x} p={[x, 0.06, 0.7]} rad={0.05} c="#9FFFE9" glow={1.4} />
        ))}
        {CORNERS.map(([x, z]) => (
          <group key={`${x}${z}`} rotation={[0, Math.atan2(x, z), 0]}>
            <Rod p={[0, 0.06, 1.24]} rot={[Math.PI / 2, 0, 0]} rad={0.115} top={0.085} h={1.3} c={DARK} m={0.35} r={0.35} />
            <Ring p={[0, 0.06, 0.72]} rad={0.115} tube={0.03} c="#19C3A6" />
            <Box p={[0, -0.03, 1.68]} s={[0.1, 0.04, 0.24]} c={z > 0 ? "#5CF2D6" : "#FF5A4A"} glow={1.6} round={0.015} />
          </group>
        ))}
      </Part>
      {CORNERS.map(([x, z]) => (
        <group key={`${x}${z}`} position={[x * 1.36, 0.06, z * 1.36]}>
          <Part id="motors" out={[x * 0.55, 0, z * 0.55]}>
            <Rod p={[0, 0.04, 0]} rad={0.21} top={0.19} h={0.14} c={DARK} />
            {round(9).map((a) => (
              <Box key={a} p={[Math.cos(a) * 0.125, 0.17, Math.sin(a) * 0.125]} rot={[0, -a, 0]} s={[0.075, 0.12, 0.05]} c={COPPER} m={0.75} r={0.3} round={0.015} />
            ))}
            <Rod p={[0, 0.27, 0]} rad={0.2} top={0.16} h={0.09} c="#FF6B4A" m={0.5} r={0.25} />
            {round(6).map((a) => (
              <Rod key={a} p={[Math.cos(a) * 0.1, 0.318, Math.sin(a) * 0.1]} rad={0.022} h={0.01} c={DARK} />
            ))}
            <Rod p={[0, 0.36, 0]} rad={0.028} h={0.14} c={STEEL} m={0.9} r={0.2} />
          </Part>
          <Part id="props" out={[x * 0.55, 0.85, z * 0.55]}>
            <Spin speed={turn(x, z)} position={[0, 0.39, 0]}>
              {[0, Math.PI].map((a) => (
                <group key={a} rotation={[0, a, 0]} scale={[1, 1, x * z > 0 ? 1 : -1]}>
                  <Wing long={0.98} root={0.2} tip={0.08} twist={[1.95, 1.72]} thick={0.09} c="#24407F" rot={[0, 0, -Math.PI / 2]} r={0.3} />
                  <Box p={[0.93, 0.01, 0]} s={[0.08, 0.02, 0.1]} c="#FFC93C" round={0.005} />
                </group>
              ))}
              <Rod p={[0, 0.03, 0]} rad={0.075} top={0.05} h={0.1} c="#FFC93C" m={0.6} r={0.25} />
            </Spin>
          </Part>
        </group>
      ))}
      <Part id="battery" out={[0, 0.1, -1.5]}>
        <Box p={[0, 0.02, -0.76]} s={[0.66, 0.3, 0.52]} c="#FFC93C" round={0.06} r={0.35} />
        <Box p={[0, 0.02, -1.0]} s={[0.5, 0.18, 0.06]} c={DARK} />
        {[-0.15, -0.05, 0.05, 0.15].map((x, i) => (
          <Box key={x} p={[x, 0.02, -1.034]} s={[0.065, 0.045, 0.015]} c={i < 3 ? "#5CF2D6" : "#3A4568"} glow={i < 3 ? 1.5 : 0} round={0.005} />
        ))}
        {[-0.18, -0.06, 0.06, 0.18].map((x) => (
          <Box key={x} p={[x, 0.18, -0.76]} s={[0.05, 0.02, 0.36]} c="#D89F1B" round={0.005} />
        ))}
      </Part>
      <Part id="camera" out={[0, -0.35, 1.2]}>
        <Box p={[0, -0.13, 0.5]} s={[0.4, 0.05, 0.34]} c={DARK} />
        {[-0.13, 0.13].map((x) => (
          <Rod key={x} p={[x, -0.19, 0.5]} rad={0.035} h={0.08} c="#3A4568" />
        ))}
        <Pipe through={[[0, -0.2, 0.42], [0.2, -0.24, 0.44], [0.27, -0.36, 0.5], [0.24, -0.42, 0.55]]} rad={0.035} c={STEEL} m={0.7} r={0.25} />
        <Box p={[0, -0.42, 0.56]} s={[0.36, 0.28, 0.3]} c={SHELL} round={0.08} r={0.3} />
        <Rod p={[0, -0.42, 0.74]} rot={[Math.PI / 2, 0, 0]} rad={0.115} h={0.1} c={DARK} m={0.6} r={0.25} />
        <Ball p={[0, -0.42, 0.76]} rad={0.09} squash={[1, 1, 0.55]} c="#4C7DFF" m={0.4} r={0.05} />
        <Ball p={[0.03, -0.39, 0.805]} rad={0.018} c="#FFFFFF" glow={1} />
      </Part>
      <Part id="legs" out={[0, -0.85, 0]}>
        {[-1, 1].map((x) => (
          <group key={x}>
            {[0.42, -0.42].map((z) => (
              <Pipe key={z} through={[[x * 0.4, -0.06, z * 0.8], [x * 0.56, -0.3, z * 0.95], [x * 0.68, -0.66, z], [x * 0.7, -0.96, z]]} rad={0.04} c={STEEL} m={0.6} r={0.3} />
            ))}
            <Pipe through={[[x * 0.7, -0.92, 0.82], [x * 0.7, -0.98, 0.6], [x * 0.7, -0.98, -0.6], [x * 0.7, -0.92, -0.82]]} rad={0.05} c={DARK} r={0.8} m={0} />
          </group>
        ))}
      </Part>
      {dials.load > 0 && shop.apart < 0.05 && (
        <group position={[0, dials.load > 1 ? -0.66 : -0.58, -0.12]} scale={dials.load > 1 ? 1 : 0.66}>
          <Box s={[0.72, 0.56, 0.62]} c="#C98B53" r={0.9} m={0} round={0.02} />
          <Box s={[0.73, 0.57, 0.1]} c="#F1D9A8" r={0.6} round={0.01} />
          <Box p={[0, 0.36, 0]} s={[0.1, 0.18, 0.1]} c={DARK} />
        </group>
      )}
    </group>
  );
}

/* ---------------------------------------------------------------- rover -- */

const WHEELS: V[] = [-1.12, 1.12].flatMap((x) => [1.3, 0, -1.3].map((z): V => [x, 0, z]));
/** Rocks on the course: how far along, which side, how tall. */
const ROCKS = [[3.2, 1, 0.34], [5.4, -1, 0.3], [7.4, 1, 0.24], [7.9, -1, 0.36], [10.2, -1, 0.26], [11.2, 1, 0.38], [13.4, 1, 0.24], [14.6, -1, 0.34]] as const;
/** Every rover gets across in the same time; a faster one just takes more of the trail. */
const LANE = 17;
const groundAt = (s: number, side: number) => {
  let h = 0;
  for (const [at, rockSide, tall] of ROCKS) if (rockSide === side) h = Math.max(h, tall * Math.max(0, Math.cos(Math.min(1, Math.abs(s - at) / 0.95) * (Math.PI / 2))) ** 1.4);
  return h;
};
/** A bar that always reaches from one moving point to another. */
function Bar({ ends, wide, c }: { ends: () => [THREE.Vector3, THREE.Vector3]; wide: number; c: string }) {
  const m = useRef<THREE.Group>(null);
  useFrame(() => {
    const [a, b] = ends();
    m.current!.position.copy(a).lerp(b, 0.5);
    m.current!.scale.y = a.distanceTo(b);
    m.current!.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  });
  return (
    <group ref={m}>
      <Rod rad={wide} h={1} c={c} m={0.55} r={0.3} />
    </group>
  );
}

export function Rover() {
  const shop = useShop();
  const { dials } = shop;
  const deck = useRef<THREE.Group>(null);
  const arms = useRef<THREE.Group>(null);
  const trail = useRef<THREE.Group>(null);
  const wheels = useRef<(THREE.Group | null)[]>([]);
  // Hub of each wheel, and the two pivots on each side.
  const hubs = useRef(WHEELS.map((w) => new THREE.Vector3(...w)));
  const pace = useRef(0);
  useFrame((_, dt) => {
    const t = shop.clock();
    const s = t === null ? 0 : t * (0.8 + dials.speed * 0.16);
    pace.current = t === null ? 0 : (0.8 + dials.speed * 0.16) / 0.45;
    trail.current!.visible = t !== null;
    trail.current!.position.z = -s;
    const h = WHEELS.map(([x, , z]) => (t === null ? 0 : groundAt(s + z, Math.sign(x))));
    // The body rides on the average of its wheels, front to back and side to side.
    const mean = h.reduce((a, b) => a + b) / 6;
    const pitch = (h[0] + h[3] - h[2] - h[5]) / 2 / 2.6;
    const roll = (h[3] + h[4] + h[5] - h[0] - h[1] - h[2]) / 3 / 2.24;
    const free = dials.arms === 1 || t === null;
    const lean = free ? 0.5 : 1;
    let up = mean;
    if (!free) up = Math.max(...WHEELS.map(([x, , z], i) => h[i] - z * pitch - x * roll));
    WHEELS.forEach(([x, , z], i) => {
      let y = free ? h[i] : up + z * pitch + x * roll;
      if (free && t !== null && dials.speed > 4) y += Math.abs(Math.sin(s * 5 + i * 1.3)) * h[i] * 0.9;
      hubs.current[i].y += (y - hubs.current[i].y) * Math.min(1, dt * 16);
      wheels.current[i]!.position.y = hubs.current[i].y;
    });
    const k = Math.min(1, dt * 12);
    for (const g of [deck.current!, arms.current!]) {
      const share = g === deck.current ? lean : 0;
      g.position.y += (up * (g === deck.current ? 1 : 0) - g.position.y) * k;
      g.rotation.x += (-pitch * share - g.rotation.x) * k;
      g.rotation.z += (roll * share - g.rotation.z) * k;
    }
  });
  const pivots = (side: number): [() => THREE.Vector3, () => THREE.Vector3] => {
    const i = side < 0 ? 0 : 3;
    return [
      () => new THREE.Vector3(side * 0.88, 0.82 + (hubs.current[i].y + hubs.current[i + 1].y + hubs.current[i + 2].y) / 3, 0.12),
      () => new THREE.Vector3(side * 0.92, 0.46 + (hubs.current[i + 1].y + hubs.current[i + 2].y) / 2, -0.65),
    ];
  };
  const hub = (i: number) => () => new THREE.Vector3(Math.sign(hubs.current[i].x) * 0.94, hubs.current[i].y + 0.06, hubs.current[i].z);
  return (
    <group position={[0, 0.45, 0]}>
      <group ref={trail} visible={false}>
        {ROCKS.map(([at, side, tall], i) => (
          <mesh key={i} position={[side * 1.12, -0.45, at]} scale={[0.62, tall, 0.72]} rotation={[0, i * 1.7, 0]} castShadow receiveShadow>
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial color="#A85A3A" roughness={0.95} flatShading />
          </mesh>
        ))}
        {round(26).map((a, i) => (
          <mesh key={a} position={[Math.sin(i * 7.3) * 2.6, -0.44, (i / 26) * LANE]} scale={0.05 + 0.05 * Math.abs(Math.sin(i * 3.1))}>
            <icosahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#8E4A30" roughness={1} />
          </mesh>
        ))}
      </group>
      <group ref={deck}>
        <Part id="body" out={[0, 1.25, 0]}>
          <Box p={[0, 1.0, 0]} s={[1.42, 0.5, 2.1]} c={SHELL} round={0.07} r={0.4} />
          {/* Gold foil on the sides keeps the heat in. */}
          {[-0.72, 0.72].map((x) => (
            <group key={x}>
              <Box p={[x, 0.98, 0]} s={[0.03, 0.34, 1.7]} c="#E9B23C" m={0.95} r={0.28} round={0.01} />
              {[-0.55, 0, 0.55].map((z) => (
                <Box key={z} p={[x * 1.02, 0.98, z]} s={[0.03, 0.36, 0.04]} c={STEEL} m={0.6} round={0.01} />
              ))}
            </group>
          ))}
          <Box p={[0, 1.28, 0]} s={[1.62, 0.06, 2.3]} c={STEEL} m={0.6} r={0.35} round={0.02} />
          {/* Tool deck: panels, a sample rack, cables. */}
          <Box p={[0.35, 1.33, -0.15]} s={[0.66, 0.05, 0.8]} c="#24407F" m={0.5} r={0.2} round={0.01} />
          {[0, 1, 2, 3].map((i) => (
            <Box key={i} p={[0.35, 1.36, -0.45 + i * 0.2]} s={[0.62, 0.008, 0.015]} c="#C4CEE8" round={0.002} />
          ))}
          {[0, 1, 2, 3, 4].map((i) => (
            <Rod key={i} p={[-0.55 + i * 0.13, 1.37, 0.45]} rad={0.042} h={0.14} c={i % 2 ? "#FF6B4A" : SHELL} />
          ))}
          <Box p={[-0.05, 1.12, -1.28]} s={[0.6, 0.5, 0.42]} c={DARK} round={0.05} />
          {[-0.24, -0.12, 0, 0.12, 0.24].map((x) => (
            <Box key={x} p={[x - 0.05, 1.12, -1.52]} s={[0.03, 0.46, 0.12]} c="#5F6AA3" m={0.5} round={0.008} />
          ))}
          <Pipe through={[[0.5, 1.32, 0.7], [0.62, 1.44, 0.4], [0.6, 1.4, -0.2], [0.3, 1.34, -0.7]]} rad={0.022} c="#FF6B4A" />
          {[-0.4, 0.4].map((x) => (
            <Rod key={x} p={[x, 0.92, 1.07]} rot={[Math.PI / 2, 0, 0]} rad={0.06} h={0.06} c={DARK} m={0.5} />
          ))}
        </Part>
        <Part id="mast" out={[0.35, 1.9, 0.3]}>
          <Rod p={[0.45, 1.36, 0.82]} rad={0.13} h={0.1} c={DARK} />
          <Rod p={[0.45, 1.92, 0.82]} rad={0.055} h={1.1} c={STEEL} m={0.7} r={0.25} />
          <Ring p={[0.45, 1.75, 0.82]} rot={[Math.PI / 2, 0, 0]} rad={0.06} tube={0.022} c="#FF6B4A" />
          <Rod p={[0.45, 2.5, 0.82]} rad={0.1} h={0.12} c={DARK} />
          <Box p={[0.45, 2.7, 0.84]} s={[0.78, 0.3, 0.3]} c={SHELL} round={0.07} r={0.3} />
          {[0.22, 0.68].map((x) => (
            <group key={x}>
              <Rod p={[x, 2.7, 1.02]} rot={[Math.PI / 2, 0, 0]} rad={0.1} h={0.1} c={DARK} m={0.5} />
              <Ball p={[x, 2.7, 1.05]} rad={0.075} squash={[1, 1, 0.5]} c="#4C7DFF" m={0.4} r={0.05} />
            </group>
          ))}
          <Rod p={[0.45, 2.74, 1.01]} rot={[Math.PI / 2, 0, 0]} rad={0.055} h={0.08} c="#FF6B4A" />
        </Part>
        <Part id="arm" out={[-0.2, 0.25, 1.35]}>
          <Rod p={[-0.45, 0.98, 1.16]} rot={[0, 0, Math.PI / 2]} rad={0.13} h={0.28} c={DARK} m={0.5} />
          <Box p={[-0.45, 1.24, 1.44]} s={[0.12, 0.13, 0.78]} c="#6F9BFF" rot={[-0.75, 0, 0]} round={0.04} r={0.3} />
          <Rod p={[-0.45, 1.5, 1.72]} rot={[0, 0, Math.PI / 2]} rad={0.1} h={0.24} c={DARK} m={0.5} />
          <Box p={[-0.45, 1.2, 1.94]} s={[0.1, 0.11, 0.72]} c="#6F9BFF" rot={[0.95, 0, 0]} round={0.04} r={0.3} />
          <Rod p={[-0.45, 0.92, 2.15]} rot={[0, 0, Math.PI / 2]} rad={0.08} h={0.2} c={DARK} m={0.5} />
          {/* A drill, a brush and a close-up camera. */}
          <Rod p={[-0.45, 0.8, 2.17]} rad={0.19} h={0.16} c={SHELL} />
          <Rod p={[-0.45, 0.6, 2.24]} rad={0.012} top={0.05} h={0.28} c={STEEL} m={0.9} r={0.2} />
          <Rod p={[-0.56, 0.67, 2.1]} rad={0.05} h={0.12} c="#FFC93C" />
          <Rod p={[-0.34, 0.67, 2.1]} rad={0.055} h={0.12} c={DARK} />
        </Part>
        <Part id="dish" out={[-0.5, 1.6, -0.7]}>
          <Rod p={[-0.42, 1.48, -0.72]} rad={0.05} h={0.38} c={STEEL} m={0.7} />
          <Ball p={[-0.42, 1.68, -0.72]} rad={0.09} c={DARK} />
          <group position={[-0.42, 1.83, -0.68]} rotation={[0.55, 0.3, 0]}>
            <Rod rad={0.44} h={0.07} sides={6} c="#19C3A6" r={0.35} />
            <Rod p={[0, 0.045, 0]} rad={0.38} h={0.02} sides={6} c={SHELL} />
            {round(6).map((a) => (
              <Rod key={a} p={[Math.cos(a) * 0.2, 0.06, Math.sin(a) * 0.2]} rad={0.06} h={0.015} sides={6} c="#C9A24A" m={0.7} />
            ))}
          </group>
        </Part>
      </group>
      <group ref={arms}>
        <Part id="rocker" out={[0, 0.5, 0]}>
          {[-1, 1].map((side) => {
            const i = side < 0 ? 0 : 3;
            const [a, b] = pivots(side);
            return (
              <group key={side}>
                <Bar ends={() => [a(), hub(i)()]} wide={0.065} c="#FF6B4A" />
                <Bar ends={() => [a(), b()]} wide={0.065} c="#FF6B4A" />
                <Bar ends={() => [b(), hub(i + 1)()]} wide={0.055} c="#FF8A5C" />
                <Bar ends={() => [b(), hub(i + 2)()]} wide={0.055} c="#FF8A5C" />
                <Joint at={a} />
                <Joint at={b} />
              </group>
            );
          })}
        </Part>
      </group>
      {WHEELS.map(([x, , z], i) => (
        <group key={i} ref={(g) => void (wheels.current[i] = g)} position={[x, 0, z]}>
          <Part id="wheels" out={[Math.sign(x) * 0.95, 0, z * 0.25]}>
            <Spin speed={() => pace.current} axis="x">
              <group rotation={[0, 0, Math.PI / 2]}>
                <mesh castShadow receiveShadow>
                  <cylinderGeometry args={[0.42, 0.42, 0.34, 36, 1, true]} />
                  <meshStandardMaterial color="#8E98B4" metalness={0.85} roughness={0.35} side={THREE.DoubleSide} />
                </mesh>
                {round(20).map((a) => (
                  <Box key={a} p={[Math.cos(a) * 0.43, 0, Math.sin(a) * 0.43]} rot={[0, -a, 0]} s={[0.035, 0.34, 0.03]} c="#5F6883" m={0.8} round={0.008} />
                ))}
                {round(6).map((a) => (
                  <Box key={a} p={[Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25]} rot={[0, -a, 0]} s={[0.34, 0.1, 0.03]} c={STEEL} m={0.8} r={0.3} round={0.01} />
                ))}
                <Rod rad={0.12} h={0.26} c={DARK} m={0.6} />
                <Rod p={[0, -Math.sign(x) * 0.15, 0]} rad={0.07} h={0.05} c="#FF6B4A" />
              </group>
            </Spin>
          </Part>
        </group>
      ))}
    </group>
  );
}
function Joint({ at }: { at: () => THREE.Vector3 }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => void g.current!.position.copy(at()));
  return (
    <group ref={g}>
      <Rod rot={[0, 0, Math.PI / 2]} rad={0.12} h={0.18} c={DARK} m={0.6} />
      <Rod rot={[0, 0, Math.PI / 2]} rad={0.05} h={0.2} c="#FFC93C" m={0.6} />
    </group>
  );
}

/* -------------------------------------------------------------- turbine -- */

function Gear({ teeth, rad, wide, c }: { teeth: number; rad: number; wide: number; c: string }) {
  const points = useMemo(
    () =>
      round(teeth * 4).map((a, i): [number, number] => {
        const r = i % 4 < 2 ? rad : rad * 0.84;
        return [Math.cos(a) * r, Math.sin(a) * r];
      }),
    [teeth, rad]
  );
  return <Slab points={points} deep={wide} bevel={0.006} c={c} m={0.85} r={0.25} />;
}
export function Turbine() {
  const shop = useShop();
  const { dials, calm } = shop;
  const running = () => shop.clock() !== null;
  const turns = () => (running() ? (turbineFacts(dials).turns / 60) * Math.PI * 2 * 1.6 : calm ? 0 : 0.55);
  const pitch = useRef<(THREE.Group | null)[]>([]);
  const streaks = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const want = shop.apart > 0.05 ? 0 : (dials.angle / 40) * (Math.PI / 2.2);
    for (const g of pitch.current) if (g) g.rotation.y += (want - g.rotation.y) * Math.min(1, dt * 4);
    streaks.current!.visible = running() && dials.wind > 0;
    streaks.current!.children.forEach((s) => {
      s.position.z -= dt * dials.wind * 0.45;
      if (s.position.z < -4) s.position.z += 9;
    });
  });
  const Y = 3.55;
  return (
    <group scale={0.86}>
      <group ref={streaks} visible={false}>
        {round(22).map((a, i) => (
          <mesh key={a} position={[Math.sin(i * 5.1) * 2.5, 1.4 + ((i * 1.37) % 4.2), ((i * 2.3) % 9) - 4]} rotation={[Math.PI / 2, 0, 0]}>
            <capsuleGeometry args={[0.012, 0.75, 3, 6]} />
            <meshBasicMaterial color="#FFFFFF" transparent opacity={0.6} />
          </mesh>
        ))}
      </group>
      <Part id="tower" out={[0, -0.35, 0]}>
        <Rod p={[0, 0.06, -0.1]} rad={0.85} top={0.78} h={0.12} c="#8D97B5" r={0.9} m={0} sides={40} />
        {round(12).map((a) => (
          <Rod key={a} p={[Math.cos(a) * 0.5, 0.15, Math.sin(a) * 0.5 - 0.1]} rad={0.035} h={0.08} c={DARK} />
        ))}
        <Rod p={[0, 1.62, -0.1]} rad={0.29} top={0.18} h={3.05} c={SHELL} m={0.1} sides={44} />
        {[1.05, 2.05].map((y) => (
          <Rod key={y} p={[0, y, -0.1]} rad={0.265 - y * 0.034 + 0.012} h={0.03} c={STEEL} sides={44} />
        ))}
        <Box p={[0, 0.5, 0.17]} s={[0.17, 0.38, 0.04]} c="#24407F" round={0.02} />
        <Box p={[0, 0.27, 0.24]} s={[0.24, 0.04, 0.16]} c={STEEL} m={0.6} round={0.01} />
        <Rod p={[0, 3.18, -0.1]} rad={0.24} h={0.12} c={DARK} m={0.6} />
        {/* The shell, cut away on the near side so you can see in. */}
        <Box p={[0, 3.27, -0.2]} s={[0.78, 0.06, 1.8]} c={STEEL} round={0.02} />
        <Box p={[-0.38, 3.56, -0.2]} s={[0.05, 0.62, 1.8]} c={SHELL} round={0.02} />
        <Box p={[0, 3.55, -1.09]} s={[0.76, 0.58, 0.04]} c={SHELL} round={0.02} />
        <Box p={[-0.16, 3.88, -0.2]} s={[0.46, 0.05, 1.8]} c={SHELL} round={0.02} />
        <Box p={[0.2, 3.56, -0.2]} s={[0.36, 0.58, 1.76]} c="#CFE4FF" see={0.12} r={0.1} round={0.03} />
      </Part>
      <Part id="gearbox" out={[1.25, 0.1, 0.35]}>
        <Rod p={[0, Y, 0.55]} rot={[Math.PI / 2, 0, 0]} rad={0.085} h={0.56} c={STEEL} m={0.9} r={0.2} />
        <Box p={[0, Y - 0.23, 0.13]} s={[0.5, 0.06, 0.52]} c="#C94E31" round={0.02} />
        <Box p={[-0.02, Y, -0.1]} s={[0.5, 0.48, 0.06]} c="#FF6B4A" round={0.05} r={0.35} />
        <Spin speed={() => turns()} axis="z" position={[-0.03, Y, 0.16]}>
          <Gear teeth={22} rad={0.215} wide={0.11} c="#E9B23C" />
        </Spin>
        <Spin speed={() => -turns() * 3.2} axis="z" position={[0.225, Y + 0.02, 0.16]}>
          <Gear teeth={8} rad={0.082} wide={0.11} c={STEEL} />
        </Spin>
        <Spin speed={() => -turns() * 3.2} axis="z" position={[0.225, Y + 0.02, 0.0]}>
          <Gear teeth={16} rad={0.13} wide={0.07} c="#E9B23C" />
        </Spin>
      </Part>
      <Part id="generator" out={[1.35, 0.1, -0.75]}>
        <Spin speed={() => turns() * 9} axis="z" position={[0, Y, -0.24]}>
          <Rod rot={[Math.PI / 2, 0, 0]} rad={0.05} h={0.34} c={STEEL} m={0.9} r={0.2} />
          <Rod p={[0, 0, 0.02]} rot={[Math.PI / 2, 0, 0]} rad={0.15} h={0.025} c={DARK} m={0.7} />
          <Box p={[0.09, 0, 0.04]} s={[0.05, 0.05, 0.02]} c="#FFC93C" round={0.005} />
        </Spin>
        <Rod p={[0, Y, -0.68]} rot={[Math.PI / 2, 0, 0]} rad={0.245} h={0.56} c="#19C3A6" r={0.35} />
        {round(18).map((a) => (
          <Box key={a} p={[Math.cos(a) * 0.255, Y + Math.sin(a) * 0.255, -0.68]} rot={[0, 0, a]} s={[0.05, 0.018, 0.46]} c="#0F8E78" round={0.005} />
        ))}
        {round(10).map((a) => (
          <Ball key={a} p={[Math.cos(a) * 0.165, Y + Math.sin(a) * 0.165, -0.4]} rad={0.045} squash={[1, 1, 0.7]} c={COPPER} m={0.8} r={0.25} />
        ))}
        <Box p={[0, Y - 0.26, -0.68]} s={[0.34, 0.05, 0.46]} c={DARK} />
        <Pipe through={[[0.05, Y - 0.2, -0.95], [0.12, Y - 0.24, -0.99], [0.02, Y - 0.27, -0.7], [0, Y - 0.28, -0.2]]} rad={0.022} c="#FF6B4A" />
      </Part>
      <Part id="vane" out={[-0.4, 0.85, -0.3]}>
        <Rod p={[-0.2, 4.06, -0.85]} rad={0.022} h={0.32} c={DARK} />
        <Box p={[-0.2, 4.2, -0.85]} s={[0.4, 0.025, 0.025]} c={DARK} round={0.008} />
        <Slab points={[[0, -0.09], [0.3, -0.11], [0.3, 0.11], [0, 0.03]]} deep={0.015} bevel={0.004} p={[-0.38, 4.29, -0.8]} rot={[0, Math.PI / 2, 0]} c="#FFC93C" />
        <Spin speed={() => (running() ? dials.wind * 0.9 : calm ? 0 : 3)} position={[-0.02, 4.29, -0.85]}>
          {round(3).map((a) => (
            <group key={a} rotation={[0, a, 0]}>
              <Rod p={[0.07, 0, 0]} rot={[0, 0, Math.PI / 2]} rad={0.008} h={0.14} c={DARK} />
              <Ball p={[0.15, 0, 0]} rad={0.045} c="#FF6B4A" />
            </group>
          ))}
        </Spin>
      </Part>
      <Spin speed={turns} axis="z" position={[0, Y, 0.92]}>
        <Part id="hub" out={[0, 0, 1.45]}>
          <Rod rot={[Math.PI / 2, 0, 0]} rad={0.23} h={0.2} c="#6F9BFF" r={0.35} />
          <Ball p={[0, 0, 0.1]} rad={0.23} squash={[1, 1, 1.5]} c="#6F9BFF" r={0.3} />
          {[0, 1, 2].map((i) => (
            <group key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]}>
              <Rod p={[0, 0.22, 0]} rad={0.105} h={0.09} c={DARK} m={0.6} />
            </group>
          ))}
        </Part>
        {[0, 1, 2].map((i) => (
          <group key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]}>
            <Part id="blades" out={[0, 0.75, 0.55]}>
              <group ref={(g) => void (pitch.current[i] = g)} position={[0, 0.24, 0]}>
                <Wing long={2.15} root={0.36} tip={0.1} twist={[0.55, 0.06]} thick={0.2} c="#FFFFFF" r={0.3} />
                <Rod p={[0, 0.02, 0]} rad={0.09} h={0.08} c={STEEL} m={0.7} />
                <Box p={[-0.005, 2.02, 0]} s={[0.115, 0.14, 0.032]} c="#FF6B4A" round={0.01} />
              </group>
            </Part>
          </group>
        ))}
      </Spin>
    </group>
  );
}
