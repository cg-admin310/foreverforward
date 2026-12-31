"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { questions, rng, type Question } from "@/lib/lula/math";
import { sfx } from "@/lib/lula/sound";
import { Sign } from "@/components/lula/sign";
import type { GameProps, Race } from "./types";

const LANES = [-3.4, 0, 3.4];
const SECONDS = 60;
const PACES = [
  { name: "Cruise", base: 15, note: "About 8 seconds a question" },
  { name: "Quick", base: 21, note: "About 6 seconds" },
  { name: "Flat out", base: 28, note: "About 4 seconds" },
];
const FIRST = 110;
const GAP = 120;
const BLOCK = 26;
const BLOCKS_LONG = 12;

interface Live {
  dist: number;
  boost: number;
  lane: number;
  gate: number;
  time: number;
  right: number;
  over: boolean;
}

function City() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const lights = useRef<THREE.InstancedMesh>(null);
  const { towers, windows } = useMemo(() => {
    const r = rng(42);
    const towers: { x: number; z: number; w: number; h: number; c: string }[] = [];
    const windows: { x: number; y: number; z: number; c: string }[] = [];
    for (let i = 0; i < BLOCKS_LONG; i++)
      for (const side of [-1, 1]) {
        const w = 9 + r() * 5;
        const h = 6 + r() * r() * 26;
        const x = side * (13 + w / 2 + r() * 4);
        const z = -i * BLOCK;
        towers.push({ x, z, w, h, c: ["#24407F", "#2E3F78", "#3B4B8A", "#1E3166"][Math.floor(r() * 4)] });
        for (let y = 2; y < h - 1; y += 2.4) for (let k = -2; k <= 2; k++) if (r() < 0.45) windows.push({ x: x - side * (w / 2 + 0.03), y, z: z + k * 3, c: r() < 0.8 ? "#FFD98A" : "#7FE3D3" });
      }
    return { towers, windows };
  }, []);
  useEffect(() => {
    const m = new THREE.Matrix4();
    towers.forEach((t, i) => {
      m.makeScale(t.w, t.h, 17).setPosition(t.x, t.h / 2, t.z);
      mesh.current!.setMatrixAt(i, m);
      mesh.current!.setColorAt(i, new THREE.Color(t.c));
    });
    windows.forEach((w, i) => {
      m.makeScale(0.06, 1.1, 1.5).setPosition(w.x, w.y, w.z);
      lights.current!.setMatrixAt(i, m);
      lights.current!.setColorAt(i, new THREE.Color(w.c));
    });
    for (const x of [mesh.current!, lights.current!]) {
      x.instanceMatrix.needsUpdate = true;
      if (x.instanceColor) x.instanceColor.needsUpdate = true;
    }
  }, [towers, windows]);
  return (
    <>
      <instancedMesh ref={mesh} args={[undefined, undefined, towers.length]} frustumCulled={false}>
        <boxGeometry />
        <meshLambertMaterial />
      </instancedMesh>
      <instancedMesh ref={lights} args={[undefined, undefined, windows.length]} frustumCulled={false}>
        <boxGeometry />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </>
  );
}

function Palms() {
  return Array.from({ length: BLOCKS_LONG }, (_, i) =>
    [-1, 1].map((s) => (
      <group key={`${i}${s}`} position={[s * 9.6, 0, -i * BLOCK - 13]}>
        <mesh position={[0, 3.4, 0]}>
          <cylinderGeometry args={[0.14, 0.24, 6.8, 6]} />
          <meshLambertMaterial color="#6B4A34" />
        </mesh>
        {[0, 1, 2, 3, 4].map((k) => (
          <mesh key={k} position={[Math.cos(k * 1.256) * 1.05, 6.6, Math.sin(k * 1.256) * 1.05]} rotation={[0, -k * 1.256, -0.45]}>
            <boxGeometry args={[2.3, 0.07, 0.5]} />
            <meshLambertMaterial color="#1E8A6A" />
          </mesh>
        ))}
      </group>
    ))
  );
}

export function RaceCar({ color = "#FFC93C", ghost = false }: { color?: string; ghost?: boolean }) {
  const mat = <meshStandardMaterial color={color} roughness={0.35} metalness={0.2} transparent={ghost} opacity={ghost ? 0.55 : 1} />;
  return (
    <group>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[1.9, 0.5, 4]} />
        {mat}
      </mesh>
      <mesh position={[0, 0.62, -1.75]} rotation={[0.12, 0, 0]}>
        <boxGeometry args={[1.8, 0.28, 1]} />
        {mat}
      </mesh>
      <mesh position={[0, 0.98, 0.35]}>
        <boxGeometry args={[1.5, 0.52, 1.9]} />
        <meshStandardMaterial color="#0A1533" roughness={0.1} metalness={0.6} />
      </mesh>
      <mesh position={[0, 1.15, 1.85]}>
        <boxGeometry args={[2, 0.08, 0.5]} />
        {mat}
      </mesh>
      {[-0.6, 0.6].map((x) => (
        <mesh key={x} position={[x, 0.55, 2.02]}>
          <boxGeometry args={[0.5, 0.14, 0.04]} />
          <meshBasicMaterial color="#FF4B3A" toneMapped={false} />
        </mesh>
      ))}
      {[[-0.95, -1.25], [0.95, -1.25], [-0.95, 1.25], [0.95, 1.25]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.36, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.37, 0.37, 0.26, 14]} />
          <meshLambertMaterial color="#10131C" />
        </mesh>
      ))}
    </group>
  );
}

function World({ live, gates, base, race, onGate, onEnd, onTick }: { live: React.RefObject<Live>; gates: Question[]; base: number; race?: Race; onGate: (i: number, ok: boolean) => void; onEnd: () => void; onTick: (l: Live) => void }) {
  const car = useRef<THREE.Group>(null);
  const scenery = useRef<THREE.Group>(null);
  const dashes = useRef<THREE.Group>(null);
  const gateRefs = useRef<(THREE.Group | null)[]>([]);
  const ghosts = useRef<(THREE.Group | null)[]>([]);
  const clock = useRef(0);
  const rivals = race?.rivals() ?? [];
  useFrame(({ camera }, dtRaw) => {
    const s = live.current;
    const dt = Math.min(dtRaw, 0.05);
    if (!s.over) {
      // eslint-disable-next-line react-hooks/immutability -- three.js and media objects are changed in place
      s.time -= dt;
      s.boost += (0 - s.boost) * dt * 0.45;
      const before = s.dist;
      s.dist += (base + s.boost) * dt;
      const at = FIRST + s.gate * GAP;
      if (before < at && s.dist >= at && gates[s.gate]) {
        // Judged by where the car actually is, not where it's headed.
        const x = car.current!.position.x;
        const lane = LANES.reduce((best, l, i) => (Math.abs(l - x) < Math.abs(LANES[best] - x) ? i : best), 0);
        const ok = lane === gates[s.gate].right;
        s.boost = ok ? base * 0.6 : -base * 0.5;
        if (ok) s.right++;
        s.gate++;
        onGate(s.gate - 1, ok);
      }
      if (s.time <= 0) {
        s.over = true;
        onEnd();
      }
    }
    const c = car.current!;
    c.position.x += (LANES[s.lane] - c.position.x) * Math.min(1, dt * 9);
    c.rotation.z = (LANES[s.lane] - c.position.x) * -0.05;
    c.rotation.y = (LANES[s.lane] - c.position.x) * -0.09;
    scenery.current!.position.z = s.dist % (BLOCK * BLOCKS_LONG);
    dashes.current!.position.z = s.dist % 8;
    gateRefs.current.forEach((g, i) => {
      if (!g) return;
      const z = s.dist - (FIRST + i * GAP);
      g.visible = z > -230 && z < 10;
      g.position.z = z;
    });
    race?.rivals().forEach((r, i) => {
      const g = ghosts.current[i];
      if (g) g.position.z += (THREE.MathUtils.clamp(s.dist - r.dist, -160, 14) - g.position.z) * Math.min(1, dt * 4);
    });
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(c.position.x * 0.45, 5.1, 10.5);
    cam.lookAt(c.position.x * 0.3, 2, -14);
    const fov = 60 + Math.max(-4, s.boost * 0.6);
    cam.fov += (fov - cam.fov) * dt * 3;
    cam.updateProjectionMatrix();
    clock.current += dt;
    if (clock.current > 0.12) {
      clock.current = 0;
      onTick(s);
      race?.report(s.dist);
    }
  });
  return (
    <>
      <color attach="background" args={["#33306B"]} />
      <fog attach="fog" args={["#33306B", 70, 230]} />
      <hemisphereLight args={["#FFB48A", "#1B2D6B", 1.6]} />
      <directionalLight position={[-20, 30, 10]} intensity={1.6} color="#FFD9B0" />
      <mesh position={[0, 26, -225]}>
        <circleGeometry args={[30, 40]} />
        <meshBasicMaterial color="#FF8A5C" fog={false} toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -100]}>
        <planeGeometry args={[300, 280]} />
        <meshLambertMaterial color="#1B2A57" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -100]}>
        <planeGeometry args={[12, 280]} />
        <meshLambertMaterial color="#232B45" />
      </mesh>
      {[-6.2, 6.2].map((x) => (
        <mesh key={x} position={[x, 0.08, -100]}>
          <boxGeometry args={[0.3, 0.16, 280]} />
          <meshBasicMaterial color="#19C3A6" toneMapped={false} />
        </mesh>
      ))}
      <group ref={dashes}>
        {Array.from({ length: 32 }, (_, i) =>
          [-1.7, 1.7].map((x) => (
            <mesh key={`${i}${x}`} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.02, 14 - i * 8]}>
              <planeGeometry args={[0.16, 3.4]} />
              <meshBasicMaterial color="#C4CEE8" />
            </mesh>
          ))
        )}
      </group>
      {/* Two copies, so the street never runs out. */}
      <group ref={scenery}>
        {[0, -1].map((k) => (
          <group key={k} position={[0, 0, k * BLOCK * BLOCKS_LONG + 20]}>
            <City />
            <Palms />
          </group>
        ))}
      </group>
      {gates.map((q, i) => (
        <group key={i} ref={(g) => void (gateRefs.current[i] = g)} visible={false}>
          {q.options.map((o, k) => (
            <group key={k} position={[LANES[k], 0, 0]}>
              <Sign text={o} width={3.1} height={1.9} background="#FFFFFF" position={[0, 3, 0]} />
              <mesh position={[0, 3, -0.06]}>
                <boxGeometry args={[3.3, 2.1, 0.1]} />
                <meshBasicMaterial color="#0A1533" />
              </mesh>
              {[-1.6, 1.6].map((x) => (
                <mesh key={x} position={[x, 1.5, 0]}>
                  <boxGeometry args={[0.12, 3, 0.12]} />
                  <meshBasicMaterial color="#FFC93C" toneMapped={false} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      ))}
      <group ref={car}>
        <RaceCar />
      </group>
      {rivals.map((r, i) => (
        <group key={r.id} ref={(g) => void (ghosts.current[i] = g)} position={[i % 2 ? -1.7 : 1.7, 0, 0]}>
          <RaceCar ghost color={["#19C3A6", "#FF8FC0", "#6F9BFF", "#FF6B4A"][i % 4]} />
          <Sign text={r.name} width={3.6} height={0.7} color="#FFFFFF" position={[0, 2.1, 0]} />
        </group>
      ))}
    </>
  );
}

export default function GridRace({ onDone, race }: GameProps) {
  const [pace, setPace] = useState<number | null>(race ? 1 : null);
  const [gates] = useState(() => race?.gates ?? questions(Math.floor(Math.random() * 1e9), 24));
  const live = useRef<Live>({ dist: 0, boost: 0, lane: 1, gate: 0, time: SECONDS, right: 0, over: false });
  const [hud, setHud] = useState({ time: SECONDS, dist: 0, gate: 0, speed: 0 });
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const missed = useRef<Question[]>([]);
  const flashTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const steer = useCallback((d: number) => {
    live.current.lane = Math.max(0, Math.min(2, live.current.lane + d));
  }, []);
  useEffect(() => {
    if (pace === null) return;
    const key = (e: KeyboardEvent) => {
      const d = e.key === "ArrowLeft" || e.key.toLowerCase() === "a" ? -1 : e.key === "ArrowRight" || e.key.toLowerCase() === "d" ? 1 : 0;
      if (!d) return;
      e.preventDefault();
      if (!e.repeat) steer(d);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [pace, steer]);
  useEffect(() => () => clearTimeout(flashTimer.current), []);

  if (pace === null)
    return (
      <div className="mx-auto flex h-full max-w-3xl flex-col justify-center px-5 py-8">
        <h2 className="lula-shout text-4xl sm:text-5xl">Pick a speed</h2>
        <p className="mt-3 text-lg text-[var(--soft)]">Arrow keys or the two buttons change lanes. The answer goes by once.</p>
        <div className="mt-7 grid gap-3">
          {PACES.map((p, i) => (
            <button key={p.name} type="button" onClick={() => setPace(i)} className="flex min-h-20 flex-wrap items-center justify-between gap-x-4 rounded-xl bg-[#FF6B4A] px-6 text-left text-[var(--ink)] hover:brightness-105">
              <span className="lula-shout text-2xl">{p.name}</span>
              <span className="font-semibold">{p.note}</span>
            </button>
          ))}
        </div>
      </div>
    );

  const q = gates[hud.gate];
  return (
    <div className="relative h-full min-h-[26rem] w-full overflow-hidden">
      <Canvas dpr={[1, 1.75]} camera={{ fov: 60, position: [0, 5, 10.5], near: 0.1, far: 400 }}>
        <World
          live={live}
          gates={gates}
          base={PACES[pace].base}
          race={race}
          onTick={(l) => setHud({ time: Math.max(0, l.time), dist: l.dist, gate: l.gate, speed: PACES[pace].base + l.boost })}
          onGate={(i, ok) => {
            if (ok) sfx.right();
            else {
              sfx.wrong();
              missed.current.push(gates[i]);
            }
            setFlash({ ok, text: ok ? "Boost!" : `It was ${gates[i].options[gates[i].right]}` });
            clearTimeout(flashTimer.current);
            flashTimer.current = setTimeout(() => setFlash(null), 1300);
          }}
          onEnd={() => {
            const { right, dist, gate } = live.current;
            onDone({ check: { right, of:gate, mode:"Gates", level:PACES[pace].name }, score: Math.round(dist), points: Math.min(60, right * 5 + 5), note: `${right} of ${gate} right, ${Math.round(dist)} meters.`, missed: missed.current.map((g) => ({ ask: g.ask, answer: g.options[g.right], how: g.how })) });
          }}
        />
      </Canvas>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center p-3 sm:p-5">
        <p className="lula-shout rounded-xl bg-[var(--deep)] px-6 py-3 text-3xl sm:text-5xl" aria-live="polite">
          {q?.ask ?? "Keep going!"}
        </p>
        <p className={cn("mt-3 min-h-9 text-2xl font-extrabold", flash?.ok ? "text-[var(--gold)]" : "text-[#FFB3A1]")}>{flash?.text}</p>
      </div>
      <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-lg bg-[var(--deep)] px-4 py-2 text-lg font-bold tabular-nums">
        {Math.ceil(hud.time)}s · {Math.round(hud.dist)} m
      </p>
      {([[-1, "Left lane", "left-3", ArrowLeft], [1, "Right lane", "right-3", ArrowRight]] as const).map(([d, label, side, Icon]) => (
        <button key={d} type="button" aria-label={label} onPointerDown={() => steer(d)} className={cn("absolute bottom-3 flex h-20 w-20 touch-none items-center justify-center rounded-2xl bg-[var(--gold)] text-[var(--ink)] active:brightness-110 sm:h-24 sm:w-24", side)}>
          <Icon className="h-9 w-9" aria-hidden />
        </button>
      ))}
    </div>
  );
}
