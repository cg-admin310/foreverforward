"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { StageProps } from "@/components/lula/stage-box";
import type { BucketId } from "@/lib/lula/buckets";
import type { Pattern } from "@/lib/lula/tutor-style";

export interface WorldProps extends StageProps {
  subject: BucketId;
  pattern: Pattern;
  color: string;
  letters: string;
}

const gloss = { roughness: 0.28, metalness: 0.15 };

function bubble(w: number, h: number) {
  const s = new THREE.Shape();
  const r = h * 0.36;
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(-w * 0.22, -h / 2);
  s.lineTo(-w * 0.34, -h * 0.82);
  s.lineTo(-w * 0.02, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.09, bevelSegments: 5, curveSegments: 14 });
  g.center();
  return g;
}

function face(letter: string, back: string, ink: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  x.fillStyle = back;
  x.fillRect(0, 0, 256, 256);
  x.fillStyle = ink;
  x.font = "900 190px Arial Black, Arial, sans-serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(letter, 128, 140);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function Block({ letter, back, ink, size }: { letter: string; back: string; ink: string; size: number }) {
  const map = useMemo(() => face(letter, back, ink), [letter, back, ink]);
  const h = size / 2 + 0.004;
  const sides: [[number, number, number], [number, number, number]][] = [[[0, 0, h], [0, 0, 0]], [[0, 0, -h], [0, Math.PI, 0]], [[h, 0, 0], [0, Math.PI / 2, 0]], [[-h, 0, 0], [0, -Math.PI / 2, 0]]];
  return (
    <group>
      <RoundedBox args={[size, size, size]} radius={size * 0.1} smoothness={4}>
        <meshStandardMaterial color={back} {...gloss} />
      </RoundedBox>
      {sides.map(([p, r], i) => (
        <mesh key={i} position={p} rotation={r}>
          <planeGeometry args={[size * 0.78, size * 0.78]} />
          <meshStandardMaterial map={map} {...gloss} />
        </mesh>
      ))}
    </group>
  );
}

/** A little arcade somebody, for whoever builds with blocks. "o" is an eye. */
const CRITTER = ["   #   #   ", "  #######  ", " ##o###o## ", "###########", "# ####### #", "# #     # #", "   ## ##   "];

/** The big thing in the middle: what they teach. */
function Hero({ subject, pattern, color, letters }: { subject: BucketId; pattern: Pattern; color: string; letters: string }) {
  const talk = useMemo(() => bubble(2.5, 1.7), []);
  const rings = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    rings.current?.children.forEach((r, i) => {
      if (i) r.rotation.set(clock.elapsedTime * (0.25 + i * 0.09), clock.elapsedTime * (0.35 - i * 0.06), i);
      else r.scale.setScalar(1 + Math.sin(clock.elapsedTime * 1.1) * 0.08);
    });
  });
  if (pattern === "grid" && subject !== "words")
    return (
      <group>
        {CRITTER.flatMap((row, y) =>
          [...row].map((c, x) =>
            c === " " ? null : (
              <mesh key={`${x}-${y}`} position={[(x - 5) * 0.32, (3.5 - y) * 0.32, 0]}>
                <boxGeometry args={[0.3, 0.3, 0.62]} />
                <meshStandardMaterial color={c === "o" ? "#ffffff" : color} {...gloss} />
              </mesh>
            )
          )
        )}
      </group>
    );
  if (subject === "math")
    return (
      <group>
        <mesh>
          <icosahedronGeometry args={[1.25, 0]} />
          <meshStandardMaterial color={color} flatShading {...gloss} />
        </mesh>
        <mesh rotation={[1.1, 0.3, 0]}>
          <torusGeometry args={[1.85, 0.09, 16, 90]} />
          <meshStandardMaterial color="#ffffff" {...gloss} />
        </mesh>
      </group>
    );
  if (subject === "words") {
    const l = [...letters];
    return (
      <group>
        <group position={[-0.72, -0.72, 0]} rotation={[0, 0.25, 0]}><Block letter={l[0] ?? "A"} back={color} ink="#0b1230" size={1.35} /></group>
        <group position={[0.8, -0.72, 0.1]} rotation={[0, -0.3, 0]}><Block letter={l[1] ?? "B"} back="#ffffff" ink="#0b1230" size={1.35} /></group>
        <group position={[0.02, 0.66, 0.05]} rotation={[0, 0.12, 0.05]}><Block letter="&" back="#0b1230" ink={color} size={1.35} /></group>
      </group>
    );
  }
  if (subject === "science")
    return (
      <group rotation={[0.35, 0, -0.3]}>
        <mesh>
          <sphereGeometry args={[1.2, 48, 32]} />
          <meshStandardMaterial color={color} roughness={0.45} />
        </mesh>
        {[0.55, 0.05, -0.5].map((y, i) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[Math.sqrt(1.2 * 1.2 - y * y) - 0.02, 0.07 - i * 0.012, 12, 80]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.75} roughness={0.5} />
          </mesh>
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.12]}>
          <torusGeometry args={[1.95, 0.24, 20, 100]} />
          <meshStandardMaterial color="#ffffff" {...gloss} />
        </mesh>
      </group>
    );
  if (subject === "talk")
    return (
      <group>
        <mesh geometry={talk} position={[-0.25, 0.35, 0.3]}>
          <meshStandardMaterial color={color} {...gloss} />
        </mesh>
        {[-0.62, 0, 0.62].map((x) => (
          <mesh key={x} position={[x - 0.25, 0.46, 0.62]}>
            <sphereGeometry args={[0.17, 24, 16]} />
            <meshStandardMaterial color="#0b1230" {...gloss} />
          </mesh>
        ))}
        <mesh geometry={talk} position={[0.65, -0.75, -0.5]} scale={[-0.72, 0.72, 0.72]}>
          <meshStandardMaterial color="#ffffff" side={THREE.DoubleSide} {...gloss} />
        </mesh>
      </group>
    );
  return (
    <group ref={rings}>
      <mesh>
        <sphereGeometry args={[0.62, 40, 28]} />
        <meshStandardMaterial color="#ffffff" emissive={color} emissiveIntensity={0.7} roughness={0.4} />
      </mesh>
      {[1.05, 1.42, 1.8].map((r, i) => (
        <mesh key={r}>
          <torusGeometry args={[r, 0.09, 16, 90]} />
          <meshStandardMaterial color={i === 1 ? "#ffffff" : color} {...gloss} />
        </mesh>
      ))}
    </group>
  );
}

const MANY = 16;
/** The little things around it move the way their pattern does. */
function Around({ pattern, color, subject, still }: { pattern: Pattern; color: string; subject: BucketId; still: boolean }) {
  const all = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = still ? 2 : clock.elapsedTime;
    all.current!.children.forEach((m, i) => {
      const k = i / MANY;
      const a = k * Math.PI * 2;
      if (pattern === "orbit") {
        const r = 2.5 + (i % 3) * 0.35;
        m.position.set(Math.cos(a + t * 0.28) * r, Math.sin(a * 2) * 0.35 + Math.sin(a + t * 0.28) * 0.6, Math.sin(a + t * 0.28) * r * 0.8);
      } else if (pattern === "waves") {
        m.position.set(-3.1 + k * 6.6, Math.sin(k * 9 + t * 1.3) * 0.85 - 0.1, -1.4 + Math.cos(k * 9 + t) * 0.5);
      } else if (pattern === "grid") {
        const [x, y] = [i % 4, Math.floor(i / 4)];
        m.position.set((x - 1.5) * 1.55, (y - 1.5) * 1.25, -1.7 + Math.sin(t * 1.2 + x + y * 1.7) * 0.4);
      } else {
        const r = 2.1 + ((k * 7 + t * 0.12) % 1) * 1.5;
        m.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.85, Math.sin(a * 3) * 0.8 - 0.4);
      }
      m.rotation.set(t * 0.4 + i, t * 0.3 + i * 2, 0);
    });
  });
  return (
    <group ref={all}>
      {Array.from({ length: MANY }, (_, i) => (
        <mesh key={i} scale={0.13 + ((i * 7) % 5) * 0.035}>
          {subject === "math" ? i % 2 ? <octahedronGeometry args={[1]} /> : <tetrahedronGeometry args={[1.2]} /> : subject === "words" ? <boxGeometry args={[1.4, 1.4, 1.4]} /> : <sphereGeometry args={[1, 20, 14]} />}
          <meshStandardMaterial color={i % 3 ? color : "#ffffff"} flatShading={subject === "math"} {...gloss} />
        </mesh>
      ))}
    </group>
  );
}

function World({ subject, pattern, color, letters, turn, still }: WorldProps) {
  const spin = useRef<THREE.Group>(null);
  const { size, camera } = useThree();
  useFrame(({ clock, pointer }) => {
    const t = still ? 0 : clock.elapsedTime;
    spin.current!.rotation.set((still ? 0 : pointer.y * -0.18) + Math.sin(t * 0.5) * 0.06, (turn.current ?? 0) + Math.sin(t * 0.35) * 0.45 + (still ? 0 : pointer.x * 0.25), 0);
    spin.current!.position.y = Math.sin(t * 0.9) * 0.09;
    camera.position.set(0, 0.3, 7.6 * Math.max(1, (1.02 * size.height) / size.width));
    camera.lookAt(0, 0, 0);
  });
  return (
    <>
      <group ref={spin}>
        <Hero subject={subject} pattern={pattern} color={color} letters={letters} />
      </group>
      <Around pattern={pattern} color={color} subject={subject} still={still} />
    </>
  );
}

export default function WorldScene(p: WorldProps) {
  return (
    <Canvas dpr={[1, 1.75]} camera={{ fov: 38, position: [0, 0.3, 7.6] }} frameloop={p.awake && !p.still ? "always" : "demand"} gl={{ alpha: true, antialias: true }}>
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 6, 5]} intensity={2.2} />
      <pointLight position={[-5, -2, 3]} intensity={30} color={p.color} />
      <Environment resolution={128}>
        <Lightformer form="rect" intensity={2.4} position={[0, 5, 3]} scale={[8, 3, 1]} />
        <Lightformer form="rect" intensity={1.4} position={[-6, 0, 2]} rotation-y={Math.PI / 2} scale={[5, 4, 1]} />
        <Lightformer form="ring" intensity={1.6} position={[5, 1, 4]} rotation-y={-Math.PI / 3} scale={2} />
      </Environment>
      <World {...p} />
    </Canvas>
  );
}
