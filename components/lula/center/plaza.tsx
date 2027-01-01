"use client";

// Outside: the plaza in the middle of Eastbank, and the four big places on it. The
// streets around it are in district.tsx.

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { health } from "@/lib/lula/planet";
import { useLula } from "@/lib/lula/progress";
import { HUBS } from "@/lib/lula/district";
import { BENCHES, RACES } from "@/lib/lula/world";
import { GOLD, TEAL } from "@/components/lula/city-kit";
import { Planet } from "@/components/lula/planet/planet";
import { Sign } from "@/components/lula/sign";
import { type V3 } from "./build";
import { District, type Yard } from "./district";

/** The middle of the plaza: your own planet, just as it's doing today. */
function Fountain() {
  const { land, points, credits, learned } = useLula();
  const [now] = useState(() => Date.now());
  return (
    <group>
      <group position={[0, 3.9, 0]} scale={1.75}>
        <Planet seed={land} points={points} credits={credits} health={health(learned, now)} sun={[-18, 26, 14]} />
      </group>
    </group>
  );
}

const PEARL = "#FBF3E8";
const NAVY = "#16264F";
const at = (y: Yard, id: keyof typeof HUBS, turn: number) => {
  const b = HUBS[id];
  // Where the front door is: 24 meters from the fountain.
  const [x, z] = [Math.sign(b.x) * (b.x ? 24 : 0), Math.sign(b.z) * (b.z ? 24 : 0)];
  return y.stand(x, z, turn);
};
/** A doorway of light, with a ring of it around you as you go in. */
function door(y: Yard, light: string, trim: string) {
  y.put("slab", [0, 2.5, -0.1], [8, 5, 1.2], PEARL);
  y.put("glow", [0, 2.25, 0.52], [5.8, 4.4, 0.06], light);
  for (const x of [-1.45, 0, 1.45]) y.put("box", [x, 2.25, 0.58], [0.08, 4.4, 0.05], NAVY);
  for (const x of [-3.3, 3.3]) y.put("glow", [x, 2.4, 0.54], [0.18, 4.5, 0.08], trim);
  y.put("slab", [0, 5.05, 1], [9.2, 0.4, 3.4], PEARL);
  y.put("glow", [0, 4.84, 2.5], [7.8, 0.08, 0.12], trim);
}
/** Glass and decks with soft corners: the body all four share. Front at z = 0, going back. */
function body(y: Yard, w: number, d: number, h: number, floors: number, deck: string, lines: string) {
  const tall = h / floors;
  for (let i = 0; i < floors; i++) {
    y.put("curve", [0, tall * (i + 0.5), -d / 2], [w - 1.2, tall, d - 1.2], ["#FFFFFF", "#FFEFD8", "#DDF4FF"][i % 3]);
    y.put("slab", [0, tall * (i + 1) - 0.5, -d / 2], [w, 1, d], deck);
    y.put("slab", [0, tall * (i + 1) - 1.04, -d / 2], [w - 0.3, 0.12, d - 0.3], lines);
  }
}
/** The four big places. */
function hubs(y: Yard) {
  /* The theater: a shell of fins that opens like a curtain */
  at(y, "theater", 0);
  body(y, 32, 20, 13, 3, "#8E2A4C", GOLD);
  for (let i = -10; i <= 10; i++) {
    const k = Math.abs(i) / 10;
    if (Math.abs(i) < 5) continue;
    const h = 8.5 + k * 6.5;
    y.put("slab", [i * 1.52, h / 2, 0.1 + (1 - k) * 0.9], [0.42, h, 1.7], i % 2 ? "#C23B63" : "#FFD98A", [0, i * 0.045, 0]);
  }
  door(y, "#FFD98A", GOLD);
  y.put("slab", [0, 9.4, 0.5], [12.4, 5.2, 0.9], NAVY);
  for (const h of [6.95, 11.85]) y.put("glow", [0, h, 0.98], [11, 0.12, 0.08], GOLD);
  for (let i = 0; i < 4; i++) y.put("dome", [-11 + i * 7.3, 13, -10], [2.8, 2.2, 2.8]);

  /* The arcade: a dark drum wrapped in lines of light */
  at(y, "arcade", -Math.PI / 2);
  y.put("slab", [0, 5.2, -10], [27, 10.4, 19.4], "#1E2F6B");
  y.put("slab", [0, 10.7, -10], [28, 0.7, 20], PEARL);
  for (let i = 0; i < 6; i++) y.put("slab", [0, 1.4 + i * 1.6, -10], [27.2 + (i % 2) * 0.1, 0.14, 19.6], ["#5CF2E0", "#FFC93C", "#FF6B4A"][i % 3]);
  for (const s of [-1, 1])
    for (let i = 0; i < 24; i++) {
      // Little blocks of light, falling into place.
      const [c, r] = [i % 6, Math.floor(i / 6)];
      if ((c * 7 + r * 5 + (s > 0 ? 2 : 0)) % 4 === 0) continue;
      y.put("slab", [s * 9 + (c - 2.5) * 1.1, 2.1 + r * 1.25, -0.22], [0.86, 0.96, 0.24], ["#5CF2E0", "#FFC93C", "#FF6B4A", "#8E7BFF"][(c + r * 3) % 4]);
    }
  door(y, "#8FF5E2", TEAL);
  y.put("slab", [0, 8.1, 0], [15, 3, 0.8], NAVY);
  for (const h of [6.75, 9.45]) y.put("glow", [0, h, 0.42], [13.6, 0.1, 0.08], TEAL);

  // Up top: a garden, and rings of light around a play-anything dome.
  y.put("dome", [0, 11, -10], [5.4, 3.6, 5.4]);
  y.put("slab", [0, 11.05, -10], [24, 0.1, 16], "#7FAF62");
  for (const [r, h] of [[5.6, 11.4], [4.6, 13.2]] as const) y.put("hoop", [0, h, -10], [r, r, 3], TEAL, [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) (y.tree(s * 10, 11, -4 - i * 5.5, 1, i % 2 ? "#9A74E0" : undefined), y.bush(s * 7.4, 11, -5 - i * 5, 0.9));

  /* The mall: a glass street with a roof you can see the trees through */
  at(y, "mall", Math.PI);
  body(y, 36, 32, 12, 3, PEARL, TEAL);
  y.put("vault", [0, 12, -16], [8.2, 5.2, 30.5]);
  for (let z = -1; z > -32; z -= 3) y.put("hoop", [0, 12, z], [8.2, 5.2, 7], PEARL);
  for (let z = -5; z > -28; z -= 5.4) for (const s of [-1, 1]) (y.tree(s * 3.1, 12, z, 1.05, s > 0 ? "#C9A6F0" : undefined), y.bush(s * 5.6, 12, z + 2, 0.9));
  for (const s of [-1, 1]) {
    // Windows two floors tall, with something turning slowly in each: see Windows.
    y.put("slab", [s * 11.4, 4, 0.1], [10.2, 7.4, 1.2], NAVY);
    y.put("glow", [s * 11.4, 4, 0.72], [9, 6.4, 0.05], "#E6FFFB");
    for (const h of [0.9, 7.1]) y.put("glow", [s * 11.4, h, 0.76], [9.2, 0.1, 0.05], TEAL);
    y.panels(s * 13.5 - 2.4, 12, -8, 3);
    for (let i = 0; i < 6; i++) y.bush(s * (12 + (i % 3) * 2.2), 12, -14 - Math.floor(i / 3) * 7, 1.3);
  }
  // The big arch over the door.
  for (const [r, c] of [[8.4, PEARL], [7.7, TEAL], [9, PEARL]] as const) y.put("hoop", [0, 5.2, 1.1], [r, r * 0.86, r === 7.7 ? 2.4 : 9], c);
  door(y, "#FFFFFF", TEAL);
  y.put("slab", [0, 8.4, 0.9], [13.4, 2.9, 0.7], NAVY);

  /* The museum: a round hall under a dome, with a ring of light around it */
  at(y, "museum", Math.PI / 2);
  body(y, 28, 22, 9, 2, PEARL, "#BFA8FF");
  y.put("lip", [0, 5.2, -10], [7.4, 10.4, 7.4], PEARL);
  y.put("dome", [0, 10.4, -10], [6.8, 3.6, 6.8]);
  y.put("hoop", [0, 11, -10], [8.6, 8.6, 5], "#BFA8FF", [Math.PI / 2 - 0.12, 0, 0]);
  for (let i = 0; i < 9; i++) {
    if (Math.abs(i - 4) < 2) continue;
    y.put("slab", [(i - 4) * 3.1, 4.1, 1.5], [0.7, 8.2, 1], "#FFFFFF", [0, 0, (i - 4) * -0.03]);
  }
  y.put("slab", [0, 8.35, 0.9], [27.6, 0.6, 3.2], PEARL);
  door(y, "#FFE9C4", "#BFA8FF");
  y.put("slab", [0, 6.7, 0.7], [9.4, 1.9, 0.6], NAVY);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) y.bush(s * (9 + i * 2.4), 9, -4 - i * 3, 1.1);

  /* The plaza itself */
  y.stand();
  for (const [r, h, c] of [[3.5, 0.24, PEARL], [3.15, 0.5, "#E8DDF2"]] as const) y.put("lip", [0, h, 0], [r, h * 2, r], c);
  y.put("lip", [0, 0.3, 0], [3.56, 0.1, 3.56], TEAL);
  for (const [x, z, r] of BENCHES) {
    y.stand(x, z, r);
    y.put("slab", [0, 0.48, 0], [2.8, 0.16, 0.85], PEARL);
    y.put("slab", [0, 0.36, 0], [2.6, 0.08, 0.7], TEAL);
    y.put("slab", [0, 0.18, 0], [1.5, 0.34, 0.5], NAVY);
  }
  y.stand();
  // Lines of light from the fountain to each door, and lawns in the corners.
  for (let k = 0; k < 4; k++) {
    y.stand(0, 0, (k * Math.PI) / 2);
    for (let z = 6; z < 21; z += 1.5) y.put("glow", [0, 0.03, z], [0.2, 0.03, 0.9], GOLD);
    for (const x of [-32, 32]) y.put("slab", [x, 0.03, 32], [13, 0.12, 13], "#79AD5A");
  }
  y.stand();
}

/** Rings on the plaza floor, and names on the buildings. */
function Plate() {
  return (
    <>
      {[[8.6, 9.1, GOLD], [14.6, 14.8, TEAL], [21.6, 22.3, "#FBF3E8"]].map(([a, b, c]) => (
        <mesh key={a} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[a as number, b as number, 96]} />
          <meshBasicMaterial color={c as string} toneMapped={false} />
        </mesh>
      ))}
      <group position={[0, 0, -24]}>
        <Sign text="THEATER" width={11.6} height={3} color="#FFC93C" size={0.86} position={[0, 10, 0.98]} />
        <Sign text="Four screens, always on" width={9} height={0.9} color="#FFFFFF" size={0.72} position={[0, 7.9, 0.98]} />
      </group>
      <group position={[24, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <Sign text="LULA ARCADE" width={13.4} height={2.4} color="#FFFFFF" size={0.94} position={[0, 8.1, 0.44]} />
      </group>
      <group position={[0, 0, 24]} rotation={[0, Math.PI, 0]}>
        <Sign text="THE MALL" width={12} height={1.9} color="#FFFFFF" size={0.92} position={[0, 8.8, 1.28]} />
        <Sign text="and the Reward Center" width={9} height={0.8} color="#5CF2E0" size={0.8} position={[0, 7.5, 1.28]} />
      </group>
      <group position={[-24, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <Sign text="MUSEUM" width={8.4} height={1.6} color="#FFFFFF" size={0.92} position={[0, 6.7, 1.03]} />
      </group>
    </>
  );
}

/** In the mall's front windows: a shoe and headphones as big as a car, turning slowly. */
function Windows() {
  const all = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    all.current!.children.forEach((g, i) => {
      g.rotation.y = t * 0.5 + i * 2;
      g.position.y = 4 + Math.sin(t * 0.9 + i) * 0.18;
    });
  });
  const part = (p: V3, s: V3, c: string, r: V3 = [0, 0, 0]) => (
    <mesh position={p} scale={s} rotation={r}>
      <sphereGeometry args={[1, 20, 14]} />
      <meshLambertMaterial color={c} />
    </mesh>
  );
  return (
    <group ref={all}>
      <group position={[11.4, 4, 22.4]}>
        {part([0, -0.7, 0], [2, 0.34, 0.8], "#FFFFFF")}
        {part([0.45, -0.15, 0], [1.45, 0.62, 0.7], "#FF6B4A")}
        {part([-0.85, 0.45, 0], [0.8, 1, 0.62], "#24365C")}
        {part([-0.2, 0.2, 0], [0.95, 0.3, 0.74], "#FFC93C", [0, 0, -0.5])}
      </group>
      <group position={[-11.4, 4, 22.4]}>
        <mesh position={[0, 0.1, 0]}>
          <torusGeometry args={[1.5, 0.2, 14, 40, Math.PI]} />
          <meshLambertMaterial color="#6F4FD6" />
        </mesh>
        {part([-1.5, -0.35, 0], [0.42, 0.85, 0.72], "#24365C")}
        {part([1.5, -0.35, 0], [0.42, 0.85, 0.72], "#24365C")}
        {part([-1.78, -0.35, 0], [0.24, 0.6, 0.5], "#FFC93C")}
        {part([1.78, -0.35, 0], [0.24, 0.6, 0.5], "#FFC93C")}
      </group>
    </group>
  );
}

/** Where races start. The gate stands in the open, and its arrows point the way in. */
function Gate({ spot, turn, text, color }: { spot: [number, number]; turn: number; text: string; color: string }) {
  const chase = useRef<THREE.Group>(null);
  useFrame(({ clock }) => chase.current!.children.forEach((c, i) => c.scale.setScalar(0.8 + 0.3 * Math.max(0, Math.sin(clock.elapsedTime * 4 - Math.floor(i / 2) * 0.9)))));
  return (
    <group position={[spot[0], 0, spot[1]]} rotation={[0, turn, 0]}>
      <mesh position={[0, 0.4, 0]}>
        <torusGeometry args={[2.9, 0.26, 12, 48, Math.PI]} />
        <meshLambertMaterial color="#FBF3E8" />
      </mesh>
      <mesh position={[0, 0.4, 0.16]}>
        <torusGeometry args={[2.72, 0.07, 8, 48, Math.PI]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <Sign text={text} width={4.6} height={0.95} color="#FFFFFF" background="#16264F" size={0.68} position={[0, 3.7, 0.36]} />
      <group ref={chase}>
        {[0, 1, 2].flatMap((k) => [-1, 1].map((d) => (
          <mesh key={`${k}${d}`} position={[d * 0.42, 0.04, 1.2 - k * 0.9]} rotation={[0, d * -0.65, 0]}>
            <boxGeometry args={[1.1, 0.03, 0.24]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
        )))}
      </group>
    </group>
  );
}

export const Sky = ({ top = [0.09, 0.15, 0.4] }: { top?: V3 }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        vertexShader: "varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec3 p; void main(){float h=clamp(normalize(p).y*1.7+.06,0.,1.);vec3 a=vec3(1.,.56,.36),b=vec3(.55,.33,.62),c=vec3(${top.map((v) => v.toFixed(3)).join(",")});vec3 k=h<.3?mix(a,b,h/.3):mix(b,c,(h-.3)/.7);gl_FragColor=vec4(k,1.);}`,
      }),
    [top]
  );
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <mesh material={mat}>
      <sphereGeometry args={[180, 32, 20]} />
    </mesh>
  );
};

/** Everything that's always there, whether you're walking or racing. */
export function Town() {
  return (
    <>
      <District extra={hubs} />
      <Fountain />
      <Plate />
      <Windows />
    </>
  );
}
export function Plaza() {
  return (
    <>
      <Town />
      {RACES.map((r) => (
        <Gate key={r.id} spot={[r.x, r.z]} turn={r.face + Math.PI} text={r.name.toUpperCase()} color={r.color} />
      ))}
    </>
  );
}
