"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { useReducedMotion } from "framer-motion";
import type { Dials, Machine } from "@/lib/lula/machines";
import { Drone, Rover, Turbine } from "./models";
import { Car, Rocket } from "./models-two";
import { ShopCtx, type V } from "./parts";

const MODEL = { drone: Drone, rover: Rover, turbine: Turbine, rocket: Rocket, car: Car };
/** Where to look, and where from. Apart, it backs up and looks `up` a little higher so everything still fits. */
const VIEW: Record<Machine["id"], { aim: V; from: V; back: number; up: number }> = {
  drone: { aim: [0, 1.35, 0], from: [3.3, 3.0, 4.5], back: 1.4, up: 0.1 },
  rover: { aim: [0, 1.5, 0.1], from: [4.3, 3.3, 5.1], back: 1.4, up: 0.95 },
  turbine: { aim: [0, 2.6, 0], from: [5.4, 3.6, 6.2], back: 1.22, up: 0.2 },
  rocket: { aim: [0, 2.55, 0], from: [4.4, 3.5, 6.9], back: 1.24, up: 0.6 },
  car: { aim: [0, 0.8, 0], from: [4.1, 2.5, 4.6], back: 1.35, up: 0.55 },
};

function View({ id, apart }: { id: Machine["id"]; apart: number }) {
  const controls = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const { camera, size } = useThree();
  const { aim, from, back, up } = VIEW[id];
  // A narrow phone needs to stand back a little to fit the same machine.
  const fit = Math.max(1, 1.15 / (size.width / size.height));
  // Which way they've turned it is kept; how far back we stand is ours.
  useEffect(() => {
    const c = controls.current!;
    const way = camera.position.clone().sub(c.target).normalize();
    const far = Math.hypot(from[0] - aim[0], from[1] - aim[1], from[2] - aim[2]) * fit * (1 + (back - 1) * apart);
    c.target.set(aim[0], aim[1] + up * apart, aim[2]);
    camera.position.copy(c.target).addScaledVector(way, far);
    c.update();
  }, [camera, aim, from, back, up, fit, apart]);
  return <OrbitControls ref={controls} enablePan={false} enableZoom={false} minPolarAngle={0.35} maxPolarAngle={1.55} />;
}

export default function ExploreScene({ id, on, pick, apart, dials, ranAt }: { id: Machine["id"]; on: string | null; pick: (id: string) => void; apart: number; dials: Dials; ranAt: number | null }) {
  const calm = !!useReducedMotion();
  const Model = MODEL[id];
  const shop = useMemo(() => ({ on, pick, apart, dials, calm, clock: () => (ranAt === null ? null : (performance.now() - ranAt) / 1000) }), [on, pick, apart, dials, calm, ranAt]);
  return (
    <Canvas key={id} shadows="percentage" dpr={[1, 1.75]} camera={{ position: VIEW[id].from.map((v, i) => v - VIEW[id].aim[i]) as V, fov: 40 }} onCreated={({ gl }) => void gl.domElement.style.setProperty("touch-action", "pan-y")}>
      <hemisphereLight args={["#FFFFFF", "#6F7BB5", 0.9]} />
      <directionalLight position={[5, 9, 5]} intensity={2.3} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0005} shadow-normalBias={0.02}>
        <orthographicCamera attach="shadow-camera" args={[-5, 5, 6, -4, 0.5, 22]} />
      </directionalLight>
      <directionalLight position={[-6, 4, -5]} intensity={1.3} color="#BFD0FF" />
      {/* Something for the metal to reflect. */}
      <Environment resolution={64} frames={1}>
        <color attach="background" args={["#7F93CF"]} />
        <Lightformer intensity={2.2} position={[0, 6, 1]} rotation-x={Math.PI / 2} scale={[9, 6, 1]} />
        <Lightformer intensity={1.5} position={[-6, 2, 3]} rotation-y={Math.PI / 2} scale={[6, 3, 1]} />
        <Lightformer intensity={1} color="#FFDFA6" position={[6, 2, -2]} rotation-y={-Math.PI / 2} scale={[6, 3, 1]} />
      </Environment>
      <ShopCtx.Provider value={shop}>
        <Model />
      </ShopCtx.Provider>
      {id !== "rocket" && <ContactShadows position={[0, 0.002, 0]} opacity={0.5} blur={2.4} scale={12} far={4} resolution={256} color="#0A1533" />}
      <View id={id} apart={apart} />
    </Canvas>
  );
}
