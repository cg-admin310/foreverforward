"use client";

// What the Weather Machine grew: a little garden that fills up one job at a
// time, and the weather a kid picked for the whole planet.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { finished } from "@/lib/lula/little/weather";
import { Model, useParts } from "@/components/lula/little/sync/lands";
import { Rainbow } from "@/components/lula/little/weather/stage";
import { HOUSE_SPOT } from "./clubhouse";
import { flatSpot, standOn, STORE_SPOT } from "./corner-store";
import { heightAt } from "./terrain";

const SPOT = flatSpot([STORE_SPOT, HOUSE_SPOT]);

export function WeatherGarden({ done, r, still }: { done: string[]; r: number; still: boolean }) {
  const kit = useParts("weather");
  const got = new Set(finished(done).map((p) => p.id));
  const turn = useMemo(() => standOn(SPOT), []);
  const ducks = useRef<THREE.Group>(null);
  const kite = useRef<THREE.Group>(null);
  const wings = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (still) return;
    const t = clock.elapsedTime;
    if (ducks.current) ducks.current.rotation.y = t * 0.4;
    if (kite.current) kite.current.position.set(0.1 + Math.sin(t) * 0.08, 1.25 + Math.sin(t * 1.7) * 0.06, 0);
    if (wings.current) wings.current.position.set(Math.cos(t * 0.7) * 0.6, 0.55 + Math.sin(t * 3) * 0.06, 0.2 + Math.sin(t * 0.9) * 0.4);
  });
  if (!got.size) return null;
  const put = (id: string, model: string, spots: [x: number, z: number, big: number, y?: number][]) =>
    got.has(id) &&
    spots.map(([x, z, k, y = 0], i) => (
      <group key={`${id}${i}`} position={[x, y, z]} scale={k}>
        <Model parts={kit[model]} />
      </group>
    ));
  return (
    <group position={SPOT.clone().multiplyScalar(r * (1.008 + heightAt(SPOT)))} quaternion={turn} scale={0.3 * r}>
      <Model parts={kit.patch} />
      {got.has("pond") && (
        <group position={[-0.42, 0, 0.35]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.035, 0]}>
            <circleGeometry args={[0.37, 32]} />
            <meshStandardMaterial color="#2f9be0" roughness={0.1} />
          </mesh>
          <group ref={ducks}>
            {[0, 1].map((i) => (
              <group key={i} position={[i ? -0.17 : 0.17, -0.03, 0]} rotation={[0, i ? 0 : Math.PI, 0]} scale={i ? 0.5 : 0.75}>
                <Model parts={kit.duck} />
              </group>
            ))}
          </group>
        </group>
      )}
      {put("sunflowers", "sunflower4", [[0.2, 0.62, 0.7], [0.42, 0.55, 0.6], [0.05, 0.75, 0.55]])}
      {got.has("snow") && (
        <group position={[0.35, 0, -0.42]}>
          <Model parts={kit.peak} />
        </group>
      )}
      {got.has("kites") && (
        <group ref={kite} position={[0.1, 1.25, 0]} scale={0.9}>
          <Model parts={kit.kite0} />
        </group>
      )}
      {(got.has("oops") || got.has("thaw")) && (
        <group position={[-0.1, 0, 0.08]} scale={0.38}>
          {got.has("oops") && <Model parts={kit.tree} />}
          {got.has("oops") && (
            <group position={[-2.2, 1.6, -1.2]} scale={1.3}>
              <Model parts={kit.bird} />
            </group>
          )}
          {got.has("thaw") && <Model parts={kit.house} />}
        </group>
      )}
      {put("beans", "bean4", [[0.62, 0.3, 0.55], [0.75, 0.15, 0.5]])}
      {put("seeds", "wild2", [[-0.7, -0.2, 0.7], [0, 0.45, 0.7], [0.75, 0.42, 0.7], [-0.85, 0.05, 0.6], [0.3, 0.3, 0.6]])}
      {got.has("clues") && (
        <group ref={wings} position={[0.5, 0.55, 0.3]} scale={0.9}>
          <Model parts={kit.butterfly} />
        </group>
      )}
    </group>
  );
}

const DROPS = 90;
/** Rain, snow, a breeze or a rainbow, over the side you're looking at. */
export function PlanetSky({ sky, r, still }: { sky: string; r: number; still: boolean }) {
  const kit = useParts("weather");
  const drops = useRef<THREE.InstancedMesh>(null);
  const puffs = useRef<(THREE.Group | null)[]>([]);
  const tmp = useRef(new THREE.Object3D());
  const wet = sky === "rain" || sky === "snow";
  const curl = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.5, 0, 0], [0, 0.04, 0.05], [0.4, 0, 0], [0.55, 0.12, 0], [0.42, 0.2, 0]].map((p) => new THREE.Vector3(...p))), 24, 0.012, 6), []);
  const HANG: [number, number, number][] = [[-0.75, 1.2, 0.55], [0.7, 1.15, 0.6], [0, 1.4, 0.3]];
  useFrame(({ clock }) => {
    const t = still ? 0 : clock.elapsedTime;
    puffs.current.forEach((g, i) => {
      if (!g) return;
      if (wet) g.position.set(HANG[i][0] * r + Math.sin(t * 0.4 + i * 2) * 0.05, HANG[i][1] * r, HANG[i][2] * r);
      else {
        const k = ((still ? 0.45 : t * 0.16) + i * 0.33) % 1;
        g.position.set((k * 2.6 - 1.3) * r, (0.75 - i * 0.55) * r, r * 1.02);
        g.scale.setScalar(Math.sin(k * Math.PI));
      }
    });
    const m = drops.current;
    if (!m) return;
    const speed = sky === "rain" ? 1.3 : 0.28;
    for (let i = 0; i < DROPS; i++) {
      const [x, y, z] = HANG[i % 3];
      const k = (((i * 0.618) % 1) + t * speed) % 1;
      const o = tmp.current;
      const a = i * 2.39996;
      o.position.set(x * r + Math.cos(a) * 0.26 * r * Math.sqrt(i / DROPS), (y - 0.08) * r - k * 0.75 * r, z * r + Math.sin(a) * 0.14 * r);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  if (sky === "rainbow")
    return (
      <group scale={r * 0.62} position={[0, 0.25 * r, -0.2 * r]}>
        <Rainbow on still={still} />
      </group>
    );
  if (sky === "breeze")
    return [0, 1, 2].map((i) => (
      <group key={i} ref={(o) => void (puffs.current[i] = o)}>
        <mesh geometry={curl} scale={r}>
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      </group>
    ));
  if (!wet) return null;
  return (
    <>
      {HANG.map((_, i) => (
        <group key={i} ref={(o) => void (puffs.current[i] = o)} scale={0.36 * r}>
          <Model parts={sky === "rain" ? kit.gray : kit.cloud} />
        </group>
      ))}
      <instancedMesh key={sky} ref={drops} args={[undefined, undefined, DROPS]} frustumCulled={false}>
        {sky === "rain" ? <capsuleGeometry args={[0.007 * r, 0.05 * r, 2, 5]} /> : <icosahedronGeometry args={[0.016 * r, 1]} />}
        <meshBasicMaterial color={sky === "rain" ? "#7cc4ff" : "#ffffff"} />
      </instancedMesh>
    </>
  );
}
