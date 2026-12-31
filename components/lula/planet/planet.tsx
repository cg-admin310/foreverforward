"use client";

// The planet itself: a lush little world with a light inside it. What a kid
// learned stands on top, built into one shape so there's less to draw.

import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { bucket, BUCKETS, totalPoints, type BucketId, type Points } from "@/lib/lula/buckets";
import { rng } from "@/lib/lula/math";
import { ground, groundMaterial, heightAt, lightSpots, plantings, plantMaterial, seamAt, SHAPES, type Glow, type Shape } from "./terrain";
import { Around, OnTheGround } from "./things";
import { moons, MOST, plants, radius } from "@/lib/lula/planet";

const DRY = new THREE.Color("#8F7A58");
const UP = new THREE.Vector3(0, 1, 0);

/** Spots spread evenly over a ball. The top fills first, where you can see it. */
const SPOTS = (() => {
  const r = rng(77);
  const n = MOST * BUCKETS.length * 4;
  return Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n;
    const a = i * 2.39996;
    const s = Math.sqrt(1 - y * y);
    return { at: new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s), rank: -y + r() * 0.9, turn: r() * 6.28 };
  })
    // On dry land, and clear of the seams.
    .filter(({ at }) => heightAt(at) > 0.02 && heightAt(at) < 0.17 && seamAt(at) < 0.1)
    .sort((a, b) => a.rank - b.rank);
})();

type Part = [geo: THREE.BufferGeometry, color: string, x?: number, y?: number, z?: number, tilt?: number];
const ball = (r: number) => new THREE.IcosahedronGeometry(r, 1);
/** One of each thing, standing at 0 and pointing up. The second list glows. */
function grow(kind: BucketId): { solid: Part[]; glow?: Part[] } {
  const color = bucket(kind).color;
  if (kind === "math")
    return { solid: [[new THREE.OctahedronGeometry(0.075).scale(1, 2.1, 1), color, 0, 0.13], [new THREE.OctahedronGeometry(0.05).scale(1, 1.9, 1), "#FFA28C", 0.075, 0.07, 0.02, -0.4], [new THREE.OctahedronGeometry(0.045).scale(1, 1.8, 1), "#E24A2B", -0.06, 0.06, 0.04, 0.45]] };
  if (kind === "words")
    return {
      solid: [
        [new THREE.CylinderGeometry(0.012, 0.016, 0.2, 5), "#2F8F4E", 0, 0.1],
        ...Array.from({ length: 5 }, (_, i): Part => [ball(0.036), color, Math.cos((i * 6.283) / 5) * 0.055, 0.215, Math.sin((i * 6.283) / 5) * 0.055]),
        [ball(0.032), "#FF6B4A", 0, 0.225],
      ],
    };
  if (kind === "science")
    return { solid: [[new THREE.CylinderGeometry(0.02, 0.03, 0.14, 6), "#8A5A3B", 0, 0.07], [new THREE.ConeGeometry(0.11, 0.18, 7), "#12A088", 0, 0.2], [new THREE.ConeGeometry(0.08, 0.15, 7), color, 0, 0.29]] };
  if (kind === "talk")
    return {
      solid: [[new THREE.BoxGeometry(0.13, 0.1, 0.11), "#F3F5FF", 0, 0.05], [new THREE.ConeGeometry(0.115, 0.09, 4).rotateY(Math.PI / 4), color, 0, 0.145]],
      glow: [[new THREE.BoxGeometry(0.035, 0.04, 0.115), "#FFD766", 0.03, 0.055], [new THREE.BoxGeometry(0.035, 0.04, 0.115), "#FFD766", -0.03, 0.055]],
    };
  return { solid: [[ball(0.055), "#FFD3E6", 0, 0.27], [ball(0.042), color, 0.06, 0.262, 0.01], [ball(0.04), "#FFE6F1", -0.058, 0.262, 0.01]] };
}

function paint(geo: THREE.BufferGeometry, color: THREE.Color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute("uv");
  const n = g.attributes.position.count;
  g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [color.r, color.g, color.b][i % 3]), 3));
  // Flat faces, like cut paper.
  g.computeVertexNormals();
  return g;
}

/** What learning grew, standing in the best spots there are. */
function build(points: Points, health: number, fresh: boolean) {
  const dry = 1 - health;
  const solid: THREE.BufferGeometry[] = [];
  const glow: THREE.BufferGeometry[] = [];
  const put = (parts: Part[], into: THREE.BufferGeometry[], place: THREE.Matrix4, fade: number) => {
    for (const [geo, color, x = 0, y = 0, z = 0, tilt = 0] of parts) {
      if (tilt) geo.rotateZ(tilt);
      geo.translate(x, y, z);
      into.push(paint(geo, new THREE.Color(color).lerp(DRY, dry * fade)).applyMatrix4(place));
    }
  };
  const stand = (spot: (typeof SPOTS)[number], size: number, droop: number) => {
    const q = new THREE.Quaternion().setFromUnitVectors(UP, spot.at).multiply(new THREE.Quaternion().setFromAxisAngle(UP, spot.turn));
    // Wilting things lean over and sink a little.
    q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), droop * dry));
    return new THREE.Matrix4().compose(spot.at.clone().multiplyScalar(0.99 + heightAt(spot.at)), q, new THREE.Vector3(size, size * (1 - 0.25 * dry), size));
  };
  BUCKETS.forEach((b, s) => {
    const x = plants(points[b.id]);
    for (let k = 0; k < x; k++) {
      const parts = grow(b.id);
      // Turns the order around so every subject gets some of the best spots.
      const spot = SPOTS[k * BUCKETS.length + ((s + k * 2) % BUCKETS.length)];
      const place = stand(spot, 0.4 + 0.6 * Math.min(1, (x - k) / 2), b.id === "math" || b.id === "talk" ? 0.12 : b.id === "mind" ? 0 : 0.95);
      put(parts.solid, solid, place, 0.8);
      if (parts.glow) put(parts.glow, glow, place, 1);
    }
  });
  // Day one: a single sprout to look after.
  if (fresh)
    put([[new THREE.CylinderGeometry(0.014, 0.02, 0.16, 5), "#2F8F4E", 0, 0.08], [ball(0.05).scale(1.5, 0.5, 0.8), "#7BDB6B", 0.06, 0.17, 0, 0.5], [ball(0.05).scale(1.5, 0.5, 0.8), "#7BDB6B", -0.06, 0.15, 0, -0.5]], solid, stand(SPOTS[0], 1.2, 0.9), 0.8);
  const join = (list: THREE.BufferGeometry[]) => {
    const all = list.length ? mergeGeometries(list) : null;
    list.forEach((g) => g.dispose());
    return all;
  };
  return { solid: join(solid), glow: join(glow) };
}

/* The wild part is the same on every planet, so it's only made once. */
let wild: { ground: THREE.BufferGeometry; shapes: Record<Shape, THREE.BufferGeometry>; lights: THREE.Vector3[] } | null = null;
const nature = () => (wild ??= { ground: ground(44), shapes: Object.fromEntries((Object.keys(SHAPES) as Shape[]).map((k) => [k, SHAPES[k]()])) as Record<Shape, THREE.BufferGeometry>, lights: lightSpots(16) });

const SEA_V = "varying vec3 vN; varying vec3 vE; varying vec3 vD; void main() { vD = normalize(position); vec4 e = modelViewMatrix * vec4(position, 1.0); vE = normalize(-e.xyz); vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * e; }";
const SEA_F = `varying vec3 vN; varying vec3 vE; varying vec3 vD; uniform float uTime; uniform float uLife;
void main() {
  vec3 w = vec3(sin(vD.x * 38.0 + uTime * 0.9) + sin(vD.z * 51.0 - uTime * 0.7), sin(vD.y * 43.0 + uTime * 0.8), sin(vD.z * 35.0 + vD.x * 22.0 + uTime));
  vec3 n = normalize(vN + w * 0.035);
  float rim = pow(1.0 - max(dot(n, vE), 0.0), 2.2);
  float sun = pow(max(dot(reflect(-normalize(vec3(0.45, 0.7, 0.55)), n), vE), 0.0), 60.0);
  float day = 0.55 + 0.45 * max(dot(n, normalize(vec3(0.45, 0.7, 0.55))), 0.0);
  vec3 c = mix(vec3(0.02, 0.42, 0.55), vec3(0.25, 0.82, 0.85), rim) * day;
  // Light from inside, coming up through the water.
  c += vec3(1.0, 0.6, 0.2) * 0.16 * (1.0 - rim) * (0.8 + 0.2 * sin(uTime + vD.y * 5.0));
  gl_FragColor = vec4(c + sun * 0.9, mix(0.5, 0.95, rim));
  #include <colorspace_fragment>
}`;
const AIR_F = `varying vec3 vN; varying vec3 vE; varying vec3 vD; uniform float uLife;
void main() {
  // Bright right at the planet's edge, gone at the edge of the shell.
  float a = smoothstep(0.0, 0.66, dot(-vN, vE));
  vec3 c = mix(vec3(1.0, 0.6, 0.18), vec3(0.45, 0.84, 1.0), smoothstep(-0.5, 0.4, vN.y));
  gl_FragColor = vec4(c, pow(a, 4.0) * 0.42 * (0.6 + 0.4 * uLife));
  #include <colorspace_fragment>
}`;
const BEAM_V = "varying float vH; varying float vF; uniform float uTime; void main() { vH = uv.y; vec4 w = instanceMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * mat3(instanceMatrix) * normal); vec4 e = modelViewMatrix * w; vF = abs(dot(n, normalize(-e.xyz))) * (0.75 + 0.25 * sin(uTime * 0.8 + instanceMatrix[3].x * 12.0)); gl_Position = projectionMatrix * e; }";
const BEAM_F = "varying float vH; varying float vF; uniform float uLife; void main() { gl_FragColor = vec4(1.0, 0.78, 0.36, pow(1.0 - vH, 1.7) * pow(vF, 1.6) * 0.42 * (0.4 + 0.6 * uLife)); }";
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

function Plants({ kind, spots, material }: { kind: Shape; spots: THREE.Matrix4[]; material: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    spots.forEach((m, i) => ref.current!.setMatrixAt(i, m));
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [spots]);
  return spots.length ? <instancedMesh key={spots.length} ref={ref} args={[nature().shapes[kind], material, spots.length]} frustumCulled={false} dispose={null} /> : null;
}

/** The living ground: land, sea, everything wild on it, clouds, and the light getting out. */
export function LushWorld({ life, lush = 0.6, still }: { /** 0 to 1. Read every frame, so it can follow a scroll. */ life: React.RefObject<number>; lush?: number; still?: boolean }) {
  const { ground: land, lights } = nature();
  const kit = useMemo(() => {
    const u: Glow = { uTime: { value: 0 }, uLife: { value: 1 }, uFrom: { value: new THREE.Vector3(0.25, 0.62, 0.74).normalize() } };
    const see = { transparent: true, depthWrite: false } as const;
    const lit = { ...see, blending: THREE.AdditiveBlending } as const;
    return {
      u,
      ground: groundMaterial(u),
      plant: plantMaterial(u),
      sea: new THREE.ShaderMaterial({ ...see, uniforms: u as never, vertexShader: SEA_V, fragmentShader: SEA_F }),
      air: new THREE.ShaderMaterial({ ...lit, side: THREE.BackSide, uniforms: u as never, vertexShader: SEA_V, fragmentShader: AIR_F }),
      beam: new THREE.ShaderMaterial({ ...lit, side: THREE.DoubleSide, uniforms: u as never, vertexShader: BEAM_V, fragmentShader: BEAM_F }),
    };
  }, []);
  useEffect(() => () => [kit.ground, kit.plant, kit.sea, kit.air, kit.beam].forEach((m) => m.dispose()), [kit]);
  const spots = useMemo(() => plantings(lush), [lush]);
  const beams = useRef<THREE.InstancedMesh>(null);
  const clouds = useRef<THREE.Group>(null);
  const motes = useRef<THREE.Points>(null);
  useLayoutEffect(() => {
    const q = new THREE.Quaternion();
    lights.forEach((d, i) => {
      const k = 0.8 + ((i * 37) % 10) / 14;
      beams.current!.setMatrixAt(i, new THREE.Matrix4().compose(d.clone().multiplyScalar(0.97 + 0.21 * k), q.setFromUnitVectors(UP, d), new THREE.Vector3(1, k, 1)));
    });
    beams.current!.instanceMatrix.needsUpdate = true;
  }, [lights]);
  const dust = useMemo(() => {
    const r = rng(91);
    const at = new Float32Array(90 * 3);
    for (let i = 0; i < 90; i++) lights[i % lights.length].clone().add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.3)).normalize().multiplyScalar(1.06 + r() * 0.34).toArray(at, i * 3);
    return at;
  }, [lights]);
  const puffs = useMemo(() => {
    const r = rng(17);
    return Array.from({ length: 7 }, (_, i) => {
      const y = [-0.35, 0.5, 0.12, 0.72, -0.1, 0.34, -0.55][i];
      const a = i * 2.1 + r();
      const s = Math.sqrt(1 - y * y);
      const d = new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s);
      return { d, q: new THREE.Quaternion().setFromUnitVectors(UP, d), k: 0.75 + r() * 0.6 };
    });
  }, []);
  useFrame(({ clock }) => {
    // Shader numbers change every frame on purpose. React never reads them.
    // eslint-disable-next-line react-hooks/immutability
    kit.u.uTime.value = still ? 2 : clock.elapsedTime;
    kit.u.uLife.value = life.current;
    if (clouds.current) {
      clouds.current.rotation.y = still ? 0 : clock.elapsedTime * 0.035;
      clouds.current.scale.setScalar(0.94 + 0.06 * life.current);
      clouds.current.visible = life.current > 0.35;
    }
    if (motes.current) motes.current.scale.setScalar(1 + (still ? 0 : Math.sin(clock.elapsedTime * 0.5) * 0.02));
  });
  return (
    <group>
      <mesh geometry={land} material={kit.ground} dispose={null} />
      {(Object.keys(spots) as Shape[]).map((k) => (
        <Plants key={k} kind={k} spots={spots[k]} material={kit.plant} />
      ))}
      <mesh material={kit.sea} renderOrder={1}>
        <sphereGeometry args={[1.003, 72, 48]} />
      </mesh>
      <instancedMesh ref={beams} args={[undefined, kit.beam, lights.length]} frustumCulled={false} renderOrder={3}>
        <cylinderGeometry args={[0.085, 0.018, 0.42, 14, 1, true]} />
      </instancedMesh>
      <points ref={motes} renderOrder={3}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[dust, 3]} />
        </bufferGeometry>
        <pointsMaterial map={softDot()} color="#ffd98a" size={0.035} transparent depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
      </points>
      <group ref={clouds}>
        {puffs.map((p, i) => (
          <group key={i} position={p.d.clone().multiplyScalar(1.25)} quaternion={p.q} scale={p.k}>
            {[[0, 0, 0, 0.062], [0.062, -0.008, 0.01, 0.046], [-0.062, -0.01, -0.012, 0.05], [0.018, 0.012, 0.045, 0.042], [0.112, -0.016, 0, 0.028]].map(([x, y, z, r], k) => (
              <mesh key={k} position={[x, y, z]} scale={[1, 0.62, 1]}>
                <sphereGeometry args={[r, 14, 10]} />
                <meshStandardMaterial color="#ffffff" roughness={1} emissive="#8fb6d8" emissiveIntensity={0.28} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      <mesh material={kit.air} renderOrder={2}>
        <sphereGeometry args={[1.32, 48, 32]} />
      </mesh>
    </group>
  );
}

// Only fetched when somebody has built one.
const Robots = lazy(() => import("./robots"));
const Riders = lazy(() => import("./riders"));
const CornerStore = lazy(() => import("./corner-store"));
const Clubhouse = lazy(() => import("./clubhouse"));
const WeatherGarden = lazy(() => import("./weather-garden").then((m) => ({ default: m.WeatherGarden })));
const PlanetSky = lazy(() => import("./weather-garden").then((m) => ({ default: m.PlanetSky })));
const NOTHING: string[] = [];

export function Planet({ points, credits, health, turn, still, owned = NOTHING, bots = NOTHING, found = NOTHING, store = "", days = 0, club = "", cases = 0, weather = NOTHING, sky = "", pokes = 0 }: { /** Jobs finished at the Weather Machine, and the weather they picked. */ weather?: string[]; sky?: string; points: Points; credits: number; health: number; turn?: React.RefObject<number>; still?: boolean; owned?: string[]; /** Robots from the factory. */ bots?: string[]; /** Robots Mango brought home. */ found?: string[]; /** Their store, and how many days they ran it. */ store?: string; days?: number; /** Their detective club, and how many cases they solved. */ club?: string; cases?: number; pokes?: number }) {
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
  const key = [...BUCKETS.map((b) => points[b.id]), !credits, health.toFixed(2)].join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const { solid, glow } = useMemo(() => build(points, health, !credits && !totalPoints(points)), [key]);
  useEffect(
    () => () => {
      solid?.dispose();
      glow?.dispose();
    },
    [solid, glow]
  );
  // More learned is greener, further around. A wilting one goes bare from the far side in.
  const grown = 1 - Math.exp(-(totalPoints(points) + credits) / 900);
  const goal = (0.66 + 0.34 * grown) * (0.35 + 0.65 * health);
  const life = useRef(still ? goal : 0);
  const lush = Math.round((0.35 + 0.65 * grown) * 4) / 4;
  const r = radius(points, credits);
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
              <LushWorld life={life} lush={lush} still={still} />
              {solid && (
                <mesh geometry={solid}>
                  <meshLambertMaterial vertexColors />
                </mesh>
              )}
              {glow && (
                <mesh geometry={glow}>
                  <meshBasicMaterial vertexColors toneMapped={false} />
                </mesh>
              )}
            </group>
          </group>
          <Around owned={owned} r={r * 1.1} still={!!still} />
        </group>
      </group>
      <group ref={turning} rotation={[0.35, 0, 0]}>
        {Array.from({ length: moons(credits) }, (_, i) => (
          <mesh key={i} position={[Math.cos(i * 2.1) * 1.72, 0.25 - i * 0.2, Math.sin(i * 2.1) * 1.72]}>
            <icosahedronGeometry args={[0.13 - i * 0.022, 3]} />
            <meshStandardMaterial color={["#FFF1C9", "#C9D1FF", "#FFD9A8"][i]} roughness={1} />
          </mesh>
        ))}
      </group>
      {/* The glow it gives off, behind it and under it. */}
      <sprite position={[0, -0.12, -0.9]} scale={r * 6} renderOrder={-1}>
        <spriteMaterial map={softDot()} color="#ff9d2e" transparent opacity={0.3 + 0.32 * health} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <pointLight position={[0, -1.9, 0.9]} color="#ffa63d" intensity={5 * health} distance={6} />
    </group>
  );
}
