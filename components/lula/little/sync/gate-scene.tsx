"use client";

// Four SOLOs at the city gate, one of them fake. A ring scans the one you pick.
// The fake loses its disguise and gets locked out; it never gets hurt.
// The gate comes from Franchise/launch_2027/keep_it_cool/art_02/cloud.py.

import { useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { SoloId } from "@/lib/lula/little/solo";
import { Model, useParts } from "./lands";
import { ease, frame, perUnit, pin, ToyCanvas, type StageProps } from "./toy-kit";

/** Seconds for the ring to go down and back up. */
export const SCAN = 0.95;
const { damp, clamp } = THREE.MathUtils;
export interface GateProps {
  solo: SoloId;
  fake: number;
  /** The one being checked. A new key scans again. */
  pick: { i: number; key: number } | null;
  caught: boolean;
  spotsRef: React.RefObject<(HTMLElement | null)[]>;
}
/** Four across, or two by two on a narrow screen. */
const seat = (i: number, tight: boolean): [number, number] => (tight ? [(i % 2) * 1.25 - 0.625, i < 2 ? 1.62 : -0.12] : [(i - 1.5) * 1.16, 0]);

function One({ i, solo, fake, pick, caught, still, spotsRef }: Omit<GateProps, "fake"> & { i: number; fake: boolean; still: boolean }) {
  const parts = useParts("cloud");
  const file = useLoader(GLTFLoader, `/models/solo/${solo}.glb`);
  const made = useMemo(() => {
    const body = file.scene.clone(true);
    const mats: { m: THREE.MeshPhongMaterial | THREE.MeshBasicMaterial; was: THREE.Color; bad: THREE.Color }[] = [];
    body.traverse((o) => {
      const x = o as THREE.Mesh;
      if (!x.isMesh) return;
      const old = x.material as THREE.MeshStandardMaterial;
      const eye = old.name === "eye";
      const m = eye ? new THREE.MeshBasicMaterial({ color: "#a8fff4" }) : new THREE.MeshPhongMaterial({ color: old.color, shininess: old.name === "body" ? 90 : 40, specular: "#666666" });
      x.material = m;
      mats.push({ m, was: m.color.clone(), bad: new THREE.Color(eye ? "#ff8a1f" : old.name === "body" ? "#4a5068" : "#2b3044") });
    });
    const box = new THREE.Box3().setFromObject(body);
    const size = box.getSize(new THREE.Vector3());
    return { body, mats, k: 0.78 / Math.max(size.x, size.y), mid: box.getCenter(new THREE.Vector3()), glow: new THREE.MeshBasicMaterial({ vertexColors: true }) };
  }, [file]);
  const kit = useRef(made);
  const all = useRef<THREE.Group>(null);
  const bot = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Group>(null);
  const shut = useRef<THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>>(null);
  const a = useRef({ key: 0, t: 9, bad: 0 });
  useFrame(({ clock, camera, size }, dt) => {
    const s = Math.min(dt, 0.05);
    const t = still ? 0 : clock.elapsedTime;
    const tight = size.width < size.height * 1.25;
    const [x, y] = seat(i, tight);
    all.current!.position.set(x, y, 0);
    const w = a.current;
    if (pick?.i === i && pick.key !== w.key) Object.assign(w, { key: pick.key, t: 0 });
    w.t += s;
    const scan = clamp(w.t / SCAN, 0, 1);
    ring.current!.visible = w.t < SCAN;
    ring.current!.position.y = 1.05 - Math.sin(ease(scan) * Math.PI) * 0.85;
    const show = caught && fake;
    w.bad = still ? Number(show) : damp(w.bad, show ? 1 : 0, 9, s);
    const m = kit.current;
    m.mats.forEach((q) => q.m.color.lerpColors(q.was, q.bad, w.bad));
    m.glow.color.setRGB(1, 1 - w.bad * 0.35, 1 - w.bad * 0.75);
    const shake = show && w.t < SCAN + 0.8 && !still ? Math.sin(t * 34) * 0.03 : 0;
    const good = w.t > SCAN && w.t < SCAN + 0.6 && !show ? Math.sin(((w.t - SCAN) / 0.6) * Math.PI) : 0;
    bot.current!.position.set(shake, 0.62 + Math.sin(t * 1.8 + i * 1.5) * 0.035 + good * 0.14, 0.05);
    bot.current!.rotation.set(0, Math.sin(t * 0.8 + i * 2) * 0.25, w.bad * Math.sin(t * 2) * 0.12);
    shut.current!.material.opacity = w.bad * (0.24 + Math.sin(t * 3) * 0.05);
    shut.current!.scale.y = Math.max(0.01, w.bad);
    pin(spotsRef.current[i], [x, y + 0.6, 0], camera, size, perUnit(camera, size) * (tight ? 1.2 : 1.12), perUnit(camera, size) * 1.62);
  });
  return (
    <group ref={all}>
      <Model parts={parts.gate} glow={made.glow} />
      <group ref={ring}>
        <Model parts={parts.scan} />
      </group>
      <group ref={bot}>
        <group scale={made.k} position={[-made.mid.x * made.k, -made.mid.y * made.k, -made.mid.z * made.k]}>
          <primitive object={made.body} />
        </group>
      </group>
      <mesh ref={shut} position={[0, 0.62, 0]}>
        <cylinderGeometry args={[0.4, 0.4, 1, 40, 1, true]} />
        <meshBasicMaterial color="#ffb347" transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
function Line4(props: GateProps & { still: boolean }) {
  useFrame(({ camera, size }) => {
    const tight = size.width < size.height * 1.25;
    frame(camera, size, tight ? 2.6 : 4.7, tight ? 3.7 : 1.95, tight ? 1.32 : 0.52, 0.1);
  });
  return [0, 1, 2, 3].map((i) => <One key={i} {...props} i={i} fake={i === props.fake} />);
}

export default function GateScene({ awake, onReady, ...props }: GateProps & StageProps) {
  return (
    <ToyCanvas awake={awake} onReady={onReady}>
      <hemisphereLight args={["#ffffff", "#8a7ae0", 1.5]} />
      <directionalLight position={[-2, 4, 5]} intensity={2} color="#fff3dc" />
      <Line4 {...props} />
    </ToyCanvas>
  );
}
