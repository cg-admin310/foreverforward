"use client";

// A player: one of the 3D teens, or the one you build yourself from simple
// shapes, with six skin tones and eight hairstyles.

import { Suspense, useDeferredValue, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BOTTOMS, SHOES, SKIN, TOPS, type Look, type Wear } from "@/lib/lula/catalog";
import { Sign } from "@/components/lula/sign";
import { Flame } from "./flames";
import { StandIn } from "./stand-in";
import { Teen, type Act } from "./teen";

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

/** Hats sit on top of the hair, however tall it is. */
const PERCH: Record<number, [number, number, number]> = { 1: [0.3, -0.1, 1.24], 5: [0.36, -0.01, 1] };
function Hat({ beanie, hair }: { beanie: boolean; hair: number }) {
  const [y, z, size] = PERCH[hair] ?? [0.07, -0.01, 1.06];
  const color = beanie ? "#B4532A" : "#1B2A55";
  return (
    <group position={[0, y, z]} scale={size}>
      <mesh scale={[1, beanie ? 1.12 : 0.95, 1.03]}>
        <sphereGeometry args={[0.325, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshLambertMaterial color={color} />
      </mesh>
      {beanie ? (
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.335, 0.34, 0.11, 24]} />
          <meshLambertMaterial color="#9A4320" />
        </mesh>
      ) : (
        <>
          <mesh position={[0, 0.015, 0.36]} rotation={[0.08, 0, 0]} scale={[1, 1, 0.95]}>
            <cylinderGeometry args={[0.24, 0.24, 0.025, 24]} />
            <meshLambertMaterial color="#F2A93B" />
          </mesh>
          <Sign text="LULA" width={0.3} height={0.13} color="#F2A93B" size={0.92} position={[0, 0.14, 0.325]} />
        </>
      )}
    </group>
  );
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
  const text = wear.print === "ff" ? "FF" : wear.print === "lula" ? "LULA" : wear.print === "number" ? "23" : wear.print === "letter" ? "L" : null;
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

interface CharacterProps {
  look: Look;
  walking: React.RefObject<boolean>;
  /** They have armor. It goes on when they fly; "show" keeps it on. */
  armor?: boolean | "show";
  flying?: React.RefObject<boolean>;
  sitting?: React.RefObject<boolean>;
  /** A throw or a swing: 0 is at rest, 1 is arm up and out. */
  reach?: React.RefObject<number>;
  /** Racing moves. */
  act?: React.RefObject<Act>;
}
export function Character(p: CharacterProps) {
  // While somebody new loads, whoever was there stays put.
  const look = useDeferredValue(p.look);
  if (!p.look.teen) return <Figure {...p} />;
  return (
    <Suspense fallback={<Figure {...p} />}>
      <StandIn key={look.teen} instead={<Figure {...p} />}>
        {look.teen ? <Teen {...p} look={look} /> : <Figure {...p} />}
      </StandIn>
    </Suspense>
  );
}

/** The figure you build puts on simple plates to fly: white, with your top's color on the edges. */
const PLATE = "#F3F5FA";
const wearAll = (list: (THREE.Object3D | null)[], on: boolean) => list.forEach((o) => o && (o.visible = on));

/** Reads its refs every frame, so moving never re-renders the character. */
function Figure({ look, walking, armor, flying, sitting, reach, act }: CharacterProps) {
  const skin = SKIN[look.skin];
  const wear = TOPS[look.top];
  const top = wear.color;
  const pants = BOTTOMS[look.bottom].color;
  const shoe = SHOES[look.shoes].color;
  const legs = useRef<(THREE.Group | null)[]>([]);
  const arms = useRef<(THREE.Group | null)[]>([]);
  const body = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const plates = useRef<(THREE.Object3D | null)[]>([]);
  const swing = useRef(0);
  const air = useRef(0);
  const sit = useRef(0);
  const t = useRef(0);
  useFrame((_, dt) => {
    const up = !!flying?.current;
    const m = act?.current;
    const busy = m ? Math.min(1, m.jump + m.vault + m.slide) : 0;
    const go = walking.current && !up && !busy ? 1 : 0;
    t.current += dt * (go ? 10 : 2);
    const k = Math.min(1, dt * 10);
    swing.current += (go - swing.current) * k;
    air.current += ((up ? 1 : 0) - air.current) * k;
    sit.current += ((sitting?.current ? 1 : 0) - sit.current) * k;
    const s = Math.sin(t.current) * swing.current;
    const [a, q, r] = [air.current, sit.current, reach?.current ?? 0];
    legs.current.forEach((l, i) => l && (l.rotation.x = (i ? -1 : 1) * s * 0.75 + a * (0.35 + (i ? 0.18 : 0) + Math.sin(t.current * 1.6 + i) * 0.06) * (1 - (m?.dive ?? 0)) - q * 1.5 - (m ? (m.jump * (i ? 1 : -0.4) + m.vault * 1.3 + m.slide * (i ? 0.8 : 1.4)) : 0)));
    arms.current.forEach((l, i) => {
      if (!l) return;
      l.rotation.x = (i ? 1 : -1) * s * 0.65 - q * 0.7 - (i ? 0 : r * 2.6) - (i ? (m?.dive ?? 0) * 2.8 : 0);
      l.rotation.z = (i ? 0.12 : -0.12) * (1 + a * 3 * (1 - (m?.dive ?? 0)));
    });
    const b = body.current!;
    b.position.y = Math.abs(Math.cos(t.current)) * 0.05 * swing.current + Math.sin(t.current) * 0.008 * (1 - swing.current) - q * 0.12;
    b.rotation.x = a * (walking.current ? 0.4 : 0.06);
    shadow.current!.visible = a < 0.5 && !act;
    wearAll(plates.current, armor === "show" || (!!armor && a > 0.25));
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
            {BOTTOMS[look.bottom].pocket && (
              <mesh position={[i ? 0.115 : -0.115, -0.3, 0]}>
                <boxGeometry args={[0.07, 0.2, 0.17]} />
                <meshLambertMaterial color="#94733F" />
              </mesh>
            )}
            <mesh position={[0, -0.69, 0.06]}>
              <boxGeometry args={[0.23, 0.16, 0.4]} />
              <meshLambertMaterial color={shoe} />
            </mesh>
            {armor && (
              <group ref={(g) => void (plates.current[i] = g)} visible={false}>
                <mesh position={[0, -0.18, 0]}>
                  <cylinderGeometry args={[0.165, 0.145, 0.3, 14]} />
                  <meshLambertMaterial color={PLATE} />
                </mesh>
                <mesh position={[0, -0.52, 0.01]}>
                  <cylinderGeometry args={[0.15, 0.17, 0.32, 14]} />
                  <meshLambertMaterial color={PLATE} />
                </mesh>
                <mesh position={[0, -0.35, 0.01]}>
                  <cylinderGeometry args={[0.162, 0.162, 0.05, 14]} />
                  <meshLambertMaterial color={top} />
                </mesh>
                <mesh position={[0, -0.7, 0.06]}>
                  <boxGeometry args={[0.27, 0.19, 0.44]} />
                  <meshLambertMaterial color={PLATE} />
                </mesh>
                <group position={[0, -0.78, 0]}>
                  <Flame trail={look.jet} />
                </group>
              </group>
            )}
          </group>
        ))}
        <mesh position={[0, 1.08, 0]} scale={[1, 1, 0.72]}>
          <capsuleGeometry args={[0.3, 0.36, 5, 16]} />
          <meshLambertMaterial color={top} />
        </mesh>
        <Print wear={wear} />
        {armor && (
          <group ref={(g) => void (plates.current[2] = g)} visible={false}>
            <mesh position={[0, 1.2, 0.02]} scale={[1, 1, 0.8]}>
              <capsuleGeometry args={[0.33, 0.14, 5, 18]} />
              <meshLambertMaterial color={PLATE} />
            </mesh>
            <mesh position={[0, 0.86, 0]} scale={[1, 1, 0.8]}>
              <cylinderGeometry args={[0.315, 0.315, 0.08, 20]} />
              <meshLambertMaterial color={top} />
            </mesh>
            <mesh position={[0, 1.24, 0.285]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.07, 0.07, 0.03, 6]} />
              <meshBasicMaterial color="#8FF5E2" toneMapped={false} />
            </mesh>
          </group>
        )}
        {[-0.38, 0.38].map((x, i) => (
          <group key={x} ref={(g) => void (arms.current[i] = g)} position={[x, 1.32, 0]} rotation={[0, 0, x > 0 ? 0.12 : -0.12]}>
            <mesh position={[0, -0.19, 0]}>
              <capsuleGeometry args={[0.095, 0.28, 4, 10]} />
              <meshLambertMaterial color={wear.sleeve ?? top} />
            </mesh>
            {armor && (
              <group ref={(g) => void (plates.current[3 + i] = g)} visible={false}>
                <mesh position={[0, 0.01, 0]}>
                  <sphereGeometry args={[0.135, 14, 10]} />
                  <meshLambertMaterial color={PLATE} />
                </mesh>
                <mesh position={[0, -0.32, 0]}>
                  <cylinderGeometry args={[0.115, 0.125, 0.16, 14]} />
                  <meshLambertMaterial color={PLATE} />
                </mesh>
              </group>
            )}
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
          {(look.extra === 8 || look.extra === 9) && <Hat beanie={look.extra === 9} hair={look.hair} />}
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
        {look.extra === 10 && (
          <group>
            <mesh position={[0, 1.12, -0.31]}>
              <boxGeometry args={[0.44, 0.56, 0.22]} />
              <meshLambertMaterial color="#7A5230" />
            </mesh>
            <mesh position={[0, 1.33, -0.32]}>
              <boxGeometry args={[0.47, 0.16, 0.26]} />
              <meshLambertMaterial color="#8E6238" />
            </mesh>
            <mesh position={[0, 0.99, -0.44]}>
              <boxGeometry args={[0.28, 0.2, 0.07]} />
              <meshLambertMaterial color="#8E6238" />
            </mesh>
            {[-0.17, 0.17].map((x) => (
              <mesh key={x} position={[x, 1.2, 0.185]} rotation={[-0.12, 0, 0]}>
                <boxGeometry args={[0.055, 0.42, 0.04]} />
                <meshLambertMaterial color="#5E3D22" />
              </mesh>
            ))}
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
