"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { DESKTOP_VIEW, DesktopPart } from "@/components/network/scenes/exploded-computer/desktop-3d";
import { SETS } from "@/components/network/scenes/exploded-computer/model";
import { FOREVER_FORWARD_BRAND, PALETTES } from "@/components/network/scenes/theme";
import type { StageProps } from "@/components/lula/stage-box";

const palette = { ...PALETTES.ember, signal: "#FFB92E" };
const parts = SETS.desktop.parts;

function Machine({ apart, turn, still }: Pick<StageProps, "turn" | "still"> & { apart: boolean }) {
  const all = useRef<THREE.Group>(null);
  const bits = useRef<(THREE.Group | null)[]>([]);
  const open = useRef(0);
  const { size, camera } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }, dt) => {
    open.current = still ? +apart : THREE.MathUtils.damp(open.current, +apart, 2.6, Math.min(dt, 0.05));
    parts.forEach((p, i) => {
      // One after another, by the open side first when there's a wall in the way.
      const k = THREE.MathUtils.smoothstep(open.current, i * 0.03, 0.72 + i * 0.03);
      const [a, b, m] = [p.home, p.out, p.via];
      const g = bits.current[i];
      if (!g) return;
      if (m) k < 0.5 ? g.position.set(...a).lerp(v.set(...m), k * 2) : g.position.set(...m).lerp(v.set(...b), k * 2 - 1);
      else g.position.set(...a).lerp(v.set(...b), k);
    });
    const t = still ? 0 : clock.elapsedTime;
    all.current!.rotation.y = (turn.current ?? 0) + Math.sin(t * 0.35) * 0.16 * (1 - open.current * 0.6);
    const far = (0.86 + open.current * 0.5) * Math.max(1, (1.12 * size.height) / size.width);
    const [cx, cy, cz] = DESKTOP_VIEW.explore.camera;
    camera.position.set(cx * far, 1.8 + (cy - 1.8) * far * 0.72, cz * far);
    camera.lookAt(0.2, 1.75 + open.current * 0.2, 0.4);
  });
  return (
    <group ref={all}>
      {parts.map((p, i) => (
        <group key={p.id} ref={(g) => void (bits.current[i] = g)} position={p.home}>
          <DesktopPart id={p.id} brand={FOREVER_FORWARD_BRAND} palette={palette} reducedMotion={still} glass={!apart} apart={false} />
        </group>
      ))}
    </group>
  );
}

export default function PcStage({ apart, turn, still, awake }: StageProps & { apart: boolean }) {
  return (
    <Canvas dpr={[1, 1.75]} frameloop={!awake ? "never" : still ? "demand" : "always"} camera={{ fov: 30, near: 0.1, far: 80, position: DESKTOP_VIEW.explore.camera }} gl={{ alpha: true, toneMappingExposure: 1.6 }} aria-hidden>
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.4} position={[0, 7, 2]} rotation-x={Math.PI / 2} scale={[16, 8, 1]} />
        <Lightformer form="rect" intensity={2.2} position={[-8, 2.5, 3]} rotation-y={Math.PI / 2} scale={[9, 5, 1]} color="#fff1d6" />
        <Lightformer form="rect" intensity={2} position={[8, 2.5, 4]} rotation-y={-Math.PI / 2} scale={[9, 5, 1]} />
        <Lightformer form="rect" intensity={1} position={[0, 2, 10]} rotation-y={Math.PI} scale={[12, 5, 1]} color="#ffe2a8" />
      </Environment>
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 8, 7]} intensity={2.4} color="#fff3e2" />
      <pointLight position={[0.15, 1.9, 0.9]} intensity={9} distance={4} color="#ffc24a" />
      <Machine apart={apart} turn={turn} still={still} />
      <ContactShadows position={[0, 0, 0]} opacity={0.45} scale={14} blur={2.4} far={5} resolution={256} color="#5a3a00" />
    </Canvas>
  );
}
