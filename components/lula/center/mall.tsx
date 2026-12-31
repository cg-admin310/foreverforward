"use client";

// The mall: a long glass hall with five stores in it. Nothing hangs on a rack here.
// It floats, turns, and lights up.

import { useEffect, useState } from "react";
import * as THREE from "three";
import { GOLD, TEAL } from "@/components/lula/city-kit";
import { Sign } from "@/components/lula/sign";
import { JETS, SHOES, START_LOOK, TOPS } from "@/lib/lula/catalog";
import type { Reward } from "@/lib/lula/rewards";
import { PLANS } from "@/lib/lula/world";
import { Box, Doorway, type V3 } from "./build";
import { Character } from "./character";
import type { Yard } from "./district";
import { Flame } from "./flames";
import { Beam, Built, Couriers, greens, Hall, Halo, NAVY, PEARL, shell, Shine, Spin } from "./hall";

const { w: W, d: D } = PLANS.mall;
const STILL = { current: false };
const VIOLET = "#8E7BFF";
const CORAL = "#FF8A5C";
/** Where each store is, which way it faces, and its color. */
const STORES: { name: string; x: number; z: number; turn: number; wide: number; color: string }[] = [
  { name: "TOPS AND PANTS", x: -17, z: -D + 0.6, turn: 0, wide: 13, color: CORAL },
  { name: "REWARD CENTER", x: 0, z: -D + 0.6, turn: 0, wide: 12, color: GOLD },
  { name: "SHOES", x: 17, z: -D + 0.6, turn: 0, wide: 13, color: "#5AA9FF" },
  { name: "EXTRAS", x: -W + 0.6, z: 3, turn: Math.PI / 2, wide: 14, color: VIOLET },
  { name: "FLIGHT TRAILS", x: W - 0.6, z: 3, turn: -Math.PI / 2, wide: 14, color: TEAL },
];
const pod = (y: Yard, x: number, z: number, r: number, h: number, color: string) => {
  y.put("lip", [x, h / 2, z], [r, h, r], PEARL);
  y.put("lip", [x, 0.08, z], [r + 0.14, 0.1, r + 0.14], NAVY);
  y.put("hoop", [x, h, z], [r, r, 2], color, [Math.PI / 2, 0, 0]);
};
function hall(y: Yard) {
  shell(y, W, D, 13, "#35456E", TEAL);
  for (const s of STORES) {
    y.stand(s.x, s.z, s.turn);
    // A wall of light with a rounded frame, and fins on both sides.
    y.put("box", [0, 2.9, -0.3], [s.wide, 5.6, 0.3], NAVY);
    y.put("glow", [0, 2.7, -0.12], [s.wide - 0.9, 4.9, 0.04], "#E9FBFF");
    for (let i = 0; i < 9; i++) y.put("glow", [(i - 4) * (s.wide / 9.6), 2.7, -0.09], [0.05, 4.9, 0.04], s.color);
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) y.put("slab", [k * (s.wide / 2 + 0.1 - i * 0.02), 2.9, 0.4 + i * 1.05], [0.42, 5.8, 0.72], i % 2 ? s.color : PEARL);
    y.put("slab", [0, 6, 1], [s.wide + 0.9, 0.95, 3.2], NAVY);
    y.put("glow", [0, 5.5, 2.62], [s.wide, 0.08, 0.08], s.color);
  }
  /* The way out, under an arch, with waves of light down the wall */
  y.stand(0, D + 0.86, Math.PI);
  for (let i = 0; i < 12; i++) {
    const a = (i + 0.5) * (Math.PI / 12);
    for (const [r, c, deep] of [[4.6, PEARL, 1], [4.1, TEAL, 0.5]] as const) y.put(c === TEAL ? "glow" : "slab", [Math.cos(a) * r, Math.sin(a) * r * 1.18, 0.1], [r * 0.3, c === TEAL ? 0.12 : 0.5, deep], c, [0, 0, a + Math.PI / 2]);
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 13; i++) {
      const tall = 2.6 + Math.sin(i * 0.75) * 1.7;
      y.put("slab", [s * (7 + i * 1.55), 3.2, 0.12], [0.9, tall + 0.5, 0.2], "#2B3A62");
      y.put("glow", [s * (7 + i * 1.55), 3.2, 0.24], [0.26, tall, 0.05], [TEAL, "#5AA9FF", VIOLET, CORAL, GOLD][Math.floor(i / 2.7)]);
    }
  y.stand();
  for (const s of [-1, 1]) {
    greens(y, s * 11.5, 9, 1.9, s < 0 ? "#B493F0" : undefined);
    greens(y, s * 11.5, -4.5, 1.7, s < 0 ? undefined : "#B493F0");
    // Seats that curve around the trees.
    for (let i = 0; i < 5; i++) {
      const a = (i / 4 - 0.5) * 1.9 + (s < 0 ? 0 : Math.PI);
      y.put("slab", [s * 11.5 + Math.cos(a) * 3, 0.5, 9 - Math.sin(a) * 3], [0.8, 0.26, 1.2], s < 0 ? VIOLET : CORAL, [0, a, 0]);
      y.put("trunk", [s * 11.5 + Math.cos(a) * 3, 0.2, 9 - Math.sin(a) * 3], [0.1, 0.4, 0.1], NAVY);
    }
  }
  /* Stands */
  for (const x of [-21.6, -12.4]) pod(y, x, -13.4, 1, 0.5, CORAL);
  pod(y, -17, -13.6, 1.3, 0.9, CORAL);
  pod(y, 17, -13.6, 1.5, 0.9, "#5AA9FF");
  for (const x of [12.6, 21.4]) pod(y, x, -13.8, 0.8, 1.1, "#5AA9FF");
  for (let i = 0; i < 5; i++) {
    pod(y, -25.4 - (i % 2) * 0.7, 3 + (i - 2) * 2.5, 0.62, 1.1 + (i % 2) * 0.35, VIOLET);
    pod(y, 25.4 + (i % 2) * 0.7, 3 + (i - 2) * 2.5, 0.62, 0.7 + (i % 2) * 0.35, TEAL);
  }
  y.put("slab", [0, 0.55, -14.2], [8.6, 1.1, 1.8], NAVY);
  y.put("slab", [0, 1.13, -14.2], [8.9, 0.12, 2.1], "#FFF6DC");
  y.put("glow", [0, 0.95, -13.28], [7.6, 0.07, 0.06], GOLD);
  /* The stage in the middle */
  y.put("lip", [0, 0.16, 0], [3.1, 0.32, 3.1], PEARL);
  y.put("lip", [0, 0.4, 0], [2.4, 0.3, 2.4], NAVY);
  y.put("lip", [0, 0.58, 0], [2.2, 0.08, 2.2], "#FFFFFF");
  y.put("hoop", [0, 0.34, 0], [3.1, 3.1, 2], TEAL, [Math.PI / 2, 0, 0]);
}

/** A jacket with nobody in it, floating. */
const jacket = (y: Yard, x: number, h: number, z: number, turn: number, color: string, ink = "#FFFFFF") => {
  y.stand(x, z, turn);
  y.put("slab", [0, h, 0], [0.74, 0.86, 0.36], color);
  y.put("ball", [0, h + 0.4, 0], [0.32, 0.14, 0.2], color);
  for (const s of [-1, 1]) (y.put("slab", [s * 0.47, h + 0.02, 0.02], [0.24, 0.78, 0.26], color, [0, 0, s * 0.3]), y.put("slab", [s * 0.6, h - 0.38, 0.02], [0.25, 0.1, 0.27], ink, [0, 0, s * 0.3]));
  y.put("slab", [0, h - 0.4, 0], [0.76, 0.1, 0.38], ink);
  y.put("box", [0, h + 0.02, 0.185], [0.05, 0.78, 0.02], ink);
  y.stand();
};
const tops = (y: Yard) => {
  TOPS.slice(1, 9).forEach((t, i) => {
    const a = (i / 8) * Math.PI * 2;
    jacket(y, Math.sin(a) * 1.9, i % 2 ? 0.35 : 1.75, Math.cos(a) * 1.9, a, t.color, "ink" in t && t.ink ? (t.ink as string) : "#FFFFFF");
  });
  y.put("glow", [0, 1, 0], [0.12, 3.6, 0.12], CORAL);
  for (const h of [-0.35, 1.05, 2.45]) y.put("hoop", [0, h, 0], [1.9, 1.9, 1.4], CORAL, [Math.PI / 2, 0, 0]);
};
const shoe = (y: Yard, x: number, h: number, z: number, turn: number, k: number, color: string) => {
  y.stand(x, z, turn);
  y.put("slab", [0, h - 0.17 * k, 0], [0.36 * k, 0.13 * k, 1 * k], "#FFFFFF");
  y.put("glow", [0, h - 0.22 * k, 0], [0.24 * k, 0.05 * k, 0.8 * k], TEAL);
  y.put("ball", [0, h, 0.18 * k], [0.17 * k, 0.16 * k, 0.31 * k], color);
  y.put("ball", [0, h + 0.09 * k, -0.2 * k], [0.165 * k, 0.24 * k, 0.24 * k], color);
  y.put("slab", [0, h + 0.27 * k, -0.24 * k], [0.24 * k, 0.12 * k, 0.28 * k], NAVY);
  for (let i = 0; i < 3; i++) y.put("box", [0, h + (0.17 - i * 0.03) * k, (0.02 + i * 0.09) * k], [0.2 * k, 0.03 * k, 0.04 * k], "#FFFFFF", [0.4, 0, 0]);
  y.stand();
};
const shoes = (y: Yard) => {
  SHOES.slice(0, 9).forEach((s, i) => {
    const a = (i / 9) * Math.PI * 2;
    shoe(y, Math.sin(a) * 2.1, [0, 1.15, 2.3][i % 3], Math.cos(a) * 2.1, a + Math.PI / 2, 1.05, s.color);
  });
  for (const h of [-0.4, 0.75, 1.9]) y.put("hoop", [0, h, 0], [2.1, 2.1, 1.4], "#5AA9FF", [Math.PI / 2, 0, 0]);
};
const bigShoe = (color: string) => (y: Yard) => shoe(y, 0, 0, 0, 0, 1.9, color);
const LEFT = bigShoe(SHOES[2]?.color ?? CORAL);
const RIGHT = bigShoe(SHOES[5]?.color ?? VIOLET);
/** An armor boot, so the trail has something to come out of. */
const boot = (y: Yard) => {
  y.put("slab", [0, 0, 0.1], [0.34, 0.24, 0.74], "#FFFFFF");
  y.put("slab", [0, 0.42, -0.08], [0.33, 0.72, 0.36], PEARL);
  y.put("slab", [0, 0.5, 0.12], [0.2, 0.5, 0.1], "#C8963C");
  y.put("slab", [0, 0.8, -0.08], [0.38, 0.12, 0.42], "#24365C");
  y.put("trunk", [0, -0.16, -0.1], [0.1, 0.14, 0.1], NAVY);
};

function Model({ at, look }: { at: V3; look: Partial<typeof START_LOOK> }) {
  return (
    <Spin at={at} speed={0.35}>
      <Character look={{ ...START_LOOK, ...look }} walking={STILL} />
    </Spin>
  );
}
function Photo({ src }: { src: string }) {
  const [map, setMap] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let live = true;
    let made: THREE.Texture | null = null;
    new THREE.TextureLoader().setCrossOrigin("anonymous").load(src, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      if (!live) return t.dispose();
      made = t;
      setMap(t);
    });
    return () => {
      live = false;
      made?.dispose();
    };
  }, [src]);
  if (!map) return null;
  return (
    <mesh position={[0, 0.16, 0.06]}>
      <planeGeometry args={[1.3, 0.98]} />
      <meshBasicMaterial map={map} toneMapped={false} />
    </mesh>
  );
}
const PATHS = PLANS.mall.spots.map((s): [number, number] => [s.x, s.z]);
export function MallRoom({ rewards }: { rewards: Reward[] }) {
  const shelf = rewards.slice(0, 6);
  return (
    <Hall>
      <Shine w={W + 1} d={D + 1} paths={PATHS} stone="#EFE4E6" light="#3FE0CC" roof={13} />
      <Built make={hall} />
      <Couriers w={17} d={10.5} y={9.6} n={6} />
      {STORES.map((s) => (
        <Sign key={s.name} text={s.name} width={s.wide * 0.8} height={0.86} color="#FFFFFF" size={0.86} position={[s.x + Math.sin(s.turn) * 2.63, 6, s.z + Math.cos(s.turn) * 2.63]} rotation={[0, s.turn, 0]} />
      ))}

      <Spin at={[-17, 1.6, -13.6]} speed={0.22}>
        <Built make={tops} />
      </Spin>
      <Model at={[-21.6, 0.5, -13.4]} look={{ skin: 4, hair: 4, top: 9, bottom: 2, shoes: 3 }} />
      <Model at={[-12.4, 0.5, -13.4]} look={{ skin: 4, hair: 0, top: 13, bottom: 6, shoes: 6, extra: 8 }} />
      {[-21.6, -12.4].map((x) => (
        <Beam key={x} at={[x, 0.5, -13.4]} r={1} h={3} color={CORAL} power={0.4} />
      ))}

      <Spin at={[17, 1.7, -13.6]} speed={-0.22}>
        <Built make={shoes} />
      </Spin>
      {[12.6, 21.4].map((x, i) => (
        <group key={x}>
          <Spin at={[x, 2, -13.8]} speed={0.6} bob={0.08}>
            <Built make={i ? RIGHT : LEFT} />
          </Spin>
          <Beam at={[x, 1.1, -13.8]} r={0.8} h={2.2} color="#5AA9FF" />
        </group>
      ))}

      {[1, 2, 6, 7, 4].map((extra, i) => {
        const [x, h, z] = [-25.4 - (i % 2) * 0.7, 1.1 + (i % 2) * 0.35, 3 + (i - 2) * 2.5];
        return (
          <group key={extra}>
            <Spin at={[x, h + 0.6 - 1.83 * 1.35, z]} speed={0.5}>
              <group scale={1.35}>
                <mesh position={[0, 1.83, 0]}>
                  <sphereGeometry args={[0.26, 20, 16]} />
                  <meshLambertMaterial color="#F3F5FA" />
                </mesh>
                <Extra n={extra} />
              </group>
            </Spin>
            <Beam at={[x, h, z]} r={0.6} h={1.9} color={VIOLET} />
          </group>
        );
      })}
      {JETS.slice(0, 5).map((_, i) => {
        const [x, h, z] = [25.4 + (i % 2) * 0.7, 0.7 + (i % 2) * 0.35, 3 + (i - 2) * 2.5];
        return (
          <group key={i} position={[x, h + 1.6, z]} rotation={[0, -Math.PI / 2 - 0.6, 0]}>
            {[-0.26, 0.26].map((k) => (
              <group key={k} position={[k, 0, 0]}>
                <Built make={boot} />
                <group position={[0, -0.2, -0.1]}>
                  <Flame trail={i} size={2.1} />
                </group>
              </group>
            ))}
          </group>
        );
      })}

      {/* Real things, on their own shelf. */}
      <group position={[0, 0, -14.2]}>
        {(shelf.length ? shelf : [null, null, null]).map((r, i, all) => {
          const row = i < 3 ? 0 : 1;
          const n = row ? all.length - 3 : Math.min(3, all.length);
          const at: V3 = [((i % 3) - (n - 1) / 2) * 2.6, row ? 3.85 : 2.05, row ? -0.5 : 0.1];
          return (
            <group key={r?.id ?? i} position={at}>
              {r ? (
                <>
                  <Box at={[0, 0, -0.04]} size={[1.9, 1.52, 0.06]} color={GOLD} glow />
                  <Box at={[0, 0, 0]} size={[1.8, 1.42, 0.1]} color="#FFFFFF" />
                  <group scale={1.18}>
                    {r.photo && <Photo src={r.photo} />}
                    <Sign text={r.title} width={1.4} height={0.22} size={0.8} position={[0, r.photo ? -0.46 : 0.12, 0.07]} />
                    {!r.photo && <Sign text={`${r.points.toLocaleString("en-US")} points`} width={1.3} height={0.26} size={0.7} position={[0, -0.22, 0.07]} />}
                  </group>
                </>
              ) : (
                <Spin at={[0, 0, 0]} speed={0.5} bob={0.08}>
                  <Box at={[0, 0, 0]} size={[0.9, 0.9, 0.9]} color={["#FF6B4A", "#19C3A6", "#6F9BFF"][i]} />
                  <Box at={[0, 0, 0]} size={[0.18, 0.92, 0.92]} color="#FFF6DC" />
                  <Box at={[0, 0, 0]} size={[0.92, 0.92, 0.18]} color="#FFF6DC" />
                </Spin>
              )}
            </group>
          );
        })}
      </group>

      {/* The stage in the middle, under rings of light. */}
      <Model at={[0, 0.62, 0]} look={{ skin: 3, hair: 1, top: 7, bottom: 5, shoes: 2, extra: 6 }} />
      <Beam at={[0, 0.6, 0]} r={2.1} h={7.6} power={0.3} />
      <group position={[0, 9.2, 0]}>
        <Halo r={2.6} />
      </group>
      <Doorway at={[0, 0, D + 0.8]} turn={Math.PI} />
    </Hall>
  );
}
/** One extra on a display head. The full set is drawn on the character. */
function Extra({ n }: { n: number }) {
  const gold = <meshLambertMaterial color="#FFC93C" emissive="#5A3C00" />;
  return (
    <group position={[0, 1.83, 0]}>
      {n === 1 && [-0.1, 0.1].map((x) => <mesh key={x} position={[x, 0, 0.26]}><torusGeometry args={[0.075, 0.016, 8, 20]} />{gold}</mesh>)}
      {n === 2 && <><mesh><torusGeometry args={[0.31, 0.03, 8, 24, Math.PI]} /><meshLambertMaterial color="#0F1E45" /></mesh>{[-0.3, 0.3].map((x) => <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.12, 0.12, 0.1, 16]} /><meshLambertMaterial color="#FF6B4A" /></mesh>)}</>}
      {n === 6 && [-0.105, 0.105].map((x) => <Box key={x} at={[x, 0, 0.25]} size={[0.17, 0.12, 0.05]} color="#10131F" />)}
      {n === 4 && <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2 - 0.15, 0, 0]}><torusGeometry args={[0.24, 0.035, 10, 32]} /><meshBasicMaterial color="#FFE68A" toneMapped={false} /></mesh>}
      {n === 7 && <mesh position={[0, -0.24, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.18, 0.075, 10, 24]} /><meshLambertMaterial color="#E2432F" /></mesh>}
    </group>
  );
}
