"use client";

// A player, built from simple shapes: six skin tones, eight hairstyles.

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BOTTOMS, JETS, SHOES, SKIN, TOPS, type Look, type Wear } from "@/lib/lula/catalog";
import { Sign } from "@/components/lula/sign";

const HAIR_COLOR = "#17110E";

function Hair({ style }: { style: number }) {
  const m = <meshLambertMaterial color={HAIR_COLOR} />;
  const cap = (
    <mesh position={[0, 0.07, -0.02]}>
      <sphereGeometry args={[0.305, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.46]} />
      {m}
    </mesh>
  );
  const strands = (n: number, len: number, r: number, from: number) =>
    Array.from({ length: n }, (_, i) => {
      const a = from + ((Math.PI * 2 - from * 2) * i) / (n - 1);
      return (
        <mesh key={i} position={[Math.sin(a) * 0.28, 0.12 - len / 2, Math.cos(a) * 0.27]}>
          <capsuleGeometry args={[r, len, 3, 6]} />
          {m}
        </mesh>
      );
    });
  switch (style) {
    case 0:
      return cap;
    case 1:
      return (
        <mesh position={[0, 0.24, -0.14]}>
          <icosahedronGeometry args={[0.42, 2]} />
          {m}
        </mesh>
      );
    case 2:
      return (
        <>
          {cap}
          {[-0.27, 0.27].map((x) => (
            <mesh key={x} position={[x, 0.31, -0.03]}>
              <icosahedronGeometry args={[0.2, 2]} />
              {m}
            </mesh>
          ))}
        </>
      );
    case 3:
      return (
        <>
          {cap}
          {strands(15, 0.36, 0.045, 0.85)}
        </>
      );
    case 4:
      return (
        <>
          {cap}
          {strands(17, 0.66, 0.028, 0.95)}
        </>
      );
    case 5:
      return (
        <>
          {cap}
          <mesh position={[0, 0.34, -0.02]}>
            <cylinderGeometry args={[0.28, 0.27, 0.34, 18]} />
            {m}
          </mesh>
        </>
      );
    case 6:
      return (
        <group>
          <mesh position={[0, 0.03, -0.05]} scale={[1.08, 1.12, 1.04]}>
            <sphereGeometry args={[0.32, 20, 16]} />
            <meshLambertMaterial color="#6F9BFF" />
          </mesh>
          <mesh position={[0, -0.3, 0]}>
            <coneGeometry args={[0.36, 0.34, 18]} />
            <meshLambertMaterial color="#6F9BFF" />
          </mesh>
        </group>
      );
    default:
      return (
        <>
          {cap}
          <mesh position={[0, -0.14, -0.17]}>
            <boxGeometry args={[0.5, 0.52, 0.18]} />
            {m}
          </mesh>
        </>
      );
  }
}

const STAR = (() => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const [r, a] = [i % 2 ? 0.055 : 0.13, (i * Math.PI) / 5];
    s[i ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r);
  }
  return s.closePath();
})();
/** What's on the front of a top. The chest is a capsule 0.3 wide, squashed to 0.72 deep. */
function Print({ wear }: { wear: Wear }) {
  const ink = wear.ink ?? "#FFFFFF";
  const front = 0.223;
  const text = wear.print === "ff" ? "FF" : wear.print === "lula" ? "LULA" : wear.print === "number" ? "23" : null;
  return (
    <>
      {wear.hood && (
        <mesh position={[0, 1.44, -0.08]} rotation={[Math.PI / 2 - 0.35, 0, 0]} scale={[1, 0.85, 1]}>
          <torusGeometry args={[0.21, 0.075, 10, 24]} />
          <meshLambertMaterial color={wear.color} />
        </mesh>
      )}
      {text && <Sign text={text} width={text.length > 2 ? 0.38 : 0.3} height={text.length > 2 ? 0.17 : 0.24} color={ink} size={0.92} position={[0, 1.18, front]} />}
      {wear.print === "star" && (
        <mesh position={[0, 1.16, front]}>
          <shapeGeometry args={[STAR]} />
          <meshBasicMaterial color={ink} toneMapped={false} />
        </mesh>
      )}
      {wear.print === "zip" && (
        <mesh position={[0, 1.08, 0.2]}>
          <boxGeometry args={[0.035, 0.6, 0.05]} />
          <meshLambertMaterial color={ink} />
        </mesh>
      )}
      {wear.print === "stripe" &&
        [0.95, 1.1, 1.25].map((y) => (
          <mesh key={y} position={[0, y, 0]} scale={[1, 1, 0.73]}>
            <cylinderGeometry args={[0.304, 0.304, 0.065, 28, 1, true]} />
            <meshLambertMaterial color={ink} />
          </mesh>
        ))}
      {wear.print === "split" && (
        <mesh position={[0, 1.08, 0]} scale={[1, 1, 0.73]}>
          <cylinderGeometry args={[0.305, 0.305, 0.37, 16, 1, true, 0, Math.PI]} />
          <meshLambertMaterial color={ink} side={THREE.DoubleSide} />
        </mesh>
      )}
    </>
  );
}

/** The pack on your back. The flames show while you're flying. */
export function JetPack({ jet, flying }: { jet: number; flying?: React.RefObject<boolean> }) {
  const wear = JETS[jet] ?? JETS[0];
  const fire = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = fire.current!;
    g.visible = !!flying?.current;
    g.scale.y = 1 + Math.sin(clock.elapsedTime * 38) * 0.18;
  });
  return (
    <group position={[0, 1.1, -0.34]}>
      <mesh>
        <boxGeometry args={[0.16, 0.4, 0.16]} />
        <meshLambertMaterial color="#0F1E45" />
      </mesh>
      {[-0.16, 0.16].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh>
            <capsuleGeometry args={[0.115, 0.34, 6, 14]} />
            <meshLambertMaterial color={wear.color} />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.119, 0.119, 0.07, 16]} />
            <meshBasicMaterial color={wear.ink} toneMapped={false} />
          </mesh>
          <mesh position={[0, -0.32, 0]}>
            <cylinderGeometry args={[0.07, 0.105, 0.12, 14]} />
            <meshLambertMaterial color="#39456E" />
          </mesh>
        </group>
      ))}
      <group ref={fire} position={[0, -0.38, 0]} visible={false}>
        {[-0.16, 0.16].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh position={[0, -0.26, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.095, 0.52, 12]} />
              <meshBasicMaterial color="#FF8A3C" transparent opacity={0.8} depthWrite={false} toneMapped={false} />
            </mesh>
            <mesh position={[0, -0.14, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.055, 0.28, 10]} />
              <meshBasicMaterial color="#FFF3B8" toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

interface CharacterProps {
  look: Look;
  walking: React.RefObject<boolean>;
  /** Give them a jet pack to wear. */
  pack?: boolean;
  flying?: React.RefObject<boolean>;
  sitting?: React.RefObject<boolean>;
  /** A throw or a swing: 0 is at rest, 1 is arm up and out. */
  reach?: React.RefObject<number>;
}
/** Reads its refs every frame, so moving never re-renders the character. */
export function Character({ look, walking, pack, flying, sitting, reach }: CharacterProps) {
  const skin = SKIN[look.skin];
  const wear = TOPS[look.top];
  const top = wear.color;
  const pants = BOTTOMS[look.bottom].color;
  const shoe = SHOES[look.shoes].color;
  const legs = useRef<(THREE.Group | null)[]>([]);
  const arms = useRef<(THREE.Group | null)[]>([]);
  const body = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const swing = useRef(0);
  const air = useRef(0);
  const sit = useRef(0);
  const t = useRef(0);
  useFrame((_, dt) => {
    const up = !!flying?.current;
    const go = walking.current && !up ? 1 : 0;
    t.current += dt * (go ? 10 : 2);
    const k = Math.min(1, dt * 10);
    swing.current += (go - swing.current) * k;
    air.current += ((up ? 1 : 0) - air.current) * k;
    sit.current += ((sitting?.current ? 1 : 0) - sit.current) * k;
    const s = Math.sin(t.current) * swing.current;
    const [a, q, r] = [air.current, sit.current, reach?.current ?? 0];
    legs.current.forEach((l, i) => l && (l.rotation.x = (i ? -1 : 1) * s * 0.75 + a * (0.35 + (i ? 0.18 : 0) + Math.sin(t.current * 1.6 + i) * 0.06) - q * 1.5));
    arms.current.forEach((l, i) => {
      if (!l) return;
      l.rotation.x = (i ? 1 : -1) * s * 0.65 - q * 0.7 - (i ? 0 : r * 2.6);
      l.rotation.z = (i ? 0.12 : -0.12) * (1 + a * 3);
    });
    const b = body.current!;
    b.position.y = Math.abs(Math.cos(t.current)) * 0.05 * swing.current + Math.sin(t.current) * 0.008 * (1 - swing.current) - q * 0.12;
    b.rotation.x = a * (walking.current ? 0.4 : 0.06);
    shadow.current!.visible = a < 0.5;
  });
  return (
    <group>
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <circleGeometry args={[0.42, 20]} />
        <meshBasicMaterial color="#050B1E" transparent opacity={0.35} depthWrite={false} />
      </mesh>
      <group ref={body}>
        {[-0.15, 0.15].map((x, i) => (
          <group key={x} ref={(g) => void (legs.current[i] = g)} position={[x, 0.78, 0]}>
            <mesh position={[0, -0.32, 0]}>
              <capsuleGeometry args={[0.125, 0.44, 4, 10]} />
              <meshLambertMaterial color={pants} />
            </mesh>
            <mesh position={[0, -0.69, 0.06]}>
              <boxGeometry args={[0.23, 0.16, 0.4]} />
              <meshLambertMaterial color={shoe} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 1.08, 0]} scale={[1, 1, 0.72]}>
          <capsuleGeometry args={[0.3, 0.36, 5, 16]} />
          <meshLambertMaterial color={top} />
        </mesh>
        <Print wear={wear} />
        {pack && <JetPack jet={look.jet} flying={flying} />}
        {[-0.38, 0.38].map((x, i) => (
          <group key={x} ref={(g) => void (arms.current[i] = g)} position={[x, 1.32, 0]} rotation={[0, 0, x > 0 ? 0.12 : -0.12]}>
            <mesh position={[0, -0.19, 0]}>
              <capsuleGeometry args={[0.095, 0.28, 4, 10]} />
              <meshLambertMaterial color={top} />
            </mesh>
            <mesh position={[0, -0.45, 0]}>
              <sphereGeometry args={[0.1, 12, 10]} />
              <meshLambertMaterial color={skin} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 1.55, 0]}>
          <cylinderGeometry args={[0.1, 0.12, 0.16, 10]} />
          <meshLambertMaterial color={skin} />
        </mesh>
        <group position={[0, 1.83, 0]}>
          <mesh>
            <sphereGeometry args={[0.29, 24, 18]} />
            <meshLambertMaterial color={skin} />
          </mesh>
          {[-0.1, 0.1].map((x) => (
            <mesh key={x} position={[x, 0.0, 0.265]} scale={[1, 1.35, 0.5]}>
              <sphereGeometry args={[0.035, 10, 8]} />
              <meshBasicMaterial color="#120D0B" />
            </mesh>
          ))}
          <mesh position={[0, -0.1, 0.262]} rotation={[0.35, 0, Math.PI]}>
            <torusGeometry args={[0.06, 0.012, 6, 14, Math.PI]} />
            <meshBasicMaterial color="#3A1712" />
          </mesh>
          <Hair style={look.hair} />
          {look.extra === 1 &&
            [-0.1, 0.1].map((x) => (
              <mesh key={x} position={[x, 0, 0.29]}>
                <torusGeometry args={[0.075, 0.014, 8, 20]} />
                <meshBasicMaterial color="#FFC93C" />
              </mesh>
            ))}
          {look.extra === 6 && (
            <group position={[0, 0.01, 0.285]}>
              {[-0.105, 0.105].map((x) => (
                <mesh key={x} position={[x, 0, 0]}>
                  <boxGeometry args={[0.17, 0.12, 0.05]} />
                  <meshLambertMaterial color="#10131F" />
                </mesh>
              ))}
              <mesh position={[0, 0.03, 0]}>
                <boxGeometry args={[0.1, 0.025, 0.04]} />
                <meshLambertMaterial color="#FFC93C" />
              </mesh>
            </group>
          )}
          {look.extra === 4 && (
            <mesh position={[0, 0.62, 0]} rotation={[Math.PI / 2 - 0.15, 0, 0]}>
              <torusGeometry args={[0.24, 0.035, 10, 32]} />
              <meshBasicMaterial color="#FFE68A" toneMapped={false} />
            </mesh>
          )}
          {look.extra === 2 && (
            <>
              <mesh>
                <torusGeometry args={[0.34, 0.03, 8, 24, Math.PI]} />
                <meshLambertMaterial color="#FFFFFF" />
              </mesh>
              {[-0.33, 0.33].map((x) => (
                <mesh key={x} position={[x, -0.01, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.12, 0.12, 0.1, 16]} />
                  <meshLambertMaterial color="#FF6B4A" />
                </mesh>
              ))}
            </>
          )}
        </group>
        {look.extra === 5 && (
          <group position={[0, 1.83, 0]}>
            <mesh>
              <sphereGeometry args={[0.47, 24, 18]} />
              <meshLambertMaterial color="#BFE8FF" transparent opacity={0.28} depthWrite={false} />
            </mesh>
            <mesh position={[0, -0.36, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.31, 0.05, 8, 24]} />
              <meshLambertMaterial color="#FFC93C" />
            </mesh>
          </group>
        )}
        {look.extra === 3 && (
          <group position={[0, 1.36, 0.1]} rotation={[0.95, 0, 0]}>
            <mesh>
              <torusGeometry args={[0.2, 0.022, 8, 28]} />
              <meshLambertMaterial color="#FFC93C" emissive="#7A5200" />
            </mesh>
            <mesh position={[0, -0.21, 0.02]}>
              <sphereGeometry args={[0.05, 12, 10]} />
              <meshLambertMaterial color="#FFC93C" emissive="#7A5200" />
            </mesh>
          </group>
        )}
        {look.extra === 7 && (
          <group>
            <mesh position={[0, 1.52, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.18, 0.075, 10, 24]} />
              <meshLambertMaterial color="#E2432F" />
            </mesh>
            <mesh position={[0.13, 1.28, 0.24]} rotation={[-0.08, 0, 0.1]}>
              <boxGeometry args={[0.12, 0.42, 0.05]} />
              <meshLambertMaterial color="#E2432F" />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}
