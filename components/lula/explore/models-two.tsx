"use client";

// Rocket and electric car.

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { carFacts, rocketFacts } from "@/lib/lula/machines";
import { Ball, Box, ease, Part, Pipe, Ring, Rod, round, Slab, Spin, useShop, type V } from "./parts";

const SHELL = "#F4F6FB";
const STEEL = "#B9C3DA";
const DARK = "#1C2847";
const COPPER = "#E08A4B";

/** An engine bell: a curve spun around. */
function Bell({ p, size = 1, wide = 1, c = "#5B6480" }: { p: V; size?: number; wide?: number; c?: string }) {
  return (
    <group position={p} scale={size}>
      <mesh castShadow>
        <latheGeometry args={[[[0.07, 0.2], [0.05, 0.12], [0.075, 0.03], [0.12 * wide, -0.09], [0.15 * wide, -0.2]].map(([x, y]) => new THREE.Vector2(x, y)), 28]} />
        <meshStandardMaterial color={c} metalness={0.85} roughness={0.3} side={THREE.DoubleSide} />
      </mesh>
      <Rod p={[0, 0.23, 0]} rad={0.085} h={0.09} c={COPPER} m={0.8} r={0.3} />
      <Ring p={[0, 0.03, 0]} rot={[Math.PI / 2, 0, 0]} rad={0.08} tube={0.012} c={COPPER} m={0.8} />
    </group>
  );
}
function Flame({ at, long, lit }: { at: V; long: number; lit: () => number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const on = lit();
    g.current!.visible = on > 0.02;
    g.current!.scale.set(on, on * (0.9 + 0.12 * Math.sin(clock.elapsedTime * 41)), on);
  });
  return (
    <group ref={g} position={at} visible={false}>
      {([[1, "#FF7A2F", 0.55], [0.72, "#FFC93C", 0.8], [0.4, "#FFFBE8", 1]] as const).map(([k, c, o]) => (
        <mesh key={c} position={[0, (-long * k) / 2, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.3 * k, long * k, 20, 1, true]} />
          <meshBasicMaterial color={c} transparent opacity={o} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

export function Rocket() {
  const shop = useShop();
  const { dials } = shop;
  const all = useRef<THREE.Group>(null);
  const low = useRef<THREE.Group>(null);
  const top = useRef<THREE.Group>(null);
  const halves = useRef<(THREE.Group | null)[]>([]);
  const wings = useRef<(THREE.Group | null)[]>([]);
  const pad = useRef<THREE.Group>(null);
  const SPLIT = 4;
  useFrame(() => {
    const t = shop.clock();
    const go = t ?? 0;
    const orbit = rocketFacts(dials).speed >= 9.4;
    // The rocket holds near the middle of the picture and the ground falls away.
    pad.current!.position.y = t === null ? 0 : -7 * Math.max(0, go - 0.8) ** 2;
    pad.current!.visible = shop.apart < 0.05 && pad.current!.position.y > -20;
    all.current!.position.x = t !== null && go < SPLIT && go > 0.2 ? Math.sin(go * 47) * 0.012 : 0;
    const fall = t !== null && dials.drop && go > SPLIT ? go - SPLIT : 0;
    low.current!.position.y = -1.3 * fall ** 2;
    low.current!.rotation.z = 0.22 * fall;
    low.current!.visible = fall < 2.6;
    const open = t === null ? 0 : ease((go - 5.6) / 1.1);
    halves.current.forEach((g, i) => {
      const s = i ? 1 : -1;
      g!.position.set(s * open * 1.2, -open * open * 1.6, 0);
      g!.rotation.z = -s * open * 0.9;
      g!.visible = t === null || go < 7.6;
    });
    wings.current.forEach((g) => void (g!.scale.x = shop.apart > 0.05 ? 1 : 0.16 + 0.84 * ease((go - 6.8) / 1)));
    // Short of orbit, it tips over and comes back down.
    const drop = t !== null && !orbit ? Math.max(0, go - 7.2) : 0;
    all.current!.rotation.z = -0.55 * drop;
    all.current!.position.y = -0.7 * drop ** 2 - (t !== null ? 0.9 * ease((go - 4.4) / 1.4) : 0);
  });
  const first = () => {
    const t = shop.clock();
    return t === null ? 0 : ease(t / 0.7) * (1 - ease((t - SPLIT + 0.35) / 0.3));
  };
  const second = () => {
    const t = shop.clock();
    return t === null || !dials.drop ? 0 : ease((t - SPLIT - 0.45) / 0.3) * (1 - ease((t - 7) / 0.4));
  };
  const late = () => {
    const t = shop.clock();
    return t === null || dials.drop ? 0 : 0.5 * ease((t - SPLIT - 0.45) / 0.3) * (1 - ease((t - 7) / 0.4));
  };
  return (
    <group position={[0, 0.62, 0]}>
      <group ref={pad}>
        <Rod p={[0, -0.56, 0]} rad={1.25} h={0.12} sides={8} c="#7E88A8" r={0.9} m={0} />
        {round(4).map((a) => (
          <Box key={a} p={[Math.cos(a + 0.78) * 0.46, -0.32, Math.sin(a + 0.78) * 0.46]} s={[0.1, 0.42, 0.1]} c={DARK} />
        ))}
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <group key={i} position={[-0.95, -0.2 + i * 0.52, -0.3]}>
            <Box s={[0.3, 0.04, 0.3]} c="#C94E31" round={0.01} />
            <Box p={[-0.13, 0.26, 0.13]} s={[0.035, 0.52, 0.035]} c="#C94E31" round={0.01} />
            <Box p={[0.13, 0.26, -0.13]} s={[0.035, 0.52, 0.035]} c="#C94E31" round={0.01} />
            <Box p={[0, 0.26, 0]} s={[0.025, 0.58, 0.025]} rot={[0, 0, 0.5]} c="#C94E31" round={0.01} />
          </group>
        ))}
        <Box p={[-0.6, 2.35, -0.2]} s={[0.55, 0.06, 0.12]} c={STEEL} m={0.6} />
      </group>
      <group ref={all}>
        <group ref={low}>
          <Part id="engines" out={[0, -0.35, 0]}>
            <Rod p={[0, 0.02, 0]} rad={0.4} h={0.08} c={DARK} m={0.6} />
            {round(8).map((a) => (
              <Bell key={a} p={[Math.cos(a) * 0.28, -0.12, Math.sin(a) * 0.28]} size={0.68} />
            ))}
            <Bell p={[0, -0.12, 0]} size={0.68} />
            <Flame at={[0, -0.26, 0]} long={1.5} lit={() => first() * 1.25 || late()} />
          </Part>
          <Part id="first" out={[0, 0.15, 0]}>
            <Rod p={[0, 1.12, 0]} rad={0.4} h={2.1} c={SHELL} r={0.35} m={0.1} sides={48} />
            <Rod p={[0, 0.3, 0]} rad={0.404} h={0.34} c={DARK} sides={48} />
            <Rod p={[0, 1.42, 0]} rad={0.404} h={0.03} c={STEEL} sides={48} />
            <Rod p={[0, 2.22, 0]} rad={0.402} h={0.2} c={DARK} r={0.7} sides={48} />
            <Box p={[0.4, 1.05, 0]} s={[0.05, 1.8, 0.09]} c={STEEL} round={0.02} />
            {/* Folded landing legs. */}
            {round(4).map((a) => (
              <group key={a} rotation={[0, a + 0.4, 0]}>
                <Box p={[0, 0.52, 0.43]} s={[0.17, 0.78, 0.05]} c="#3A4568" round={0.02} />
              </group>
            ))}
            {[0.72, 0.92, 1.12].map((y) => (
              <Box key={y} p={[0, y + 0.35, 0.385]} s={[0.24, 0.09, 0.05]} c="#6F9BFF" round={0.02} />
            ))}
          </Part>
          {round(4).map((a) => (
            <group key={a} rotation={[0, a + 0.78, 0]}>
              <Part id="fins" out={[0, 0.25, 0.75]}>
                <Rod p={[0, 2.18, 0.43]} rot={[Math.PI / 2, 0, 0]} rad={0.035} h={0.1} c={STEEL} m={0.8} />
                {[-0.12, -0.04, 0.04, 0.12].map((x) => (
                  <Box key={x} p={[x, 2.18, 0.6]} s={[0.016, 0.07, 0.24]} c="#8A93AE" m={0.8} round={0.004} />
                ))}
                {[0.49, 0.56, 0.64, 0.71].map((z) => (
                  <Box key={z} p={[0, 2.18, z]} s={[0.25, 0.07, 0.016]} c="#8A93AE" m={0.8} round={0.004} />
                ))}
              </Part>
            </group>
          ))}
        </group>
        <group ref={top}>
          <Part id="second" out={[0, 0.85, 0]}>
            <Bell p={[0, 2.36, 0]} size={0.95} wide={1.35} c="#444D69" />
            <Rod p={[0, 2.82, 0]} rad={0.4} h={0.66} c={SHELL} r={0.35} m={0.1} sides={48} />
            <Rod p={[0, 2.54, 0]} rad={0.404} h={0.08} c="#19C3A6" sides={48} />
            {round(6).map((a) => (
              <Ball key={a} p={[Math.cos(a) * 0.24, 2.47, Math.sin(a) * 0.24]} rad={0.07} c="#C9A24A" m={0.8} r={0.3} />
            ))}
            <Flame at={[0, 2.16, 0]} long={0.85} lit={second} />
          </Part>
          <Part id="cargo" out={[0, 1.35, 0]}>
            <Rod p={[0, 3.18, 0]} rad={0.2} top={0.14} h={0.08} c={DARK} m={0.6} />
            <Box p={[0, 3.44, 0]} s={[0.3, 0.42, 0.3]} c="#E9B23C" m={0.9} r={0.3} round={0.02} />
            <Box p={[0, 3.44, 0.155]} s={[0.2, 0.16, 0.02]} c={DARK} />
            <group position={[0.02, 3.7, 0]} rotation={[0.4, 0, 0.2]}>
              <Rod rad={0.03} top={0.12} h={0.06} c={SHELL} />
              <Rod p={[0, 0.06, 0]} rad={0.01} h={0.08} c={DARK} />
            </group>
            {[-1, 1].map((s, i) => (
              <group key={s} position={[s * 0.16, 3.44, 0]} ref={(g) => void (wings.current[i] = g)} scale={[0.16, 1, 1]}>
                {[0, 1, 2].map((k) => (
                  <Box key={k} p={[s * (0.17 + k * 0.27), 0, 0]} s={[0.25, 0.3, 0.02]} c="#2E57C4" m={0.5} r={0.2} round={0.006} />
                ))}
                <Box p={[s * 0.42, 0, 0.014]} s={[0.8, 0.012, 0.008]} c={STEEL} round={0.003} />
              </group>
            ))}
          </Part>
          {[-1, 1].map((s, i) => (
            <group key={s} ref={(g) => void (halves.current[i] = g)}>
              <Part id="nose" out={[s * 1.05, 1.35, 0]}>
                <mesh position={[0, 3.16, 0]} rotation={[0, s > 0 ? 0 : Math.PI, 0]} castShadow receiveShadow>
                  <latheGeometry args={[[[0.4, 0], [0.43, 0.08], [0.43, 0.62], [0.4, 0.82], [0.32, 1.02], [0.2, 1.18], [0.08, 1.27], [0, 1.29]].map(([x, y]) => new THREE.Vector2(x, y)), 30, 0, Math.PI]} />
                  <meshStandardMaterial color={SHELL} roughness={0.35} metalness={0.1} side={THREE.DoubleSide} />
                </mesh>
              </Part>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}

const TRACK: [number, number][] = [[-0.86, 1.36], [0.86, 1.36], [-0.86, -1.36], [0.86, -1.36]];
/** Side view, nose to the right (+x). It gets turned to face +z. */
const SIDE: [number, number][] = [[-2.1, 0.42], [-2.16, 0.7], [-2.02, 0.98], [-1.5, 1.08], [-1.1, 1.1], [0.72, 1.02], [1.5, 0.93], [2.02, 0.76], [2.18, 0.55], [2.12, 0.36], [1.83, 0.33], [1.74, 0.6], [1.53, 0.78], [1.36, 0.82], [1.19, 0.78], [0.98, 0.6], [0.89, 0.33], [-0.89, 0.33], [-0.98, 0.6], [-1.19, 0.78], [-1.36, 0.82], [-1.53, 0.78], [-1.74, 0.6], [-1.83, 0.36]];
const GLASS: [number, number][] = [[-1.72, 1.06], [-1.0, 1.46], [-0.42, 1.58], [0.12, 1.5], [0.98, 1.0]];
export function Car() {
  const shop = useShop();
  const { dials } = shop;
  const car = useRef<THREE.Group>(null);
  const road = useRef<THREE.Group>(null);
  const roll = useRef(0);
  useFrame((_, dt) => {
    const t = shop.clock();
    // Out of battery, it coasts to a stop where the charge ran out.
    const end = 6 * Math.min(1, carFacts(dials).range / 300);
    const live = t === null ? 0 : ease(t / 0.6) * (carFacts(dials).range < 300 ? 1 - ease((t - end + 0.8) / 0.8) : 1);
    roll.current = live * dials.speed * 0.17;
    road.current!.visible = t !== null;
    road.current!.children.forEach((c) => {
      c.position.z -= roll.current * 0.42 * Math.min(dt, 0.05);
      if (c.position.z < -6) c.position.z += 15;
    });
    car.current!.position.y = live > 0.1 ? Math.sin(performance.now() / 70) * 0.006 : 0;
  });
  return (
    <group scale={0.92}>
      <group ref={road} visible={false}>
        {[0, 1, 2, 3, 4].map((i) => (
          <group key={i} position={[0, 0, i * 3 - 6]}>
            {[-1.75, 1.75].map((x) => (
              <Box key={x} p={[x, 0.012, 0]} s={[0.1, 0.02, 1.5]} c="#FFFFFF" round={0.005} />
            ))}
            <Rod p={[-2.9 - (i % 2), 0.3, 0.5]} rad={0.06} h={0.6} c="#8A5A34" m={0} />
            <Ball p={[-2.9 - (i % 2), 0.85, 0.5]} rad={0.4} squash={[1, 1.1, 1]} c="#4FA082" r={0.9} />
          </group>
        ))}
      </group>
      <group ref={car}>
        <Part id="body" out={[0, 1.75, 0]}>
          <group rotation={[0, -Math.PI / 2, 0]}>
            <Slab points={SIDE} deep={1.62} bevel={0.07} c="#FF6B4A" m={0.35} r={0.25} />
            <Slab points={GLASS} deep={1.18} bevel={0.09} c="#1E3352" m={0.5} r={0.08} />
            <Slab points={[[-1.02, 1.5], [-0.42, 1.62], [0.1, 1.54], [0.1, 1.58], [-0.42, 1.665], [-1.02, 1.55]]} deep={1.14} bevel={0.05} c="#FF6B4A" m={0.35} r={0.25} />
            {/* Door lines and handles, both sides. */}
            {[-0.89, 0.89].map((z) => (
              <group key={z}>
                {[-0.86, 0.02, 0.84].map((x) => (
                  <Box key={x} p={[x, 0.7, z]} s={[0.014, 0.62, 0.01]} c="#8F3221" round={0.002} />
                ))}
                {[-0.68, 0.2].map((x) => (
                  <Box key={x} p={[x, 0.9, z]} s={[0.2, 0.035, 0.02]} c={STEEL} m={0.8} round={0.008} />
                ))}
                <Box p={[0, 0.36, z]} s={[1.7, 0.08, 0.03]} c={DARK} />
                <Box p={[0.72, 1.08, z * 1.08]} s={[0.16, 0.1, 0.15]} c={DARK} round={0.04} />
              </group>
            ))}
          </group>
          {[-0.62, 0.62].map((x) => (
            <group key={x}>
              <Box p={[x, 0.72, 2.12]} s={[0.4, 0.07, 0.08]} c="#FFFDF0" glow={1.6} round={0.03} />
              <Box p={[x * 0.95, 0.86, -2.17]} s={[0.46, 0.06, 0.06]} c="#FF2F3F" glow={1.3} round={0.02} />
            </group>
          ))}
          <Box p={[0, 0.5, 2.2]} s={[1.1, 0.14, 0.05]} c={DARK} />
          {dials.box === 1 && shop.apart < 0.05 && (
            <group>
              <Box p={[0, 1.86, 0.35]} s={[0.8, 0.3, 1.35]} c="#24407F" round={0.12} r={0.3} />
              {[-0.1, 0.75].map((z) => (
                <Box key={z} p={[0, 1.69, z]} s={[1.1, 0.04, 0.06]} c={DARK} />
              ))}
            </group>
          )}
        </Part>
        <Part id="battery" out={[0, 0.12, 0]}>
          <Box p={[0, 0.27, 0]} s={[1.42, 0.07, 1.9]} c="#3A4568" m={0.6} round={0.03} />
          {[-0.36, 0.36].flatMap((x) =>
            [-0.7, -0.23, 0.24, 0.71].map((z) => (
              <group key={`${x}${z}`}>
                <Box p={[x, 0.37, z]} s={[0.64, 0.13, 0.42]} c="#19C3A6" r={0.35} round={0.02} />
                {[-0.2, -0.07, 0.06, 0.19].map((dx) =>
                  [-0.11, 0, 0.11].map((dz) => <Rod key={`${dx}${dz}`} p={[x + dx, 0.443, z + dz]} rad={0.045} h={0.02} sides={12} c="#E8EDF8" m={0.8} />)
                )}
              </group>
            ))
          )}
          <Box p={[0, 0.45, 0]} s={[0.07, 0.03, 1.7]} c="#FF8A2F" round={0.01} />
        </Part>
        <Part id="motor" out={[0, 0.35, -1.35]}>
          <Rod p={[-0.12, 0.42, -1.36]} rot={[0, 0, Math.PI / 2]} rad={0.2} h={0.42} c={STEEL} m={0.85} r={0.28} />
          {round(14).map((a) => (
            <Box key={a} p={[-0.12, 0.42 + Math.sin(a) * 0.205, -1.36 + Math.cos(a) * 0.205]} rot={[-a, 0, 0]} s={[0.38, 0.014, 0.035]} c="#8A93AE" m={0.8} round={0.004} />
          ))}
          {round(10).map((a) => (
            <Ball key={a} p={[0.11, 0.42 + Math.sin(a) * 0.13, -1.36 + Math.cos(a) * 0.13]} rad={0.038} c={COPPER} m={0.8} r={0.25} />
          ))}
          <Rod p={[0.22, 0.42, -1.36]} rot={[0, 0, Math.PI / 2]} rad={0.15} h={0.16} c={DARK} m={0.6} />
          <Rod p={[0, 0.4, -1.36]} rot={[0, 0, Math.PI / 2]} rad={0.035} h={1.5} c="#8A93AE" m={0.9} />
        </Part>
        <Part id="inverter" out={[0, 1.0, -0.75]}>
          <Box p={[-0.1, 0.72, -1.3]} s={[0.5, 0.15, 0.4]} c="#6F9BFF" round={0.03} r={0.35} />
          {[-0.26, -0.18, -0.1, -0.02, 0.06].map((x) => (
            <Box key={x} p={[x, 0.81, -1.3]} s={[0.025, 0.04, 0.34]} c="#A9C2FF" round={0.006} />
          ))}
          {[-0.2, -0.1, 0].map((x) => (
            <Pipe key={x} through={[[x, 0.7, -1.12], [x, 0.64, -1.02], [x, 0.52, -1.04], [x, 0.5, -1.18]]} rad={0.02} c="#FF8A2F" />
          ))}
        </Part>
        <Part id="port" out={[0.95, 0.35, 0]}>
          <Box p={[0.86, 0.86, -1.72]} s={[0.05, 0.22, 0.22]} c={DARK} round={0.02} />
          <Ring p={[0.895, 0.88, -1.72]} rot={[0, Math.PI / 2, 0]} rad={0.06} tube={0.012} c="#5CF2D6" glow={1.5} />
          {[[-0.03, 0], [0.03, 0], [0, 0.03]].map(([z, y]) => (
            <Rod key={`${z}${y}`} p={[0.89, 0.88 + y, -1.72 + z]} rot={[0, 0, Math.PI / 2]} rad={0.012} h={0.02} c={STEEL} m={0.9} />
          ))}
          <Pipe through={[[0.84, 0.82, -1.72], [0.7, 0.62, -1.64], [0.45, 0.56, -1.4], [0.18, 0.68, -1.28]]} rad={0.028} c="#FF8A2F" />
        </Part>
        {TRACK.map(([x, z]) => (
          <Part key={`${x}${z}`} id="wheels" out={[Math.sign(x) * 0.95, 0, Math.sign(z) * 0.3]}>
            <Spin speed={() => roll.current} axis="x" position={[x, 0.38, z]}>
              <mesh rotation={[0, Math.PI / 2, 0]} castShadow receiveShadow>
                <torusGeometry args={[0.3, 0.09, 18, 44]} />
                <meshStandardMaterial color="#20242F" roughness={0.85} />
              </mesh>
              <Rod rot={[0, 0, Math.PI / 2]} rad={0.305} h={0.17} c="#20242F" r={0.8} m={0} sides={44} />
              <Rod p={[Math.sign(x) * 0.09, 0, 0]} rot={[0, 0, Math.PI / 2]} rad={0.24} h={0.02} c="#8A93AE" m={0.85} r={0.3} />
              {round(5).map((a) => (
                <Box key={a} p={[Math.sign(x) * 0.105, Math.sin(a) * 0.13, Math.cos(a) * 0.13]} rot={[-a, 0, 0]} s={[0.03, 0.075, 0.25]} c="#E8EDF8" m={0.8} r={0.25} round={0.012} />
              ))}
              <Rod p={[Math.sign(x) * 0.11, 0, 0]} rot={[0, 0, Math.PI / 2]} rad={0.055} h={0.04} c={DARK} />
            </Spin>
            <Rod p={[x - Math.sign(x) * 0.13, 0.38, z]} rot={[0, 0, Math.PI / 2]} rad={0.2} h={0.03} c="#B9C3DA" m={0.95} r={0.2} />
            <Box p={[x - Math.sign(x) * 0.14, 0.5, z - 0.12]} s={[0.08, 0.17, 0.14]} c="#FFC93C" round={0.03} />
          </Part>
        ))}
      </group>
    </group>
  );
}
