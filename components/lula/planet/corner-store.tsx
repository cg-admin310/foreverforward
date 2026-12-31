"use client";

// The store a kid opened, on dry land, with a customer out front.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { openShop, PAINTS } from "@/lib/lula/little/store";
import { LostBot } from "@/components/lula/little/rescue/cast";
import { Model, useParts } from "@/components/lula/little/sync/lands";
import { WALKS } from "./robots";
import { heightAt } from "./terrain";

/** The flattest dry spot that no robot strolls through. */
export function flatSpot(taken: THREE.Vector3[] = []) {
  let [best, at] = [Infinity, new THREE.Vector3(0, 1, 0)];
  for (let i = 0; i < 900; i++) {
    const y = 0.75 - (i / 900) * 0.6;
    const a = i * 2.39996;
    const s = Math.sqrt(1 - y * y);
    const mid = new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s);
    const h = Array.from({ length: 8 }, (_, k) => heightAt(mid.clone().add(new THREE.Vector3(Math.cos(k * 0.785), 0, Math.sin(k * 0.785)).multiplyScalar(0.14)).normalize()));
    if (Math.min(...h) < 0.015 || WALKS.some((w) => w.mid.distanceTo(mid) < 0.42) || taken.some((t) => t.distanceTo(mid) < 0.75)) continue;
    const rough = Math.max(...h) - Math.min(...h);
    if (rough < best) [best, at] = [rough, mid];
  }
  return at;
}
export const STORE_SPOT = flatSpot();
const SPOT = STORE_SPOT;
/** Upright there, with the door looking out, away from the top of the planet. */
export function standOn(spot: THREE.Vector3) {
  const down = new THREE.Vector3(0, -1, 0).addScaledVector(spot, spot.y).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(spot, down), spot, down));
}

export default function CornerStore({ store, r, still, visits }: { store: string; r: number; still: boolean; /** How many days they've finished. */ visits: number }) {
  const kit = useParts("store");
  const shop = openShop(store);
  const color = PAINTS[shop?.paint ?? 0][1];
  const paint = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.5, envMapIntensity: 0.35 }), [color]);
  const turn = useMemo(() => standOn(SPOT), []);
  const pal = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (pal.current && !still) pal.current.position.x = -0.1 + Math.sin(clock.elapsedTime * 0.6) * 0.3;
  });
  if (!shop) return null;
  return (
    <group position={SPOT.clone().multiplyScalar(r * (1.0 + heightAt(SPOT)))} quaternion={turn} scale={0.3 * r}>
      <Model parts={kit.shop} />
      <Model parts={kit.trim_shop} every={paint} />
      <Model parts={kit.awn} />
      {visits > 0 && (
        <group ref={pal} position={[-0.1, -0.02, 0.85]} scale={0.42}>
          <LostBot who={(visits * 3) % 10} still={still} />
        </group>
      )}
    </group>
  );
}
