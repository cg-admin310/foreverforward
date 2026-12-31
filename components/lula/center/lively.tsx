"use client";

// A player outside: the body, plus the lean, tuck and spin of whatever they're doing.
// You and your friends are drawn the same way, from one number: see parkour.ts.

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { actName, floorUnder, ROLL_TIME } from "@/lib/lula/parkour";
import { Character } from "./character";
import { noAct } from "./teen";

const near = THREE.MathUtils.damp;
const set = <T extends object>(o: T, v: Partial<T>) => void Object.assign(o, v);

export function Lively({ doing, ...p }: Omit<React.ComponentProps<typeof Character>, "act"> & { doing: React.RefObject<number> }) {
  const root = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const shade = useRef<THREE.Mesh>(null);
  const act = useRef(noAct());
  const now = useRef({ wall: 0, spin: 0, left: 0, was: "" as string, climb: 0, turn: 0, r: 0, bank: 0 });
  const at = useRef(new THREE.Vector3());
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05);
    const name = actName(doing.current);
    const n = now.current;
    const a = act.current;
    const rolling = name === "rollLeft" || name === "rollRight";
    if (rolling && n.was !== name) set(n, { left: ROLL_TIME });
    const dive = name === "dive" || n.left > 0;
    const body = root.current!.parent!;
    const by = Math.atan2(Math.sin(body.rotation.y - n.r), Math.cos(body.rotation.y - n.r)) / Math.max(dt, 0.004);
    set(n, {
      was: name,
      r: body.rotation.y,
      // Lean into turns, as much as the speed asks for.
      bank: near(n.bank, dive ? THREE.MathUtils.clamp(by * -0.28, -0.6, 0.6) : 0, 5, dt),
      left: Math.max(0, n.left - dt),
      spin: n.left > 0 ? (name === "rollLeft" || n.turn < 0 ? -1 : 1) * Math.PI * 2 * (1 - n.left / ROLL_TIME) : 0,
      turn: name === "rollLeft" ? -1 : name === "rollRight" ? 1 : n.turn,
      wall: near(n.wall, name === "wallLeft" ? 1 : name === "wallRight" ? -1 : 0, 13, dt),
      climb: near(n.climb, name === "climb" ? 1 : 0, 14, dt),
    });
    set(a, {
      jump: near(a.jump, name === "jump" ? 1 : 0, 12, dt),
      vault: near(a.vault, name === "vault" ? 1 : name === "climb" ? 0.8 : 0, 15, dt),
      slide: near(a.slide, name === "slide" ? 1 : 0, 15, dt),
      dive: near(a.dive, dive ? 1 : 0, 5, dt),
    });
    const t = tilt.current!;
    t.rotation.set(a.dive * 1.2 - a.slide * 0.98 + a.vault * 0.4 * (1 - n.climb), n.spin - a.slide * 0.75, n.wall * 0.46 - a.vault * 0.5 * (1 - n.climb) + n.bank);
    t.position.y = 1.05 - a.slide * 0.62 + a.vault * 0.2;
    // A shadow on whatever's under you, so a landing is easy to judge.
    root.current!.getWorldPosition(at.current);
    const f = floorUnder(at.current.x, at.current.y, at.current.z);
    const up = at.current.y - f;
    shade.current!.position.y = 0.05 - up;
    shade.current!.visible = up < 16;
    shade.current!.scale.setScalar(1 + up * 0.09);
    (shade.current!.material as THREE.MeshBasicMaterial).opacity = 0.42 * (1 - up / 18);
  });
  return (
    <group ref={root}>
      <group ref={tilt} position={[0, 1.05, 0]}>
        <group position={[0, -1.05, 0]}>
          <Character {...p} act={act} />
        </group>
      </group>
      <mesh ref={shade} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.46, 20]} />
        <meshBasicMaterial color="#1B1233" transparent opacity={0.4} depthWrite={false} />
      </mesh>
    </group>
  );
}
