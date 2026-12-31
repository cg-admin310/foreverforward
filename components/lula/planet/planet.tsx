"use client";

// The planet itself: a lush little world with a light inside it. What a kid
// learned stands on top, built into one shape so there's less to draw.

import { lazy, Suspense, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BUCKETS, totalPoints, type Points } from "@/lib/lula/buckets";
import { Here, landOf, type Land } from "./land";
import { LEARNED, sprout, windows } from "./plants";
import { moonMaterial } from "./sky";
import { Around, OnTheGround } from "./things";
import { LushWorld } from "./world";
import { moons, MOST, plants, radius } from "@/lib/lula/planet";

const UP = new THREE.Vector3(0, 1, 0);

type Pile = "solid" | "gems" | "lit";
/** What learning grew, standing in the best spots there are. Built into a few shapes, so there's less to draw. */
export type Grown = ReturnType<typeof build>;
function build(points: Points, health: number, fresh: boolean, land: Land) {
  const spots = land.stands(MOST * BUCKETS.length + 1);
  const dry = 1 - health;
  const puffs: THREE.Matrix4[] = [];
  const piles: Record<Pile, THREE.BufferGeometry[]> = { solid: [], gems: [], lit: [] };
  const put = (g: THREE.BufferGeometry, into: Pile, place: THREE.Matrix4) => piles[into].push(g.applyMatrix4(place));
  const stand = (spot: (typeof spots)[number], size: number, droop: number) => {
    const q = new THREE.Quaternion().setFromUnitVectors(UP, spot.at).multiply(new THREE.Quaternion().setFromAxisAngle(UP, spot.turn));
    // Wilting things lean over and sink a little.
    q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), droop * dry));
    return new THREE.Matrix4().compose(spot.at.clone().multiplyScalar(0.99 + spot.h), q, new THREE.Vector3(size, size * (1 - 0.25 * dry), size));
  };
  BUCKETS.forEach((b, s) => {
    const x = plants(points[b.id]);
    for (let k = 0; k < x; k++) {
      // Turns the order around so every subject gets some of the best spots.
      const spot = spots[k * BUCKETS.length + ((s + k * 2) % BUCKETS.length)];
      const place = stand(spot, 0.4 + 0.6 * Math.min(1, (x - k) / 2), b.id === "math" || b.id === "talk" ? 0.12 : b.id === "mind" ? 0 : 0.95);
      if (b.id === "mind") {
        puffs.push(place.multiply(new THREE.Matrix4().compose(new THREE.Vector3(0, 0.235 - 0.09 * dry, 0), new THREE.Quaternion(), new THREE.Vector3(0.155, 0.1, 0.125))));
        continue;
      }
      put(LEARNED[b.id](), b.id === "math" ? "gems" : "solid", place);
      if (b.id === "talk") put(windows(), "lit", place);
    }
  });
  // Day one: a single sprout to look after.
  if (fresh) put(sprout(), "solid", stand(spots[0], 1.6, 0.9));
  const join = (list: THREE.BufferGeometry[]) => {
    const all = list.length ? mergeGeometries(list) : null;
    list.forEach((g) => g.dispose());
    return all;
  };
  return { solid: join(piles.solid), gems: join(piles.gems), lit: join(piles.lit), puffs, dry };
}

let spark: THREE.Texture | null = null;
/** A soft round light. */
export function softDot() {
  if (spark) return spark;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const f = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  f.addColorStop(0, "rgba(255,255,255,1)");
  f.addColorStop(0.35, "rgba(255,255,255,.38)");
  f.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = f;
  g.fillRect(0, 0, 128, 128);
  return (spark = new THREE.CanvasTexture(c));
}

// Only fetched when somebody has built one.
const Robots = lazy(() => import("./robots"));
const Riders = lazy(() => import("./riders"));
const CornerStore = lazy(() => import("./corner-store"));
const Clubhouse = lazy(() => import("./clubhouse"));
const WeatherGarden = lazy(() => import("./weather-garden").then((m) => ({ default: m.WeatherGarden })));
const PlanetSky = lazy(() => import("./weather-garden").then((m) => ({ default: m.PlanetSky })));
const NOTHING: string[] = [];

export function Planet({ seed, points, credits, health, turn, still, owned = NOTHING, bots = NOTHING, found = NOTHING, store = "", days = 0, club = "", cases = 0, weather = NOTHING, sky = "", pokes = 0, sun, fine, hdr }: { /** Jobs finished at the Weather Machine, and the weather they picked. */ weather?: string[]; sky?: string; /** Which planet it is. Every kid has their own number. */ seed: number; points: Points; credits: number; health: number; turn?: React.RefObject<number>; still?: boolean; owned?: string[]; /** Robots from the factory. */ bots?: string[]; /** Robots Mango brought home. */ found?: string[]; /** Their store, and how many days they ran it. */ store?: string; days?: number; /** Their detective club, and how many cases they solved. */ club?: string; cases?: number; pokes?: number; /** Which way the main light comes from. */ sun?: [number, number, number]; fine?: boolean; hdr?: boolean }) {
  const world = useRef<THREE.Group>(null);
  const turning = useRef<THREE.Group>(null);
  const all = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const joy = useRef(0);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else joy.current = 1;
  }, [pokes]);
  const land = landOf(seed);
  const key = [seed, ...BUCKETS.map((b) => points[b.id]), !credits, health.toFixed(2)].join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const grown = useMemo(() => build(points, health, !credits && !totalPoints(points), land), [key]);
  useEffect(
    () => () => {
      [grown.solid, grown.gems, grown.lit].forEach((g) => g?.dispose());
    },
    [grown]
  );
  // More learned is greener, further around. A wilting one goes bare from the far side in.
  const far = 1 - Math.exp(-(totalPoints(points) + credits) / 1500);
  // Day one is bare rock with one green patch around the first sprout.
  const goal = (0.13 + 0.87 * Math.pow(far, 0.75)) * (0.35 + 0.65 * health);
  const life = useRef(still ? goal : 0);
  const lush = Math.round(far * 6) / 6;
  const r = radius(points, credits);
  const rocks = useMemo(() => ["#FFF1C9", "#C9D1FF", "#FFD9A8"].map(moonMaterial), []);
  useEffect(() => () => rocks.forEach((m) => m.dispose()), [rocks]);
  useFrame(({ clock }, dt) => {
    const t = still ? 0 : clock.elapsedTime;
    const step = Math.min(dt, 0.05);
    // It comes to life when you arrive, and again whenever it grows.
    life.current = still ? goal : life.current + (goal - life.current) * step * 1.1;
    // It has no face, so it talks with its whole body: a slow breath, and a squash, a hop and a wiggle when you say hi.
    joy.current = still ? 0 : Math.max(0, joy.current - step * 0.85);
    const j = joy.current;
    const squash = Math.sin((1 - j) * 22) * j * j * 0.16 + Math.sin(t * 1.5) * 0.008 * health;
    body.current!.scale.set(1 + squash, 1 - squash, 1 + squash);
    body.current!.rotation.z = Math.sin((1 - j) * 16) * j * 0.3;
    body.current!.position.y = Math.abs(Math.sin((1 - j) * 9)) * j * 0.2;
    // It turns slower when it's wilting.
    world.current!.rotation.y = (turn?.current ?? 0) + t * (0.04 + 0.06 * health);
    turning.current!.rotation.y = t * 0.2;
    all.current!.position.y = Math.sin(t * 0.8) * 0.04;
  });
  return (
    <Here.Provider value={land}>
    <group ref={all}>
      {sky && sky !== "clear" && (
        <Suspense fallback={null}>
          <PlanetSky sky={sky} r={r} still={!!still} />
        </Suspense>
      )}
      <group ref={body}>
        <group rotation={[0.28, 0, 0.12]}>
          <group ref={world}>
            <OnTheGround owned={owned} r={r} />
            {bots.length > 0 && (
              <Suspense fallback={null}>
                <Robots bots={bots} r={r} still={!!still} pokes={pokes} />
              </Suspense>
            )}
            {found.length > 0 && (
              <Suspense fallback={null}>
                <Riders found={found} r={r} still={!!still} pokes={pokes} />
              </Suspense>
            )}
            {store && (
              <Suspense fallback={null}>
                <CornerStore store={store} r={r} still={!!still} visits={days} />
              </Suspense>
            )}
            {weather.length > 0 && (
              <Suspense fallback={null}>
                <WeatherGarden done={weather} r={r} still={!!still} />
              </Suspense>
            )}
            {club && (
              <Suspense fallback={null}>
                <Clubhouse club={club} r={r} still={!!still} cases={cases} />
              </Suspense>
            )}
            <group scale={r}>
              <LushWorld life={life} lush={lush} still={still} sun={sun} fine={fine} hdr={hdr} joy={joy} grown={grown} />
            </group>
          </group>
          <Around owned={owned} r={r * 1.1} still={!!still} />
        </group>
      </group>
      <group ref={turning} rotation={[0.35, 0, 0]}>
        {Array.from({ length: moons(credits) }, (_, i) => (
          <mesh key={i} position={[Math.cos(i * 2.1) * 1.72, 0.25 - i * 0.2, Math.sin(i * 2.1) * 1.72]}>
            <icosahedronGeometry args={[0.13 - i * 0.022, 8]} />
            <primitive object={rocks[i]} attach="material" />
          </mesh>
        ))}
      </group>
      {/* The glow it gives off, behind it and under it. */}
      <sprite position={[0, -0.12, -0.9]} scale={r * 6} renderOrder={-1}>
        <spriteMaterial map={softDot()} color="#ff9d2e" transparent opacity={(hdr ? 0.04 : 0.3) + (hdr ? 0.05 : 0.32) * health} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <pointLight position={[0, -1.9, 0.9]} color="#ffa63d" intensity={5 * health} distance={6} />
    </group>
    </Here.Provider>
  );
}
