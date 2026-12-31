"use client";

// The museum: a planet growing up in the middle, the Makers on one side, art made
// from math on the other, and a row of things people used back in the 2020s.

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { GOLD, TEAL } from "@/components/lula/city-kit";
import { Sign } from "@/components/lula/sign";
import { ART } from "@/lib/lula/art";
import { BEFORE, EXHIBITS, GROW, type Exhibit } from "@/lib/lula/museum";
import { ART_WALL, BEFORE_AT, MAKER_WALL, PLANS, type Hang } from "@/lib/lula/world";
import { Box, Doorway, type V3 } from "./build";
import type { Yard } from "./district";
import { Beam, Built, greens, Hall, NAVY, PEARL, Planet, shell, Shine, Spin, STAGES } from "./hall";

const { w: W, d: D } = PLANS.museum;
const LILAC = "#BFA8FF";

/** An empty texture still needs cleaning up. */
function useMade(make: () => THREE.Texture, on: unknown[]) {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the caller lists what it draws from
  const t = useMemo(make, on);
  useEffect(() => () => t.dispose(), [t]);
  return t;
}
function Picture({ src }: { src: string }) {
  const t = useTexture(src, (x) => void (x.colorSpace = THREE.SRGBColorSpace));
  const img = t.image as HTMLImageElement;
  const k = Math.min(2.2 / img.width, 1.95 / img.height);
  return (
    <mesh position={[0, 0.3, 0.02]}>
      <planeGeometry args={[img.width * k, img.height * k]} />
      <meshBasicMaterial map={t} transparent toneMapped={false} />
    </mesh>
  );
}
const Hung = ({ h, glow, children }: { h: Hang; glow: string; children: React.ReactNode }) => (
  <group position={[h.x, 2.95, h.z]} rotation={[0, h.turn, 0]} scale={1.18}>
    {/* Held off the wall, with light behind. */}
    <Box at={[0, 0, -0.18]} size={[3.02, 3.66, 0.04]} color={glow} glow />
    {children}
  </group>
);
function MakerFrame({ e, h }: { e: Exhibit; h: Hang }) {
  return (
    <Hung h={h} glow={e.color}>
      <Box at={[0, 0, -0.06]} size={[2.75, 3.4, 0.1]} color="#0F1E45" />
      <mesh>
        <planeGeometry args={[2.5, 3.15]} />
        <meshBasicMaterial color={e.color} toneMapped={false} />
      </mesh>
      {e.image ? (
        <Suspense fallback={null}>
          <Picture src={e.image} />
        </Suspense>
      ) : (
        <Sign text={e.year} width={2.3} height={1.3} size={0.8} position={[0, 0.35, 0.02]} />
      )}
      <Sign text={e.name} width={2.3} height={0.42} size={0.7} position={[0, -1.25, 0.02]} />
    </Hung>
  );
}
function ArtFrame({ i, h }: { i: number; h: Hang }) {
  const p = ART[i];
  const map = useMade(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    p.draw(c.getContext("2d")!, 512, p.knob.start);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [p]);
  return (
    <Hung h={h} glow="#BFA8FF">
      <Box at={[0, 0.15, -0.06]} size={[2.86, 2.86, 0.12]} color="#FFC93C" />
      <mesh position={[0, 0.15, 0.012]}>
        <planeGeometry args={[2.6, 2.6]} />
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
      <Sign text={p.title} width={2.6} height={0.34} background="#FFFFFF" size={0.66} position={[0, -1.56, 0.02]} />
    </Hung>
  );
}

function hall(y: Yard) {
  shell(y, W, D, 11, "#E9E2F2", LILAC);
  // Two walls with a wide way through each, under a lit arch.
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      y.put("slab", [s * 11, 3.3, k * 10.6], [0.9, 6.6, 9], "#F6F0F8");
      y.put("glow", [s * 11, 3.3, k * 6.06], [0.3, 6.2, 0.06], LILAC);
    }
    y.put("slab", [s * 11, 6, 0], [0.9, 1.4, 12.4], NAVY);
    greens(y, s * 19, 0, 1.7, s < 0 ? undefined : "#B493F0");
    for (const k of [-1, 1]) y.put("slab", [s * 19 + k * 3.4, 0.5, 0], [0.9, 0.26, 2.8], s < 0 ? "#FF8A5C" : LILAC), y.put("box", [s * 19 + k * 3.4, 0.2, 0], [0.2, 0.4, 2], NAVY);
  }
  /* Under the planet */
  y.put("lip", [0, 0.2, 0], [3.4, 0.4, 3.4], PEARL);
  y.put("lip", [0, 0.5, 0], [2.7, 0.3, 2.7], NAVY);
  y.put("hoop", [0, 0.42, 0], [3.4, 3.4, 2], TEAL, [Math.PI / 2, 0, 0]);
  y.put("hoop", [0, 0.68, 0], [2.2, 2.2, 2.4], GOLD, [Math.PI / 2, 0, 0]);
  /* Things from before, each under glass */
  y.put("box", [0, 3.2, -D + 0.5], [19, 5.4, 0.3], NAVY);
  y.put("glow", [0, 2.45, -D + 0.68], [18.2, 3.5, 0.04], "#FFEFD2");
  for (const h of [0.68, 4.22]) y.put("glow", [0, h, -D + 0.72], [18.4, 0.07, 0.06], GOLD);
  for (const { x, z } of BEFORE_AT) {
    y.put("lip", [x, 0.55, z], [1.25, 1.1, 1.25], PEARL);
    y.put("hoop", [x, 1.1, z], [1.25, 1.25, 1.6], GOLD, [Math.PI / 2, 0, 0]);
    y.put("dome", [x, 1.12, z], [1.18, 2.3, 1.18]);
  }
}

/* Phone, controller, laptop, router, server */
const OLD: ((y: Yard) => void)[] = [
  (y) => {
    y.put("slab", [0, 0, 0], [0.52, 0.08, 1.04], "#23283A", [Math.PI / 2, 0, 0]);
    y.put("glow", [0, 0, 0.045], [0.45, 0.94, 0.01], "#7FB4FF");
    for (let i = 0; i < 12; i++) y.put("glow", [((i % 3) - 1) * 0.13, 0.32 - Math.floor(i / 3) * 0.15, 0.053], [0.09, 0.09, 0.01], ["#FFC93C", "#FF6B4A", "#19C3A6", "#FFFFFF"][(i * 5) % 4]);
    y.put("slab", [-0.13, 0.36, -0.05], [0.2, 0.04, 0.24], "#3A4159", [Math.PI / 2, 0, 0]);
    for (const h of [0.42, 0.3]) y.put("ball", [-0.13, h, -0.07], [0.045, 0.045, 0.03], "#0B0E18");
  },
  (y) => {
    y.put("slab", [0, 0, 0], [0.8, 0.24, 0.42], "#F3F5FA");
    for (const s of [-1, 1]) {
      y.put("ball", [s * 0.42, -0.06, 0.12], [0.18, 0.15, 0.32], "#F3F5FA", [0, s * 0.35, 0]);
      y.put("trunk", [s * 0.17, 0.16, 0.12], [0.075, 0.1, 0.075], "#23283A");
      y.put("trunk", [s * 0.17, 0.2, 0.12], [0.1, 0.03, 0.1], "#3A4159");
    }
    ["#19C3A6", "#FF6B4A", "#5AA9FF", "#FFC93C"].forEach((c, i) => y.put("ball", [0.36 + Math.cos(i * 1.57) * 0.08, 0.13, -0.04 + Math.sin(i * 1.57) * 0.08], [0.036, 0.03, 0.036], c));
    y.put("box", [-0.36, 0.13, -0.04], [0.2, 0.03, 0.065], "#23283A");
    y.put("box", [-0.36, 0.13, -0.04], [0.065, 0.03, 0.2], "#23283A");
  },
  (y) => {
    y.put("slab", [0, -0.28, 0.2], [1.15, 0.05, 0.78], "#B9C1D6");
    for (let r = 0; r < 4; r++) for (let c = 0; c < 11; c++) y.put("box", [(c - 5) * 0.093, -0.248, 0.02 + r * 0.095], [0.078, 0.02, 0.078], "#2A3047");
    y.put("slab", [0, -0.25, 0.47], [0.36, 0.01, 0.18], "#A3ACC4");
    y.put("box", [0, 0.12, -0.3], [1.15, 0.76, 0.04], "#B9C1D6", [-0.22, 0, 0]);
    y.put("glow", [0, 0.125, -0.274], [1.06, 0.66, 0.012], "#DFF4FF", [-0.22, 0, 0]);
    for (let i = 0; i < 5; i++) y.put("glow", [-0.2 + (i % 2) * 0.08, 0.32 - i * 0.1, -0.222 - i * 0.0221], [0.5 - (i % 3) * 0.12, 0.035, 0.012], ["#6F4FD6", "#19A78E", "#FF6B4A"][i % 3], [-0.22, 0, 0]);
  },
  (y) => {
    y.put("slab", [0, -0.15, 0], [0.95, 0.16, 0.6], "#23283A");
    for (const x of [-0.38, -0.13, 0.13, 0.38]) y.put("slab", [x, 0.22, -0.26], [0.07, 0.68, 0.05], "#23283A", [-0.12, 0, x * -0.4]);
    for (let i = 0; i < 6; i++) y.put("glow", [-0.25 + i * 0.1, -0.14, 0.302], [0.035, 0.035, 0.01], i === 4 ? "#FFC93C" : "#5CF2E0");
  },
  (y) => {
    y.put("box", [0, 0.1, 0], [0.8, 1.3, 0.62], "#1A2036");
    for (let i = 0; i < 7; i++) {
      y.put("box", [0, 0.62 - i * 0.175, 0.32], [0.72, 0.145, 0.03], "#36405F");
      for (let k = 0; k < 5; k++) y.put("glow", [0.08 + k * 0.055, 0.62 - i * 0.175, 0.338], [0.028, 0.028, 0.01], (i * 3 + k) % 4 ? "#5CF2E0" : "#FFC93C");
      y.put("box", [-0.17, 0.62 - i * 0.175, 0.338], [0.3, 0.06, 0.01], "#0D1120");
    }
  },
];

/** Says what the planet is doing right now. */
function Growing() {
  const [k, setK] = useState(0);
  const was = useRef(0);
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock, camera }) => {
    const n = Math.min(GROW.length - 1, Math.floor(((clock.elapsedTime % STAGES) / STAGES) * GROW.length));
    if (n !== was.current) setK((was.current = n));
    g.current!.rotation.y = Math.atan2(camera.position.x, camera.position.z);
  });
  return (
    <group ref={g} position={[0, 0, 0]}>
      <Sign text={GROW[k]} width={6.6} height={0.62} color="#FFFFFF" background="#1B2A48" size={0.62} position={[0, 1.5, 3]} />
    </group>
  );
}
const PATHS: [number, number][] = [[0, D - 1], [-19, 0], [19, 0], [0, -D + 5.4]];
const FRAMES: V3[] = [[-10.5, 6, 0], [10.5, 6, 0]];
export function MuseumRoom() {
  return (
    <Hall>
      <Shine w={W + 1} d={D + 1} paths={PATHS} stone="#E8DDEA" light="#A98BFF" roof={11} />
      <Built make={hall} />
      <Planet at={[0, 5.3, 0]} r={2.5} />
      <Beam at={[0, 0.7, 0]} r={2.1} h={3} power={0.45} />
      <Growing />
      <Sign text="THE MAKERS" width={7} height={1} color="#FFFFFF" size={0.86} position={FRAMES[0]} rotation={[0, Math.PI / 2, 0]} />
      <Sign text="ART FROM MATH" width={8} height={1} color="#FFFFFF" size={0.86} position={FRAMES[1]} rotation={[0, -Math.PI / 2, 0]} />
      <Sign text="THINGS FROM BEFORE" width={11} height={1} color={GOLD} size={0.86} position={[0, 5, -D + 0.68]} />
      {BEFORE.map((b, i) => (
        <group key={b.id} position={[BEFORE_AT[i].x, 0, BEFORE_AT[i].z]}>
          <Spin at={[0, 2.2, 0]} speed={0.45} bob={0.04}>
            <group scale={1.55}>
              <Built make={OLD[i]} />
            </group>
          </Spin>
          <Sign text={b.name} width={1.9} height={0.36} color="#FFFFFF" background="#1B2A48" size={0.62} position={[0, 0.62, 1.27]} />
        </group>
      ))}
      {EXHIBITS.map((e, i) => (
        <MakerFrame key={e.id} e={e} h={MAKER_WALL[i]} />
      ))}
      {ART.map((p, i) => (
        <ArtFrame key={p.id} i={i} h={ART_WALL[i]} />
      ))}
      <Sculpture at={[19, 5.6, 0]} color="#FF6B4A" turn={0.35}>
        <torusKnotGeometry args={[0.85, 0.24, 160, 20, 2, 3]} />
      </Sculpture>
      <Sculpture at={[-19, 5.6, 0]} color={GOLD} turn={-0.3}>
        <torusKnotGeometry args={[0.85, 0.17, 180, 16, 5, 3]} />
      </Sculpture>
      <Doorway at={[0, 0, D + 0.8]} turn={Math.PI} />
    </Hall>
  );
}
/** Hung in the air over each wing. */
function Sculpture({ at, color, turn, children }: { at: V3; color: string; turn: number; children: React.ReactNode }) {
  return (
    <Spin at={at} speed={turn} bob={0.15}>
      <mesh>
        {children}
        <meshStandardMaterial color={color} metalness={0.3} roughness={0.3} />
      </mesh>
    </Spin>
  );
}
