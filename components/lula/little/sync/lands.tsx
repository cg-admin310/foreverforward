"use client";

// The sky islands and the big fans, modelled in Blender. The files that make
// them are in Franchise/launch_2027/keep_it_cool/art_02.

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

type Kind = "paint" | "metal" | "glass" | "leaf" | "glow";
export type Part = [kind: Kind, geometry: THREE.BufferGeometry];
export type LandName = "city" | "home" | "small" | "park" | "wind" | "night" | "fan" | "block" | "pc" | "robot" | "cloud" | "factory" | "rescue" | "store" | "club" | "weather";

// Every model shares the same five surfaces, so there is little for the graphics chip to switch.
const skin = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
const SKINS: Record<Kind, THREE.Material> = {
  paint: skin({ roughness: 0.62, envMapIntensity: 0.35 }),
  metal: skin({ roughness: 0.28, metalness: 0.7, envMapIntensity: 1.1 }),
  glass: skin({ roughness: 0.07, metalness: 0.45, envMapIntensity: 1.5 }),
  leaf: skin({ roughness: 0.85, envMapIntensity: 0.25 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
};

const read = (l: THREE.Loader) => void (l as GLTFLoader).setMeshoptDecoder(MeshoptDecoder);
const address = (name: LandName) => `/models/full-sync/${name}.glb`;
/** Each named model in the file, as geometry sorted by surface. */
export function useParts(name: LandName) {
  const file = useLoader(GLTFLoader, address(name), read);
  return useMemo(() => {
    const out: Record<string, Part[]> = {};
    file.scene.updateMatrixWorld(true);
    for (const top of file.scene.children) {
      const list: Part[] = (out[top.name] = []);
      top.traverse((o) => {
        const m = o as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
        if (m.isMesh) list.push([m.material.name.replace("K_", "").split(".")[0] as Kind, m.geometry.clone().applyMatrix4(m.matrixWorld)]);
      });
    }
    return out;
  }, [file]);
}

/** `glow` swaps just the lit pieces. `every` paints the whole thing with one material. */
export function Model({ parts, glow, every }: { parts: Part[]; glow?: THREE.Material; every?: THREE.Material }) {
  return parts.map(([kind, geometry], i) => <mesh key={i} geometry={geometry} material={every ?? (kind === "glow" && glow ? glow : SKINS[kind])} />);
}

/** A whole island. */
export function Land({ name }: { name: Exclude<LandName, "fan" | "block" | "pc" | "robot" | "cloud" | "factory" | "rescue" | "store" | "club" | "weather"> }) {
  return <Model parts={useParts(name)[name]} />;
}

/** A fan in its white housing. `spin` is the part that turns. */
export function BigFan({ spin }: { spin: (g: THREE.Group | null) => void }) {
  const parts = useParts("fan");
  return (
    <>
      <Model parts={parts.fan} />
      <group ref={spin}>
        <Model parts={parts.blades} />
      </group>
      <mesh position={[0, 0, 0.085]}>
        <torusGeometry args={[0.8, 0.035, 10, 56]} />
        <meshBasicMaterial color="#3fe0cf" />
      </mesh>
    </>
  );
}

/** Something for glass and gold to reflect. */
export function Shine({ soft = 1 }: { soft?: number }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const maker = new THREE.PMREMGenerator(gl);
    const made = maker.fromScene(new RoomEnvironment(), 0.04);
    Object.assign(scene, { environment: made.texture, environmentIntensity: soft });
    maker.dispose();
    return () => made.dispose();
  }, [gl, scene, soft]);
  return null;
}

/** The city at night. When the computer turns on, Wi-Fi rises off all ten towers. */
export function NightCity({ online, still }: { online: boolean; still: boolean }) {
  const parts = useParts("night");
  const made = useMemo(
    () => ({
      lit: new THREE.MeshBasicMaterial({ vertexColors: true }),
      arcs: [0.1, 0.18, 0.26].map((r) => new THREE.TorusGeometry(r, 0.022, 8, 24, Math.PI * 0.5).rotateZ(Math.PI * 0.25)),
      waves: Array.from({ length: 10 }, () => [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: "#7ff4f8", transparent: true, opacity: 0, depthWrite: false }))),
    }),
    []
  );
  const kit = useRef(made);
  const up = useRef(0);
  useFrame(({ clock }, dt) => {
    up.current = still ? Number(online) : THREE.MathUtils.clamp(up.current + (online ? 1 : -4) * Math.min(dt, 0.05) * 0.5, 0, 1);
    kit.current.waves.forEach((w, i) =>
      w.forEach((m, k) => {
        const v = THREE.MathUtils.smoothstep(up.current * 1.6 - i * 0.06, 0, 0.3);
        m.opacity = v * (still ? 1 : 0.35 + 0.65 * THREE.MathUtils.smoothstep(Math.sin(clock.elapsedTime * 2.4 - k * 0.85 + i), -0.4, 0.5));
      })
    );
  });
  return (
    <>
      <Model parts={parts.night} />
      {made.waves.map((w, i) => {
        const big = 0.9 + 0.24 * Math.sin(((i + 0.5) / 10) * Math.PI);
        return (
          <group key={i} position={[(i - 4.5) * 0.56, 0.02, i % 2 ? 0.25 : -0.3]}>
            <group rotation={[0, i * 1.1, 0]} scale={big}>
              <Model parts={parts[`t${(i * 3 + 1) % 5}`]} glow={made.lit} />
            </group>
            <group position={[0, 1.5 * big, 0]}>
              {w.map((m, k) => (
                <mesh key={k} geometry={made.arcs[k]} material={m} renderOrder={5} />
              ))}
            </group>
          </group>
        );
      })}
    </>
  );
}
