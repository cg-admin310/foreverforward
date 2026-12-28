"use client";

// Blocks every place in the Center is built from.

import * as THREE from "three";

export type V3 = [number, number, number];
export const Box = ({ at, size, color, glow, turn }: { at: V3; size: V3; color: string; glow?: boolean; turn?: number }) => (
  <mesh position={at} rotation={[0, turn ?? 0, 0]}>
    <boxGeometry args={size} />
    {glow ? <meshBasicMaterial color={color} toneMapped={false} /> : <meshLambertMaterial color={color} />}
  </mesh>
);
export const Floor = ({ at = [0, 0.01, 0], size, color }: { at?: V3; size: [number, number]; color: string }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={at}>
    <planeGeometry args={size} />
    <meshLambertMaterial color={color} />
  </mesh>
);
/** Four walls you can see into: each only shows from the inside, so the camera can sit behind one. */
export function Room({ w, d, h, wall, floor, trim, side }: { w: number; d: number; h: number; wall: string; floor: string; trim?: string; side?: string }) {
  const walls: [V3, number, number, string][] = [
    [[0, h / 2, -d], 0, w * 2, wall],
    [[0, h / 2, d], Math.PI, w * 2, wall],
    [[-w, h / 2, 0], Math.PI / 2, d * 2, side ?? wall],
    [[w, h / 2, 0], -Math.PI / 2, d * 2, side ?? wall],
  ];
  return (
    <group>
      <Floor at={[0, 0, 0]} size={[w * 2, d * 2]} color={floor} />
      {walls.map(([at, r, len, color], i) => (
        <group key={i} position={at} rotation={[0, r, 0]}>
          <mesh>
            <planeGeometry args={[len, h]} />
            <meshLambertMaterial color={color} />
          </mesh>
          {trim && (
            <mesh position={[0, -h / 2 + 0.16, 0.03]}>
              <planeGeometry args={[len, 0.32]} />
              <meshBasicMaterial color={trim} toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}
const Pane = ({ at, size, color, glow }: { at: V3; size: [number, number]; color: string; glow?: boolean }) => (
  <mesh position={at}>
    <planeGeometry args={size} />
    {glow ? <meshBasicMaterial color={color} toneMapped={false} /> : <meshLambertMaterial color={color} />}
  </mesh>
);
/** A way out, flat on the wall behind it. Like the walls, it can't be seen from the back. */
export function Doorway({ at, turn = 0, color = "#FFE3A3", frame = "#0F1E45" }: { at: V3; turn?: number; color?: string; frame?: string }) {
  return (
    <group position={at} rotation={[0, turn, 0]}>
      <Pane at={[0, 1.75, 0.02]} size={[3.4, 3.5]} color={frame} glow />
      <Pane at={[0, 1.6, 0.06]} size={[2.8, 3.2]} color={color} glow />
      <Pane at={[0, 1.6, 0.1]} size={[0.08, 3.2]} color={frame} glow />
    </group>
  );
}
export const DOUBLE = THREE.DoubleSide;
