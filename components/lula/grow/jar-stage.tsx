"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { rng } from "@/lib/lula/math";
import type { StageProps } from "@/components/lula/stage-box";

const TOP = 1.5;
/** One frilly leaf, growing up from 0 and curling out. */
function leaf(seed: number) {
  const g = new THREE.PlaneGeometry(1, 1, 10, 12);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const [deep, lime, rib] = ["#2c7f2b", "#82c93c", "#d6ec9c"].map((c) => new THREE.Color(c));
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2;
    const v = p.getY(i) + 0.5;
    const w = 0.1 + 0.42 * Math.pow(Math.sin(Math.min(1, v * 0.94) * Math.PI * 0.72), 1.3);
    const edge = Math.abs(u) ** 3 * v;
    const frill = Math.sin(v * 23 + seed * 3 + Math.sign(u)) * 0.075 * edge + Math.sin(u * 9 + seed) * 0.045 * v * v;
    p.setXYZ(i, u * w * (1 + 0.1 * Math.sin(v * 19 + seed) * edge), v * (1 - 0.16 * v), v * v * 0.24 + frill - u * u * 0.16 * w);
    c.copy(deep).lerp(lime, v * 0.75 + Math.abs(u) * 0.2).lerp(rib, Math.max(0, 1 - Math.abs(u) * 9) * (1 - v) * 0.9);
    c.toArray(col, i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function Plant({ day, still, turn }: { day: number; still: boolean; turn: React.RefObject<number> }) {
  const { size, camera } = useThree();
  const all = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const water = useRef<THREE.Mesh>(null);
  const roots = useRef<THREE.Group>(null);
  const shown = useRef(day);
  const leaves = useMemo(() => {
    const shapes = [0, 1, 2, 3].map(leaf);
    return Array.from({ length: 19 }, (_, i) => ({ g: shapes[i % 4], a: i * 2.39996, born: i < 2 ? 2 : 3 + i * 1.35, lean: 0.86 - i * 0.043, big: 1.02 - i * 0.02 }));
  }, []);
  const lines = useMemo(() => {
    const r = rng(8);
    return Array.from({ length: 13 }, () => {
      const a = r() * 6.28;
      const pts = Array.from({ length: 6 }, (_, k) => new THREE.Vector3(Math.cos(a + k * 0.35) * (0.06 + k * 0.045) + (r() - 0.5) * 0.07, -k * (0.17 + r() * 0.05), Math.sin(a + k * 0.35) * (0.06 + k * 0.045) + (r() - 0.5) * 0.07));
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.011, 5);
    });
  }, []);
  useFrame(({ clock }, dt) => {
    const d = (shown.current = still ? day : THREE.MathUtils.damp(shown.current, day, 5, Math.min(dt, 0.05)));
    const t = still ? 0 : clock.elapsedTime;
    head.current!.children.forEach((g, i) => {
      const k = THREE.MathUtils.clamp((d - leaves[i].born) / 21, 0, 1);
      const s = Math.max(0.0001, (1 - (1 - k) ** 2) * leaves[i].big * 1.2);
      g.scale.setScalar(s);
      g.children[0].rotation.x = leaves[i].lean * (0.45 + 0.55 * k) + Math.sin(t * 0.9 + i) * 0.018;
    });
    // The plant drinks, so the water drops. That leaves air around the top roots.
    const level = 1.24 - (d / 39) * 0.66;
    water.current!.scale.y = level;
    water.current!.position.y = 0.06 + level / 2;
    roots.current!.scale.set(0.5 + (d / 39) * 0.7, Math.max(0.03, Math.min(1.06, d / 20)), 0.5 + (d / 39) * 0.7);
    all.current!.rotation.y = (turn.current ?? 0) + t * 0.12;
    const far = 5.5 * Math.max(1, (0.8 * size.height) / size.width);
    camera.position.set(0, 1.9 + far * 0.13, far);
    camera.lookAt(0, 1.28, 0);
  });
  return (
    <group ref={all}>
      <mesh ref={water} renderOrder={1}>
        <cylinderGeometry args={[0.62, 0.6, 1, 40]} />
        <meshStandardMaterial color="#7fd0dc" transparent opacity={0.5} roughness={0.05} depthWrite={false} />
      </mesh>
      <group ref={roots} position={[0, TOP - 0.24, 0]}>
        {lines.map((g, i) => (
          <mesh key={i} geometry={g}>
            <meshStandardMaterial color="#fff8e6" roughness={0.8} />
          </mesh>
        ))}
      </group>
      {/* The jar: glass, a thread ring, and a foil sleeve pulled halfway down so you can see in. */}
      <mesh position={[0, 0.74, 0]} renderOrder={2}>
        <cylinderGeometry args={[0.68, 0.66, 1.46, 48, 1, true]} />
        <meshPhysicalMaterial color="#f2fbff" transparent opacity={0.22} roughness={0.04} metalness={0} clearcoat={1} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.66, 0.62, 0.07, 48]} />
        <meshPhysicalMaterial color="#dff3f7" transparent opacity={0.55} roughness={0.05} />
      </mesh>
      <mesh position={[0, 0.27, 0]}>
        <cylinderGeometry args={[0.695, 0.68, 0.5, 48, 1, true]} />
        <meshStandardMaterial color="#0b1230" roughness={0.7} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.27, 0]}>
        <cylinderGeometry args={[0.699, 0.692, 0.09, 48, 1, true]} />
        <meshStandardMaterial color="#ffb92e" roughness={0.5} />
      </mesh>
      <mesh position={[0, TOP, 0]}>
        <cylinderGeometry args={[0.7, 0.7, 0.13, 48, 1, true]} />
        <meshStandardMaterial color="#ffb92e" roughness={0.35} metalness={0.35} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, TOP + 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.3, 0.7, 48]} />
        <meshStandardMaterial color="#e29a12" roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
      {/* The net cup, and the plug the seed started in. */}
      <mesh position={[0, TOP - 0.15, 0]}>
        <cylinderGeometry args={[0.31, 0.21, 0.38, 14, 3, true]} />
        <meshStandardMaterial color="#20294f" wireframe />
      </mesh>
      <mesh position={[0, TOP - 0.07, 0]}>
        <cylinderGeometry args={[0.25, 0.19, 0.26, 20]} />
        <meshStandardMaterial color="#6b4630" roughness={1} />
      </mesh>
      <group ref={head} position={[0, TOP + 0.05, 0]}>
        {leaves.map((l, i) => (
          <group key={i} rotation={[0, l.a, 0]}>
            <mesh geometry={l.g}>
              <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.62} emissive="#3c7a1e" emissiveIntensity={0.14} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

export default function JarStage({ day, turn, still, awake }: StageProps & { day: number }) {
  return (
    <Canvas dpr={[1, 1.75]} frameloop={!awake ? "never" : still ? "demand" : "always"} camera={{ fov: 30, near: 0.1, far: 40, position: [0, 2.6, 6.4] }} gl={{ alpha: true, toneMappingExposure: 1.2 }} aria-hidden>
      <Environment resolution={64} frames={1}>
        <Lightformer form="rect" intensity={2.4} position={[-6, 4, 3]} rotation-y={Math.PI / 2} scale={[7, 6, 1]} color="#fff4d8" />
        <Lightformer form="rect" intensity={1.3} position={[6, 3, 2]} rotation-y={-Math.PI / 2} scale={[6, 6, 1]} />
      </Environment>
      <hemisphereLight args={["#fff8e4", "#e8a83a", 1]} />
      <directionalLight position={[-4, 6, 4]} intensity={2.6} color="#fff0cc" />
      <Plant day={day} still={still} turn={turn} />
      <ContactShadows position={[0, -0.01, 0]} opacity={0.5} scale={7} blur={2.2} far={3} resolution={256} color="#6a3c00" />
    </Canvas>
  );
}
