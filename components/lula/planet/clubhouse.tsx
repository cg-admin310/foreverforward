"use client";

// The detective clubhouse, on dry land across from the store, with a club
// member out front.

import { useMemo } from "react";
import * as THREE from "three";
import { openHouse, PAINTS } from "@/lib/lula/little/club";
import { Badge, Pal } from "@/components/lula/little/club/pal";
import { Model, useParts } from "@/components/lula/little/sync/lands";
import { flatSpot, standOn, STORE_SPOT } from "./corner-store";
import { heightAt } from "./terrain";

export const HOUSE_SPOT = flatSpot([STORE_SPOT]);
const SPOT = HOUSE_SPOT;

export default function Clubhouse({ club, r, still, cases }: { club: string; r: number; still: boolean; /** How many they've solved. */ cases: number }) {
  const kit = useParts("club");
  const house = openHouse(club);
  const color = PAINTS[house?.paint ?? 0][1];
  const paint = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.5, envMapIntensity: 0.35 }), [color]);
  const turn = useMemo(() => standOn(SPOT), []);
  if (!house) return null;
  return (
    <group position={SPOT.clone().multiplyScalar(r * (1 + heightAt(SPOT)))} quaternion={turn} scale={0.3 * r}>
      <Model parts={kit.house} />
      <Model parts={kit.trim_house} every={paint} />
      <group position={[0, 1.3, 0.33]} scale={0.18}>
        <Badge house={house} />
      </group>
      {cases > 0 && (
        <group position={[0.42, 0, 0.72]} rotation={[0, -0.3, 0]} scale={0.36}>
          <Pal who={(cases - 1) % 6} still={still} />
        </group>
      )}
    </group>
  );
}
