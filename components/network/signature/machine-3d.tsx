"use client";

// The machine a Tech Ready Youth member builds: a small rover-satellite, an
// explorer that gains one part per finished chapter. Parts not earned yet
// show as a faint outline, so members can see what's coming. Point at (or
// tap) a part to see its name and the chapter it comes from.
//
// It's drawn to read at about 200 px: chunky silhouettes, a few lit details
// (the core, the lens, the vault seam, the thruster throats) and plain
// surfaces everywhere else.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Stage3D, type SceneLabel } from "@/components/network/scenes/stage-3d";
import { M, glow } from "@/components/network/scenes/kit";
import type { ScenePalette } from "@/components/network/scenes/theme";
import { MACHINE_PARTS, type MachinePart } from "@/lib/network/game";

type V3 = [number, number, number];

/** Where each part's label sits, in the craft's own space. */
const ANCHOR: Record<MachinePart, V3> = {
  core: [0, 1.12, -0.12],
  chassis: [0, 0.62, 0.62],
  dish: [-0.4, 1.36, -0.32],
  vault: [0.62, 0.98, -0.12],
  mind: [0, 1.08, 0.36],
  arm: [-0.72, 0.98, 0.3],
  thrusters: [0, 0.62, -0.78],
};

/** How far above its place a newly unlocked part starts its drop. */
const DROP_HEIGHT = 1.2;

function setCursor(on: boolean) {
  document.body.style.cursor = on ? "pointer" : "";
}

export default function Machine3D({
  parts,
  highlight,
  palette,
  accent,
  reducedMotion,
  earnedIn,
}: {
  parts: Set<MachinePart>;
  highlight?: MachinePart;
  palette: ScenePalette;
  accent: string;
  reducedMotion: boolean;
  /** The chapter title each part comes from, for the hover label. Optional. */
  earnedIn?: Partial<Record<MachinePart, string>>;
}) {
  const [hovered, setHovered] = useState<MachinePart | null>(null);
  // Never leave the pointer cursor behind when the view goes away.
  useEffect(() => () => setCursor(false), []);

  const labels: SceneLabel[] = [];
  if (hovered) {
    const name = MACHINE_PARTS.find((p) => p.id === hovered)?.label ?? hovered;
    const chapter = earnedIn?.[hovered];
    const built = parts.has(hovered);
    labels.push({
      id: `part-${hovered}`,
      position: ANCHOR[hovered],
      content: (
        <span
          className="block whitespace-nowrap rounded px-2 py-1 text-center leading-tight"
          style={{ background: "rgba(0,0,0,0.72)", border: `1px solid ${built ? palette.signal : palette.line}` }}
        >
          <span className="block text-[12px] font-semibold" style={{ color: palette.text }}>
            {name}
          </span>
          {chapter && (
            <span className="block text-[11px]" style={{ color: palette.muted }}>
              Earned in: {chapter}
            </span>
          )}
          {!built && (
            <span className="block text-[11px]" style={{ color: palette.muted }}>
              Not built yet
            </span>
          )}
        </span>
      ),
    });
  }

  return (
    <Stage3D
      palette={palette}
      label={`Your machine, ${parts.size} of ${MACHINE_PARTS.length} parts built`}
      camera={[2.5, 1.9, 3.4]}
      target={[0, 0.6, 0]}
      fov={36}
      minDistance={2.6}
      maxDistance={9}
      autoRotate={!reducedMotion && !hovered}
      labels={labels}
      onMiss={() => setHovered(null)}
      shadow={{ y: 0, size: 8, opacity: 0.55 }}
    >
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[2.2, 48]} />
        <meshStandardMaterial color={palette.panel} roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <ringGeometry args={[2.05, 2.1, 64]} />
        <meshBasicMaterial color={palette.signal} transparent opacity={0.5} toneMapped={false} />
      </mesh>
      <Craft parts={parts} highlight={highlight} hovered={hovered} onHover={setHovered} palette={palette} accent={accent} reducedMotion={reducedMotion} />
    </Stage3D>
  );
}

/* ----------------------------------------------------------------------------
 * One part: dropping in when it's new, a ghost until it's earned
 * ------------------------------------------------------------------------- */

interface PartShared {
  parts: Set<MachinePart>;
  highlight?: MachinePart;
  hovered: MachinePart | null;
  onHover: (id: MachinePart | null) => void;
  palette: ScenePalette;
  reducedMotion: boolean;
}

function Part({ id, parts, highlight, hovered, onHover, palette, reducedMotion, children }: PartShared & { id: MachinePart; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const lift = useRef<THREE.Group>(null);
  const earned = parts.has(id);
  // The newly unlocked part drops into place. With reduced motion it's simply there.
  const dropping = earned && highlight === id && !reducedMotion;
  // The drop owns the height: the part is lifted once when the drop starts,
  // never through a position prop that a re-render could apply again mid-fall.
  useLayoutEffect(() => {
    if (ref.current) ref.current.position.y = dropping ? DROP_HEIGHT : 0;
  }, [dropping]);
  const hot = hovered === id;
  useFrame((_, d) => {
    const g = ref.current;
    if (g && dropping && g.position.y !== 0) {
      // A long first frame (the stage is still warming up) shouldn't swallow the whole drop.
      const y = g.position.y * (1 - Math.min(d, 0.05) * 4);
      g.position.y = y < 0.001 ? 0 : y;
    }
    // The part under the pointer lifts a touch, so it's clear which one the label means.
    const l = lift.current;
    if (l) {
      const goal = hot ? 0.035 : 0;
      l.position.y = reducedMotion ? goal : l.position.y + (goal - l.position.y) * Math.min(1, d * 12);
    }
  });
  return (
    <group
      ref={ref}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        onHover(id);
        setCursor(true);
      }}
      onPointerOut={() => {
        onHover(null);
        setCursor(false);
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        // On a touch screen there's no hover: a tap shows the label instead.
        if (e.delta > 6) return;
        e.stopPropagation();
        onHover(hot ? null : id);
      }}
    >
      <group ref={lift}>
        {/* Until it's earned, a ghost of the part: wireframe outline only */}
        {earned ? children : <Ghost color={hot ? palette.text : palette.signal}>{children}</Ghost>}
      </group>
    </group>
  );
}

/** Renders its children as a faint hologram in the stage's signal color: a part still to earn. */
function Ghost({ color, children }: { color: string; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const material = useMemo(() => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false }), [color]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(() => {
    ref.current?.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh && mesh.material !== material) mesh.material = material;
    });
  });
  return <group ref={ref}>{children}</group>;
}

/* ----------------------------------------------------------------------------
 * The craft
 * ------------------------------------------------------------------------- */

/** A parabolic profile for a lathe, opening toward +y. */
function bowl(radius: number, depth: number, steps = 10): THREE.Vector2[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const r = (i / steps) * radius;
    return new THREE.Vector2(r, (r * r * depth) / (radius * radius));
  });
}

function Craft({
  parts,
  highlight,
  hovered,
  onHover,
  palette,
  accent,
  reducedMotion,
}: PartShared & { accent: string }) {
  const coreRod = useRef<THREE.Mesh>(null);
  const dish = useRef<THREE.Group>(null);
  const rings = useRef<THREE.Group>(null);
  const plumes = useRef<(THREE.Mesh | null)[]>([]);

  const lit = useMemo(() => glow(palette.signal, 2.4), [palette.signal]);
  const soft = useMemo(() => glow(palette.signal, 1.3), [palette.signal]);
  const ringGlow = useMemo(() => glow(accent, 1.5), [accent]);
  const dishProfile = useMemo(() => bowl(0.27, 0.09), []);
  const bell = useMemo(
    () => [new THREE.Vector2(0.045, 0), new THREE.Vector2(0.052, -0.03), new THREE.Vector2(0.068, -0.07), new THREE.Vector2(0.088, -0.11), new THREE.Vector2(0.1, -0.13)],
    []
  );
  // Three struts from the dish's rim to the feed at its focus.
  const struts = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0);
    const to = new THREE.Vector3(0, 0.2, 0);
    return [0, 1, 2].map((k) => {
      const a = (k / 3) * Math.PI * 2;
      const from = new THREE.Vector3(Math.cos(a) * 0.24, 0.075, Math.sin(a) * 0.24);
      const dir = to.clone().sub(from);
      const mid = from.clone().add(to).multiplyScalar(0.5);
      return {
        position: [mid.x, mid.y, mid.z] as V3,
        quaternion: new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize()),
        length: dir.length(),
      };
    });
  }, []);

  useFrame(({ clock }) => {
    if (reducedMotion) return;
    const t = clock.getElapsedTime();
    if (coreRod.current) coreRod.current.scale.set(1 + Math.sin(t * 2.4) * 0.12, 1, 1 + Math.sin(t * 2.4) * 0.12);
    if (dish.current) dish.current.rotation.y = Math.sin(t * 0.35) * 0.9;
    if (rings.current) rings.current.rotation.y = t * 0.5;
    plumes.current.forEach((m, i) => {
      if (m) m.scale.y = 1 + Math.sin(t * 9 + i * 1.7) * 0.12;
    });
  });

  const p: PartShared = { parts, highlight, hovered, onHover, palette, reducedMotion };
  // A warm off-white that stays below the glow threshold under the studio light.
  const paint = { color: "#CFCDC6", metalness: 0.12, roughness: 0.5 } as const;
  const seam = { color: "#2A2D33", metalness: 0.4, roughness: 0.6 } as const;

  return (
    <group>
      {/* Chassis and processor: a sculpted hull with panel lines, rocker legs and four wheels */}
      <Part id="chassis" {...p}>
        {/* Lower hull */}
        <RoundedBox args={[1.12, 0.24, 0.92]} radius={0.07} smoothness={3} position={[0, 0.4, 0]}>
          <meshStandardMaterial {...paint} />
        </RoundedBox>
        {/* Upper deck, set back from the nose */}
        <RoundedBox args={[0.98, 0.1, 0.74]} radius={0.04} smoothness={3} position={[0, 0.56, -0.04]}>
          <meshStandardMaterial {...paint} roughness={0.36} />
        </RoundedBox>
        {/* Sloped nose */}
        <RoundedBox args={[0.9, 0.16, 0.24]} radius={0.05} smoothness={3} position={[0, 0.47, 0.42]} rotation={[-0.5, 0, 0]}>
          <meshStandardMaterial {...paint} />
        </RoundedBox>
        {/* Panel lines across the deck and along both sides */}
        {[-0.2, 0.12].map((z) => (
          <mesh key={z} position={[0, 0.612, z]}>
            <boxGeometry args={[0.96, 0.004, 0.008]} />
            <meshStandardMaterial {...seam} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 0.561, 0.42, 0]}>
              <boxGeometry args={[0.004, 0.008, 0.8]} />
              <meshStandardMaterial {...seam} />
            </mesh>
            {/* Side skirt with a trim in the accent color */}
            <mesh position={[s * 0.565, 0.33, 0]}>
              <boxGeometry args={[0.02, 0.05, 0.86]} />
              <meshStandardMaterial {...M.darkMetal} />
            </mesh>
            <mesh position={[s * 0.577, 0.33, 0]}>
              <boxGeometry args={[0.004, 0.016, 0.7]} />
              <meshStandardMaterial color={accent} metalness={0.3} roughness={0.45} />
            </mesh>
          </group>
        ))}
        {/* Processor: a heat spreader on a board, with pins along two edges */}
        <group position={[0.24, 0.615, 0.18]}>
          <mesh>
            <boxGeometry args={[0.26, 0.012, 0.2]} />
            <meshStandardMaterial color="#14301F" roughness={0.6} />
          </mesh>
          <RoundedBox args={[0.15, 0.025, 0.13]} radius={0.006} position={[0, 0.016, 0]}>
            <meshStandardMaterial {...M.steel} />
          </RoundedBox>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.095, 0.01, 0]}>
              <boxGeometry args={[0.02, 0.006, 0.17]} />
              <meshStandardMaterial color="#F2A93B" metalness={0.9} roughness={0.3} />
            </mesh>
          ))}
          <mesh position={[0.1, 0.008, 0.085]}>
            <boxGeometry args={[0.02, 0.008, 0.012]} />
            <meshBasicMaterial color={lit} toneMapped={false} />
          </mesh>
        </group>
        {/* Rocker legs and wheels */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.62, 0, 0]}>
            <mesh position={[0, 0.27, 0]} rotation={[0.12, 0, 0]}>
              <boxGeometry args={[0.05, 0.05, 0.62]} />
              <meshStandardMaterial {...M.darkMetal} />
            </mesh>
            <mesh position={[-s * 0.04, 0.3, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.04, 0.04, 0.08, 14]} />
              <meshStandardMaterial {...M.steel} />
            </mesh>
            {[-0.3, 0.3].map((z) => (
              <group key={z} position={[s * 0.04, 0.16, z]}>
                <mesh rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.16, 0.16, 0.12, 28]} />
                  <meshStandardMaterial {...M.blackPlastic} roughness={0.85} />
                </mesh>
                {/* Tread blocks round the tire */}
                {Array.from({ length: 8 }, (_, k) => {
                  const a = (k / 8) * Math.PI * 2;
                  return (
                    <mesh key={k} position={[0, Math.cos(a) * 0.162, Math.sin(a) * 0.162]} rotation={[a, 0, 0]}>
                      <boxGeometry args={[0.124, 0.014, 0.04]} />
                      <meshStandardMaterial {...M.blackPlastic} roughness={0.9} />
                    </mesh>
                  );
                })}
                <mesh position={[s * 0.062, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.09, 0.09, 0.012, 20]} />
                  <meshStandardMaterial {...M.aluminum} />
                </mesh>
                <mesh position={[s * 0.07, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.028, 0.028, 0.012, 12]} />
                  <meshStandardMaterial color={accent} metalness={0.4} roughness={0.4} />
                </mesh>
              </group>
            ))}
          </group>
        ))}
      </Part>

      {/* Power core: a glass cylinder with a lit rod, steel caps and a cage */}
      <Part id="core" {...p}>
        <group position={[0, 0.61, -0.12]}>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.15, 0.17, 0.06, 28]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.105, 0.105, 0.3, 28, 1, true]} />
            <meshPhysicalMaterial color="#BFE6FF" transparent opacity={0.28} roughness={0.05} metalness={0} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh ref={coreRod} position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 0.28, 18]} />
            <meshBasicMaterial color={lit} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.39, 0]}>
            <cylinderGeometry args={[0.13, 0.12, 0.05, 28]} />
            <meshStandardMaterial {...M.steel} />
          </mesh>
          {Array.from({ length: 4 }, (_, k) => {
            const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
            return (
              <mesh key={k} position={[Math.cos(a) * 0.125, 0.22, Math.sin(a) * 0.125]}>
                <boxGeometry args={[0.016, 0.32, 0.016]} />
                <meshStandardMaterial {...M.steel} />
              </mesh>
            );
          })}
        </group>
      </Part>

      {/* Signal dish: a mast, a parabolic dish, and a feed held at its focus */}
      <Part id="dish" {...p}>
        <group position={[-0.38, 0.61, -0.3]}>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.07, 0.08, 0.06, 18]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.018, 0.022, 0.36, 10]} />
            <meshStandardMaterial {...M.steel} />
          </mesh>
          <group ref={dish} position={[0, 0.42, 0]}>
            <group rotation={[0.75, 0, 0]}>
              <mesh>
                <latheGeometry args={[dishProfile, 32]} />
                <meshStandardMaterial {...M.whitePlastic} side={THREE.DoubleSide} />
              </mesh>
              <mesh position={[0, 0.09, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.27, 0.01, 6, 36]} />
                <meshStandardMaterial {...M.aluminum} />
              </mesh>
              {/* Three struts to the feed */}
              {struts.map((st, k) => (
                <mesh key={k} position={st.position} quaternion={st.quaternion}>
                  <cylinderGeometry args={[0.005, 0.005, st.length, 6]} />
                  <meshStandardMaterial {...M.steel} />
                </mesh>
              ))}
              <mesh position={[0, 0.215, 0]}>
                <cylinderGeometry args={[0.022, 0.032, 0.05, 12]} />
                <meshStandardMaterial {...M.darkMetal} />
              </mesh>
              <mesh position={[0, 0.186, 0]}>
                <sphereGeometry args={[0.018, 12, 8]} />
                <meshBasicMaterial color={lit} toneMapped={false} />
              </mesh>
            </group>
          </group>
        </group>
      </Part>

      {/* Vault: an armored safe with a lit seam round its door and a dial */}
      <Part id="vault" {...p}>
        <group position={[0.36, 0.76, -0.14]}>
          <RoundedBox args={[0.32, 0.3, 0.34]} radius={0.035} smoothness={3}>
            <meshStandardMaterial {...M.darkMetal} />
          </RoundedBox>
          {/* Door on the outer side, with the seam lit round it */}
          <RoundedBox args={[0.02, 0.22, 0.26]} radius={0.008} position={[0.165, 0, 0]}>
            <meshStandardMaterial {...M.darkMetal} roughness={0.3} />
          </RoundedBox>
          {[
            [0, 0.118, 0.004, 0.27],
            [0, -0.118, 0.004, 0.27],
            [0.138, 0, 0.23, 0.004],
            [-0.138, 0, 0.23, 0.004],
          ].map(([z, y, h, d]) => (
            <mesh key={`${z},${y}`} position={[0.161, y, z]}>
              <boxGeometry args={[0.006, h, d]} />
              <meshBasicMaterial color={soft} toneMapped={false} />
            </mesh>
          ))}
          {/* The dial: a knurled knob on a ring of ticks */}
          <group position={[0.18, 0.01, 0]} rotation={[0, 0, Math.PI / 2]}>
            <mesh>
              <cylinderGeometry args={[0.07, 0.07, 0.012, 32]} />
              <meshStandardMaterial {...M.steel} />
            </mesh>
            <mesh position={[0, -0.016, 0]}>
              <cylinderGeometry args={[0.045, 0.05, 0.03, 18]} />
              <meshStandardMaterial {...M.aluminum} />
            </mesh>
            {Array.from({ length: 12 }, (_, k) => {
              const a = (k / 12) * Math.PI * 2;
              return (
                <mesh key={k} position={[Math.cos(a) * 0.062, -0.007, Math.sin(a) * 0.062]}>
                  <boxGeometry args={[0.006, 0.004, 0.006]} />
                  <meshStandardMaterial {...M.darkMetal} />
                </mesh>
              );
            })}
            <mesh position={[0.03, -0.034, 0]}>
              <boxGeometry args={[0.012, 0.006, 0.012]} />
              <meshBasicMaterial color={lit} toneMapped={false} />
            </mesh>
          </group>
          {/* Hinges */}
          {[-0.07, 0.07].map((y) => (
            <mesh key={y} position={[0.17, y, -0.135]}>
              <cylinderGeometry args={[0.012, 0.012, 0.05, 10]} />
              <meshStandardMaterial {...M.steel} />
            </mesh>
          ))}
        </group>
      </Part>

      {/* AI mind: a sensor head on a neck, with a big lens and soft lit rings */}
      <Part id="mind" {...p}>
        <group position={[0, 0.61, 0.24]}>
          <mesh position={[0, 0.09, 0]}>
            <cylinderGeometry args={[0.035, 0.045, 0.18, 14]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <group position={[0, 0.26, 0.02]}>
            <RoundedBox args={[0.34, 0.18, 0.2]} radius={0.06} smoothness={3}>
              <meshStandardMaterial {...paint} roughness={0.32} />
            </RoundedBox>
            <mesh position={[0, 0, 0.1]}>
              <boxGeometry args={[0.28, 0.12, 0.01]} />
              <meshStandardMaterial {...M.gloss} />
            </mesh>
            {/* Main lens: a bezel, dark glass, and a lit iris */}
            <mesh position={[-0.05, 0, 0.108]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.048, 0.01, 8, 28]} />
              <meshStandardMaterial {...M.steel} />
            </mesh>
            <mesh position={[-0.05, 0, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
              <sphereGeometry args={[0.045, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshPhysicalMaterial color="#0B1320" roughness={0.05} metalness={0.3} clearcoat={1} />
            </mesh>
            <mesh position={[-0.05, 0, 0.147]}>
              <circleGeometry args={[0.016, 20]} />
              <meshBasicMaterial color={lit} toneMapped={false} />
            </mesh>
            {/* A second, smaller sensor */}
            <mesh position={[0.08, 0.015, 0.11]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.022, 0.022, 0.016, 16]} />
              <meshStandardMaterial {...M.gloss} />
            </mesh>
            <mesh position={[0.08, -0.035, 0.106]}>
              <boxGeometry args={[0.05, 0.008, 0.004]} />
              <meshBasicMaterial color={soft} toneMapped={false} />
            </mesh>
            {/* Soft rings round the head */}
            <group ref={rings}>
              {[0, 1].map((k) => (
                <mesh key={k} rotation={[Math.PI / 2 + (k ? 0.35 : -0.35), 0, 0]}>
                  <torusGeometry args={[0.27 + k * 0.03, 0.005, 6, 48]} />
                  <meshBasicMaterial color={ringGlow} transparent opacity={0.55} toneMapped={false} depthWrite={false} />
                </mesh>
              ))}
            </group>
          </group>
        </group>
      </Part>

      {/* Maker arm: a turret, two links with joints, and a two-finger gripper */}
      <Part id="arm" {...p}>
        <group position={[-0.32, 0.61, 0.2]}>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.08, 0.09, 0.06, 20]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <mesh position={[0, 0.08, 0]}>
            <sphereGeometry args={[0.05, 18, 12]} />
            <meshStandardMaterial {...M.steel} />
          </mesh>
          {/* Upper link, out and up */}
          <group position={[0, 0.08, 0]} rotation={[0, 0, 0.75]}>
            <RoundedBox args={[0.06, 0.32, 0.06]} radius={0.02} position={[0, 0.16, 0]}>
              <meshStandardMaterial {...paint} />
            </RoundedBox>
            <mesh position={[0, 0.16, 0.031]}>
              <boxGeometry args={[0.02, 0.18, 0.004]} />
              <meshStandardMaterial color={accent} roughness={0.45} />
            </mesh>
            <group position={[0, 0.32, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.042, 0.042, 0.08, 18]} />
                <meshStandardMaterial {...M.darkMetal} />
              </mesh>
              {/* Forearm, folded back down toward the deck */}
              <group rotation={[0, 0, -1.9]}>
                <RoundedBox args={[0.05, 0.26, 0.05]} radius={0.018} position={[0, 0.13, 0]}>
                  <meshStandardMaterial {...paint} />
                </RoundedBox>
                <group position={[0, 0.27, 0]}>
                  <mesh>
                    <sphereGeometry args={[0.03, 14, 10]} />
                    <meshStandardMaterial {...M.steel} />
                  </mesh>
                  <mesh position={[0, 0.035, 0]}>
                    <boxGeometry args={[0.09, 0.025, 0.05]} />
                    <meshStandardMaterial {...M.darkMetal} />
                  </mesh>
                  {[-1, 1].map((s) => (
                    <mesh key={s} position={[s * 0.034, 0.075, 0]} rotation={[0, 0, -s * 0.18]}>
                      <boxGeometry args={[0.014, 0.07, 0.03]} />
                      <meshStandardMaterial {...M.aluminum} />
                    </mesh>
                  ))}
                </group>
              </group>
            </group>
          </group>
        </group>
      </Part>

      {/* Launch thrusters: two pods at the back, each with a bell nozzle and a faint lit throat */}
      <Part id="thrusters" {...p}>
        <group>
          {[-1, 1].map((s, i) => (
            <group key={s} position={[s * 0.36, 0.42, -0.5]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.075, 0.075, 0.22, 22]} />
                <meshStandardMaterial {...M.darkMetal} />
              </mesh>
              <mesh position={[0, 0, 0.115]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.078, 0.078, 0.02, 22]} />
                <meshStandardMaterial color={accent} metalness={0.4} roughness={0.4} />
              </mesh>
              <group position={[0, 0, -0.11]} rotation={[Math.PI / 2, 0, 0]}>
                <mesh>
                  <latheGeometry args={[bell, 24]} />
                  <meshStandardMaterial {...M.steel} roughness={0.35} side={THREE.DoubleSide} />
                </mesh>
              </group>
              <mesh position={[0, 0, -0.125]} rotation={[0, Math.PI, 0]}>
                <circleGeometry args={[0.05, 20]} />
                <meshBasicMaterial color={soft} toneMapped={false} />
              </mesh>
              <mesh ref={(el) => void (plumes.current[i] = el)} position={[0, 0, -0.32]} rotation={[-Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.07, 0.16, 18, 1, true]} />
                <meshBasicMaterial color={palette.signal} transparent opacity={0.16} toneMapped={false} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
              </mesh>
            </group>
          ))}
        </group>
      </Part>
    </group>
  );
}
