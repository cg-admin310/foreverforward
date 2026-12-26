"use client";

import { createContext, useContext, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { Machine } from "@/lib/lula/machines";

const Ctx = createContext<{ on: string | null; pick: (id: string) => void }>({ on: null, pick: () => {} });

/** One tappable piece. Lifts out a little when it's picked; the rest fades back. */
function Part({ id, out = [0, 0.35, 0], children }: { id: string; out?: [number, number, number]; children: React.ReactNode }) {
  const { on, pick } = useContext(Ctx);
  const g = useRef<THREE.Group>(null);
  const to = useRef(new THREE.Vector3());
  useFrame((_, dt) => {
    const k = Math.min(1, dt * 7);
    g.current!.position.lerp(on === id ? to.current.set(...out) : to.current.set(0, 0, 0), k);
    const dim = on !== null && on !== id;
    g.current!.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (!m) return;
      m.transparent = true;
      m.opacity += ((dim ? 0.22 : 1) - m.opacity) * k;
      m.depthWrite = m.opacity > 0.6;
    });
  });
  return (
    <group
      ref={g}
      onClick={(e) => {
        e.stopPropagation();
        // A drag that ends on a piece isn't a tap.
        if (e.delta < 6) pick(id);
      }}
      onPointerOver={(e) => (e.stopPropagation(), void (document.body.style.cursor = "pointer"))}
      onPointerOut={() => void (document.body.style.cursor = "")}
    >
      {children}
    </group>
  );
}
const Mat = ({ c, m = 0.1, r = 0.55 }: { c: string; m?: number; r?: number }) => <meshStandardMaterial color={c} metalness={m} roughness={r} />;
type V = [number, number, number];
const Box = ({ p, s, c, rot }: { p: V; s: V; c: string; rot?: V }) => (
  <mesh position={p} rotation={rot}>
    <boxGeometry args={s} />
    <Mat c={c} />
  </mesh>
);
const Rod = ({ p, r, h, c, rot, r2 }: { p: V; r: number; h: number; c: string; rot?: V; r2?: number }) => (
  <mesh position={p} rotation={rot}>
    <cylinderGeometry args={[r2 ?? r, r, h, 24]} />
    <Mat c={c} m={0.3} r={0.4} />
  </mesh>
);
function Spin({ speed, axis = "y", children, ...rest }: { speed: number; axis?: "y" | "z" | "x"; children: React.ReactNode; position?: V }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => void (g.current!.rotation[axis] += dt * speed));
  return (
    <group ref={g} {...rest}>
      {children}
    </group>
  );
}

const CORNERS: [number, number][] = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
function Drone() {
  return (
    <group position={[0, 1.4, 0]}>
      <Part id="brain" out={[0, 0.8, 0]}>
        <Box p={[0, 0.05, 0]} s={[1.3, 0.35, 1.3]} c="#F3F5FA" />
        <Box p={[0, 0.27, 0]} s={[0.7, 0.1, 0.7]} c="#19C3A6" />
        {CORNERS.map(([x, z]) => (
          <mesh key={`${x}${z}`} position={[x * 0.85, 0.05, z * 0.85]} rotation={[0, x * z > 0 ? -Math.PI / 4 : Math.PI / 4, 0]}>
            <boxGeometry args={[1.5, 0.14, 0.22]} />
            <Mat c="#C4CEE8" />
          </mesh>
        ))}
      </Part>
      <Part id="motors" out={[0, -0.4, 0]}>
        {CORNERS.map(([x, z]) => (
          <Rod key={`${x}${z}`} p={[x * 1.4, 0.18, z * 1.4]} r={0.2} h={0.42} c="#FF6B4A" />
        ))}
      </Part>
      <Part id="props" out={[0, 0.7, 0]}>
        {CORNERS.map(([x, z]) => (
          <Spin key={`${x}${z}`} speed={x * z > 0 ? 16 : -16} position={[x * 1.4, 0.45, z * 1.4]}>
            <Box p={[0, 0, 0]} s={[1.7, 0.03, 0.16]} c="#0F1E45" rot={[0.15, 0, 0]} />
            <Rod p={[0, 0.03, 0]} r={0.07} h={0.1} c="#FFC93C" />
          </Spin>
        ))}
      </Part>
      <Part id="battery" out={[0, 0, -1.1]}>
        <Box p={[0, -0.02, -0.62]} s={[0.75, 0.3, 0.5]} c="#FFC93C" />
        <Box p={[0, -0.02, -0.89]} s={[0.45, 0.12, 0.05]} c="#0F1E45" />
      </Part>
      <Part id="camera" out={[0, -0.2, 0.9]}>
        <Box p={[0, -0.28, 0.45]} s={[0.5, 0.08, 0.3]} c="#24407F" />
        <mesh position={[0, -0.48, 0.5]}>
          <sphereGeometry args={[0.24, 28, 20]} />
          <Mat c="#0F1E45" m={0.4} r={0.25} />
        </mesh>
        <Rod p={[0, -0.48, 0.73]} r={0.13} h={0.1} c="#6F9BFF" rot={[Math.PI / 2, 0, 0]} />
      </Part>
      <Part id="legs" out={[0, -0.5, 0]}>
        {[-0.65, 0.65].map((x) => (
          <group key={x}>
            <Rod p={[x, -0.5, 0.35]} r={0.05} h={0.9} c="#C4CEE8" />
            <Rod p={[x, -0.5, -0.35]} r={0.05} h={0.9} c="#C4CEE8" />
            <Rod p={[x, -0.95, 0]} r={0.06} h={1.5} c="#0F1E45" rot={[Math.PI / 2, 0, 0]} />
          </group>
        ))}
      </Part>
    </group>
  );
}

function Rover() {
  return (
    <group position={[0, 0.45, 0]}>
      <Part id="body" out={[0, 0.6, 0]}>
        <Box p={[0, 1, 0]} s={[1.5, 0.55, 2.2]} c="#F3F5FA" />
        <Box p={[0, 1.31, 0]} s={[1.7, 0.07, 2.4]} c="#FFC93C" />
      </Part>
      <Part id="wheels" out={[0, -0.25, 0]}>
        {[-1.15, 1.15].map((x) =>
          [-1.25, 0, 1.25].map((z) => (
            <group key={`${x}${z}`} position={[x, 0.02, z]} rotation={[0, 0, Math.PI / 2]}>
              <mesh>
                <cylinderGeometry args={[0.43, 0.43, 0.36, 26]} />
                <Mat c="#3A4568" m={0.5} r={0.4} />
              </mesh>
              {Array.from({ length: 12 }, (_, i) => (
                <mesh key={i} position={[Math.cos(i * 0.5236) * 0.44, 0, Math.sin(i * 0.5236) * 0.44]} rotation={[0, -i * 0.5236, 0]}>
                  <boxGeometry args={[0.05, 0.36, 0.05]} />
                  <Mat c="#C4CEE8" />
                </mesh>
              ))}
            </group>
          ))
        )}
      </Part>
      <Part id="rocker" out={[0, 0.3, 0]}>
        {[-0.88, 0.88].map((x) => (
          <group key={x}>
            <Box p={[x, 0.62, 0.62]} s={[0.1, 0.12, 1.5]} c="#FF6B4A" rot={[0.42, 0, 0]} />
            <Box p={[x, 0.42, -0.62]} s={[0.1, 0.12, 1.4]} c="#FF6B4A" />
            <Rod p={[x, 0.86, 0.05]} r={0.13} h={0.16} c="#0F1E45" rot={[0, 0, Math.PI / 2]} />
          </group>
        ))}
      </Part>
      <Part id="mast" out={[0, 0.6, 0]}>
        <Rod p={[0.45, 1.95, 0.8]} r={0.07} h={1.25} c="#C4CEE8" />
        <Box p={[0.45, 2.65, 0.8]} s={[0.75, 0.3, 0.32]} c="#F3F5FA" />
        {[0.24, 0.66].map((x) => (
          <Rod key={x} p={[x, 2.65, 0.99]} r={0.1} h={0.09} c="#24407F" rot={[Math.PI / 2, 0, 0]} />
        ))}
      </Part>
      <Part id="arm" out={[0, 0.2, 0.8]}>
        <mesh position={[-0.45, 1, 1.15]}>
          <sphereGeometry args={[0.15, 20, 14]} />
          <Mat c="#0F1E45" />
        </mesh>
        <Box p={[-0.45, 1.27, 1.45]} s={[0.12, 0.12, 0.85]} c="#6F9BFF" rot={[-0.7, 0, 0]} />
        <Box p={[-0.45, 1.2, 1.98]} s={[0.1, 0.1, 0.85]} c="#6F9BFF" rot={[0.95, 0, 0]} />
        <Rod p={[-0.45, 0.82, 2.24]} r={0.15} h={0.28} c="#0F1E45" />
      </Part>
      <Part id="dish" out={[0, 0.6, -0.4]}>
        <Rod p={[-0.4, 1.55, -0.7]} r={0.05} h={0.45} c="#C4CEE8" />
        <mesh position={[-0.4, 1.85, -0.7]} rotation={[0.5, 0, 0]}>
          <cylinderGeometry args={[0.45, 0.45, 0.07, 6]} />
          <Mat c="#19C3A6" />
        </mesh>
      </Part>
    </group>
  );
}

function Turbine() {
  return (
    <group position={[0, 0, 0]} scale={0.8}>
      <Part id="tower" out={[0, -0.2, 0]}>
        <Rod p={[0, 1.6, -0.1]} r={0.27} r2={0.17} h={3.2} c="#F3F5FA" />
        <Rod p={[0, 0.05, -0.1]} r={0.8} h={0.1} c="#5F6AA3" />
        {/* The shell is cut away on one side, so you can see inside. */}
        <Box p={[-0.36, 3.5, -0.2]} s={[0.06, 0.7, 1.75]} c="#C4CEE8" />
        <Box p={[0, 3.18, -0.2]} s={[0.75, 0.06, 1.75]} c="#C4CEE8" />
      </Part>
      <Part id="gearbox" out={[0.9, 0.2, 0]}>
        <Box p={[0, 3.47, 0.12]} s={[0.46, 0.46, 0.5]} c="#FF6B4A" />
        <Rod p={[0, 3.47, 0.55]} r={0.08} h={0.4} c="#3A4568" rot={[Math.PI / 2, 0, 0]} />
      </Part>
      <Part id="generator" out={[0.9, 0.2, -0.4]}>
        <Rod p={[0, 3.47, -0.6]} r={0.25} h={0.62} c="#19C3A6" rot={[Math.PI / 2, 0, 0]} />
        <Rod p={[0, 3.47, -0.22]} r={0.05} h={0.22} c="#3A4568" rot={[Math.PI / 2, 0, 0]} />
      </Part>
      <Part id="vane" out={[0, 0.6, 0]}>
        <Rod p={[-0.33, 4.02, -0.85]} r={0.025} h={0.36} c="#0F1E45" />
        <Box p={[-0.33, 4.22, -0.93]} s={[0.03, 0.2, 0.42]} c="#FFC93C" />
      </Part>
      <Spin speed={1.1} axis="z" position={[0, 3.47, 0.85]}>
        <Part id="blades" out={[0, 0, 0.5]}>
          {[0, 1, 2].map((i) => (
            <group key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]}>
              <mesh position={[0, 1.15, 0]} rotation={[0, 0.25, 0]} scale={[1, 1, 0.3]}>
                <cylinderGeometry args={[0.05, 0.19, 2.1, 14]} />
                <Mat c="#FFFFFF" />
              </mesh>
            </group>
          ))}
        </Part>
        <Part id="hub" out={[0, 0, 0.9]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.12]}>
            <coneGeometry args={[0.25, 0.5, 24]} />
            <Mat c="#6F9BFF" />
          </mesh>
        </Part>
      </Spin>
    </group>
  );
}

const MODEL = { drone: Drone, rover: Rover, turbine: Turbine };
const AIM: Record<Machine["id"], V> = { drone: [0, 1.2, 0], rover: [0, 1.3, 0.1], turbine: [0, 2.35, 0] };

export default function ExploreScene({ id, on, pick }: { id: Machine["id"]; on: string | null; pick: (id: string) => void }) {
  const Model = MODEL[id];
  return (
    <Canvas key={id} dpr={[1, 2]} camera={{ position: id === "turbine" ? [4.6, 3.4, 5.6] : [3.6, 3.1, 4.6], fov: 42 }}>
      <hemisphereLight args={["#FFFFFF", "#6F7BB5", 1.7]} />
      <directionalLight position={[5, 8, 4]} intensity={2.1} />
      <directionalLight position={[-6, 3, -4]} intensity={0.7} color="#9DB8FF" />
      <Ctx.Provider value={{ on, pick }}>
        <Model />
      </Ctx.Provider>
      <ContactShadows position={[0, 0, 0]} opacity={0.45} blur={2.2} scale={10} far={4} resolution={256} color="#0A1533" />
      <OrbitControls target={AIM[id]} enablePan={false} enableZoom={false} minPolarAngle={0.4} maxPolarAngle={1.55} />
    </Canvas>
  );
}
