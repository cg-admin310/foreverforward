"use client";

// The store a kid opened, on dry land, with a customer out front.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { openShop, PAINTS } from "@/lib/lula/little/store";
import { LostBot } from "@/components/lula/little/rescue/cast";
import { Model, useParts } from "@/components/lula/little/sync/lands";
import { standOn, useLand } from "./land";

export default function CornerStore({ store, r, still, visits }: { store: string; r: number; still: boolean; /** How many days they've finished. */ visits: number }) {
  const kit = useParts("store");
  const shop = openShop(store);
  const color = PAINTS[shop?.paint ?? 0][1];
  const paint = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.5, envMapIntensity: 0.35 }), [color]);
  const land = useLand();
  const spot = land.store;
  const turn = useMemo(() => standOn(spot), [spot]);
  const pal = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (pal.current && !still) pal.current.position.x = -0.1 + Math.sin(clock.elapsedTime * 0.6) * 0.3;
  });
  if (!shop) return null;
  return (
    <group position={spot.clone().multiplyScalar(r * (1.0 + land.height(spot)))} quaternion={turn} scale={0.3 * r}>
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
