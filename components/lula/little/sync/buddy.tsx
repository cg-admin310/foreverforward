"use client";

// Your SOLO drops by now and then. It flies in from the side, looks at you, says
// something short, and heads out again. It stays away from the mouse, and clicks
// go straight through it. Between visits it isn't drawn at all.

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { useSolo, type SoloId } from "@/lib/lula/little/solo";
import { onCall } from "@/lib/lula/little/sync-state";

const { damp, clamp } = THREE.MathUtils;
/** Seconds before the first visit, between visits, and how long it stays. */
const FIRST = 9;
const AWAY = [38, 60];
const STAY = 4.2;
/** The shortest break between visits, even when something good happens. */
const REST = 12;
const HELLOS = ["You good?", "Just checking on you!", "What'd you find?", "Having fun?", "Hey, you!"];
const CHEERS = ["Nice one!", "I saw that!", "Yes!"];

interface Visit {
  side: 1 | -1;
  y: number;
  say: string;
  flip: boolean;
}

function Solo({ id, visit, over, onGone, boxRef }: { id: SoloId; visit: Visit; over: boolean; onGone: () => void; boxRef: React.RefObject<HTMLDivElement | null> }) {
  const file = useLoader(GLTFLoader, `/models/solo/${id}.glb`);
  const body = useMemo(() => {
    const body = file.scene.clone(true);
    body.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const was = m.material as THREE.MeshStandardMaterial;
      if (was.name === "eye") m.material = new THREE.MeshBasicMaterial({ color: "#a8fff4" });
      else m.material = new THREE.MeshPhongMaterial({ color: was.color, shininess: was.name === "body" ? 90 : 40, specular: "#666666" });
    });
    return body;
  }, [file]);
  const me = useRef<THREE.Group>(null);
  const at = useRef({ k: 1.6, v: 0, t: 0, flip: visit.flip ? 1 : 0, gone: false });
  useFrame((_, dt) => {
    const el = boxRef.current;
    if (!me.current || !el) return;
    const step = Math.min(dt, 0.05);
    const a = at.current;
    a.t += step;
    const wide = el.offsetWidth;
    // k is how far it is from its spot, counted in SOLOs. Past 1.6 it's off the screen.
    const was = a.k;
    a.k = over ? a.k + step * (0.6 + a.k * 3.4) : damp(a.k, 0, 3.2, step);
    a.v = damp(a.v, (a.k - was) / step, 8, step);
    if (over && a.k > 1.7 && !a.gone) {
      a.gone = true;
      onGone();
    }
    const edge = innerWidth < 768 ? 4 : 26;
    const x = visit.side > 0 ? innerWidth - wide - edge + a.k * wide : edge - a.k * wide;
    el.style.transform = `translate3d(${x}px, ${visit.y * innerHeight - wide / 2 + Math.sin(a.t * 1.6) * 7}px, 0)`;
    if (a.k < 0.25) a.flip = Math.max(0, a.flip - step / 0.9);
    const ease = a.flip === 1 ? 0 : 1 - Math.pow(a.flip, 3);
    const lean = clamp(a.v * visit.side * 0.5, -1, 1);
    // It turns to look at you, tips its head, then turns to go.
    me.current.rotation.set(0.06, -visit.side * 0.32 + lean * 0.8 + Math.sin(a.t * 0.9) * 0.12, -lean * 0.45 + (a.k < 0.3 ? Math.sin(a.t * 2.1) * 0.13 : 0) + ease * Math.PI * 2);
    me.current.position.y = Math.sin(a.t * 2.2) * 0.07;
    const eyes = me.current.getObjectByName("eyes");
    if (eyes) eyes.scale.y = a.t % 2.9 > 2.78 ? 0.12 : 1;
  });
  return (
    <group ref={me} scale={0.98}>
      <primitive object={body} />
    </group>
  );
}

export default function Buddy() {
  const box = useRef<HTMLDivElement>(null);
  const mouse = useRef({ x: -999, y: -999 });
  const left = useRef(0);
  const turn = useRef(0);
  const solo = useSolo();
  const [visit, setVisit] = useState<Visit | null>(null);
  const [over, setOver] = useState(false);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse.current = { x: e.clientX, y: e.clientY };
      // If the mouse needs that spot, the SOLO gets out of the way.
      const r = box.current?.getBoundingClientRect();
      if (r && Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY) < r.width) setOver(true);
    };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, []);
  const come = useCallback((cheer: boolean) => {
    const n = turn.current++;
    const list = cheer ? CHEERS : HELLOS;
    const m = mouse.current;
    const side = m.x < 0 ? (n % 2 ? -1 : 1) : m.x > innerWidth / 2 ? -1 : 1;
    setOver(false);
    setVisit({ side, y: m.y > innerHeight / 2 || m.y < 0 ? 0.3 : 0.62, say: list[n % list.length], flip: cheer });
  }, []);
  useEffect(() => {
    if (visit) {
      const t = setTimeout(() => setOver(true), STAY * 1000);
      return () => clearTimeout(t);
    }
    const wait = turn.current ? AWAY[0] + ((turn.current * 7) % (AWAY[1] - AWAY[0])) : FIRST;
    const t = setTimeout(() => come(false), wait * 1000);
    const off = onCall(() => performance.now() - left.current > REST * 1000 && come(true));
    return () => {
      clearTimeout(t);
      off();
    };
  }, [visit, come]);
  const gone = useCallback(() => {
    left.current = performance.now();
    setVisit(null);
  }, []);
  if (!visit) return null;
  return (
    <div ref={box} aria-hidden className="sync-buddy" data-side={visit.side > 0 ? "right" : "left"}>
      <Canvas flat dpr={[1, 1.75]} camera={{ fov: 30, position: [0, 0.2, 8.4] }} gl={{ alpha: true }}>
        <hemisphereLight args={["#ffffff", "#ffd9a0", 2.1]} />
        <directionalLight position={[-3, 5, 6]} intensity={2.4} />
        <Suspense fallback={null}>
          <Solo key={solo.id} id={solo.id} visit={visit} over={over} onGone={gone} boxRef={box} />
        </Suspense>
      </Canvas>
      {!over && <span className="sync-hey">{visit.say}</span>}
    </div>
  );
}
