"use client";

// Your SOLO in 3D: Pip, Echo, Skim or Sprig, the same models the younger side uses.

import { Suspense, useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { StandIn } from "@/components/lula/center/stand-in";
import { DRONE_BODIES, DRONE_GLOWS, droneColor, type DroneLook } from "@/lib/lula/drone";

/** About as big as a player's head (TJ, Dec 30 2026). */
const SIZE = 0.18;

function Model({ look }: { look: DroneLook }) {
  const file = useLoader(GLTFLoader, `/models/solo/${DRONE_BODIES[look.body].id}.glb`);
  const me = useRef<THREE.Group>(null);
  const color = droneColor(look);
  const glow = DRONE_GLOWS[look.glow].color;
  const { body, eyes, paints } = useMemo(() => {
    const body = file.scene.clone(true);
    const paints: THREE.Material[] = [];
    body.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const was = m.material as THREE.MeshStandardMaterial;
      m.material =
        was.name === "eye"
          ? new THREE.MeshBasicMaterial({ color: glow, toneMapped: false })
          : new THREE.MeshPhongMaterial({ color: was.name === "body" ? color : was.color, shininess: was.name === "body" ? 90 : 40, specular: "#555555" });
      paints.push(m.material);
    });
    return { body, eyes: body.getObjectByName("eyes"), paints };
  }, [file, color, glow]);
  useEffect(() => () => paints.forEach((p) => p.dispose()), [paints]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    // It looks around, tips its head, and blinks every few seconds.
    me.current!.rotation.set(Math.sin(t * 1.1) * 0.06, Math.sin(t * 0.7) * 0.2, Math.sin(t * 1.7) * 0.08);
    eyes?.scale.setY(t % 3.7 < 0.12 ? 0.1 : 1);
  });
  return (
    <group ref={me} scale={SIZE}>
      <primitive object={body} />
    </group>
  );
}

/** If the model can't load, the game goes on without it. */
export function SoloUnit({ look }: { look: DroneLook }) {
  return (
    <StandIn key={look.body} instead={null}>
      <Suspense fallback={null}>
        <Model look={look} />
      </Suspense>
    </StandIn>
  );
}
