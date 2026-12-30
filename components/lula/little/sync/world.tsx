"use client";

// The 3D world behind the Full Sync page. One unit is one screen pixel at the
// depth of the page, so things here can stand right beside the words, and
// anything farther back drifts by slower as you scroll.

import { createContext, Suspense, useContext, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { rng } from "@/lib/lula/math";
import { CREW } from "@/lib/lula/little/full-sync";
import { sync, useSync } from "@/lib/lula/little/sync-state";
import { softDot } from "@/components/lula/planet/planet";
import { CHAPTERS, makeSky, NOISE } from "./sky";
import { BigFan, Land, NightCity, Shine } from "./lands";
import { PcBuild } from "./pc-build";
import { paperFan, paperPlane } from "./shapes";

const FOV = 30;
const far = (h: number) => h / 2 / Math.tan((FOV * Math.PI) / 360);

export interface Spot {
  top: number;
  height: number;
}
export interface Kid extends Spot {
  x: number;
  width: number;
}
/** Where everything on the page is, measured from the top of the trip. */
export interface Places {
  parts: Spot[];
  kids: Kid[];
}
interface Trip {
  places: React.RefObject<Places>;
  /** How far the page has moved under the picture. */
  gone: React.RefObject<number>;
  still: boolean;
}
const TripContext = createContext<Trip>(null!);
const useTrip = () => useContext(TripContext);

/** Holds something beside one part of the page. `x` runs from -1 to 1 across the screen, `y` from 0 to 1 down that part. */
function At({ part, x, y, z, size, turn = 0, bob = 0.02, phone, children }: { part: number; /** Where it goes instead on a narrow screen. */ phone?: [y: number, size: number]; x: number; y: number; z: number; size: number; turn?: number; bob?: number; children: React.ReactNode }) {
  const me = useRef<THREE.Group>(null);
  const { places, gone, still } = useTrip();
  useFrame(({ size: s, clock, pointer }) => {
    const p = places.current.parts[part];
    if (!me.current || !p) return;
    const D = far(s.height);
    const deep = z * s.height;
    const k = (D - deep) / D;
    const [ay, big] = phone && s.width < 640 ? phone : [y, size];
    const r = big * Math.min(s.height, s.width * 1.25);
    const t = still ? 0 : clock.elapsedTime;
    const down = p.top + ay * p.height - gone.current - s.height / 2;
    me.current.visible = Math.abs(down) < (s.height / 2) * k + r * 2.4;
    if (!me.current.visible) return;
    me.current.position.set(x * (s.width / 2) * k + (still ? 0 : pointer.x * -z * 34), -down + Math.sin(t * 0.7 + x * 9 + y * 5) * r * bob, deep);
    me.current.rotation.set(0.24, turn + (still ? 0 : Math.sin(t * 0.16 + x * 4) * 0.35 + pointer.x * 0.1), 0);
    me.current.scale.setScalar(r);
  });
  return (
    <group ref={me}>
      <Suspense fallback={null}>{children}</Suspense>
    </group>
  );
}

function Water({ x, z, tall, wide }: { x: number; z: number; tall: number; wide: number }) {
  const { still } = useTrip();
  const m = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { uTime: { value: 0 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; p.z += (1. - uv.y) * .06; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
        fragmentShader: `varying vec2 vUv; uniform float uTime; ${NOISE}
void main(){ float n = noise(vec2(vUv.x * 9., vUv.y * 5. + uTime * 2.4)); float side = smoothstep(0., .16, vUv.x) * smoothstep(1., .84, vUv.x);
gl_FragColor = vec4(mix(vec3(.55, .86, .96), vec3(1.), smoothstep(.45, .75, n)), side * smoothstep(0., .45, vUv.y) * .92); }`,
      }),
    []
  );
  const mesh = useRef<THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>>(null);
  useFrame(({ clock }) => {
    if (mesh.current && !still) mesh.current.material.uniforms.uTime.value = clock.elapsedTime;
  });
  return (
    <mesh ref={mesh} material={m} position={[x, 0.05 - tall / 2, z]}>
      <planeGeometry args={[wide, tall]} />
    </mesh>
  );
}

/** A few small clouds, always behind the islands. */
function Clouds({ part, seed, y, many = 3, color = "#ffffff" }: { part: number; seed: number; y: number; many?: number; color?: string }) {
  const puffs = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: many }, (_, i) => ({ x: (i / (many - 1)) * 2.5 - 1.25, y: y + (r() - 0.5) * 0.16, z: 2.4 + r() * 0.9, s: 0.1 + r() * 0.07, go: 0.004 + r() * 0.008, dots: Array.from({ length: 6 }, (_, k) => [(k - 2.5) * 0.62, (r() - 0.35) * 0.55, (r() - 0.5) * 0.5, 0.62 + r() * 0.55] as const) }));
  }, [seed, y, many]);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const { places, gone, still } = useTrip();
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ size: s, clock }) => {
    const p = places.current.parts[part];
    const m = mesh.current;
    if (!m || !p) return;
    const D = far(s.height);
    let i = 0;
    for (const c of puffs) {
      const k = D / (D + c.z * s.height);
      const x = ((((c.x + (still ? 0 : clock.elapsedTime * c.go) + 1.4) % 2.8) + 2.8) % 2.8) - 1.4;
      const r = c.s * Math.min(s.height, s.width * 1.2);
      const down = p.top + c.y * p.height - gone.current - s.height / 2;
      for (const [dx, dy, dz, big] of c.dots) {
        o.position.set((x * s.width) / 2 / k + dx * r, -down + dy * r * 0.7, -c.z * s.height + dz * r);
        o.scale.set(big * r, big * r * 0.72, big * r);
        o.updateMatrix();
        m.setMatrixAt(i++, o.matrix);
      }
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, many * 6]} frustumCulled={false}>
      <sphereGeometry args={[1, 18, 12]} />
      <meshLambertMaterial color={color} emissive={color} emissiveIntensity={0.28} />
    </instancedMesh>
  );
}

// ---------- The four kids. Their armor climbs up from their shoes.

const KID_FRAG = /* glsl */ `
varying vec2 vUv; uniform sampler2D uOff, uOn; uniform float uUp, uTime; ${NOISE}
void main(){
  float edge = vUv.y + (fbm(vUv * vec2(7., 9.) + uTime * .5) - .5) * .34;
  float d = uUp * 1.5 - .24 - edge;
  vec4 a = texture2D(uOff, vUv), b = texture2D(uOn, vUv);
  vec4 c = mix(a, b, smoothstep(-.012, .012, d));
  float busy = step(.001, uUp) * step(uUp, .999);
  float hot = busy * (1. - smoothstep(0., .075, abs(d)));
  c.rgb = mix(c.rgb, vec3(1., .86, .42) * c.a, hot * .92);
  gl_FragColor = c;
}`;
/** How much room the outline gets, as a share of how tall the kid is. */
const ROOM = 0.03;
/** The kid with a cream line all the way around, and a thin navy one outside it, so they stand out from any city. */
function outlined(img: HTMLImageElement) {
  const h = Math.min(1100, img.height);
  const w = (img.width / img.height) * h;
  const pad = h * ROOM;
  const sheet = () => Object.assign(document.createElement("canvas"), { width: Math.round(w + pad * 2), height: Math.round(h + pad * 2) });
  const out = sheet();
  const pen = out.getContext("2d")!;
  for (const [color, wide] of [["#101d38", 0.021], ["#fffdf5", 0.0145]] as const) {
    const shape = sheet();
    const c = shape.getContext("2d")!;
    c.drawImage(img, pad, pad, w, h);
    c.globalCompositeOperation = "source-in";
    c.fillStyle = color;
    c.fillRect(0, 0, shape.width, shape.height);
    for (let i = 0; i < 32; i++) pen.drawImage(shape, Math.cos((i / 16) * Math.PI) * h * wide, Math.sin((i / 16) * Math.PI) * h * wide);
  }
  pen.drawImage(img, pad, pad, w, h);
  return new THREE.CanvasTexture(out);
}
function Hero({ n, up }: { n: number; up: boolean }) {
  const who = CREW[n];
  const [off, on] = useLoader(THREE.TextureLoader, [`/images/lula/players/${who.id}-action.webp`, `/images/lula/players/${who.id}-action-armor.webp`]);
  const box = useRef<THREE.Group>(null);
  const body = useRef<THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>>(null);
  const pad = useRef<THREE.Group>(null);
  const rings = useRef<THREE.Group>(null);
  const haze = useRef<THREE.Sprite>(null);
  const { places, gone, still } = useTrip();
  const p = useRef(0);
  const hop = useRef(9);
  const was = useRef(up);
  const gl = useThree((s) => s.gl);
  const stuff = useMemo(() => {
    const [uOff, uOn] = [off, on].map((t) => {
      const c = outlined(t.image as HTMLImageElement);
      // The colors go straight through, so the art looks the way it was drawn.
      c.colorSpace = THREE.NoColorSpace;
      c.premultiplyAlpha = true;
      c.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());
      return { value: c };
    });
    return new THREE.ShaderMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, uniforms: { uOff, uOn, uUp: { value: 0 }, uTime: { value: 0 } }, vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, fragmentShader: KID_FRAG });
  }, [off, on, gl]);
  const card = useMemo(() => new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), []);
  const pic = off.image as HTMLImageElement;
  const ratio = pic.width / pic.height;
  // The card is a little bigger than the picture, to leave room for the outline.
  const [wide1, tall1] = [ratio + ROOM * 2, 1 + ROOM * 2];
  useFrame(({ size: s, clock, pointer }, dt) => {
    const k = places.current.kids[n];
    if (!box.current || !body.current || !k) return;
    const step = Math.min(dt, 0.05);
    const t = still ? 0 : clock.elapsedTime;
    if (was.current !== up) {
      was.current = up;
      hop.current = 0;
    }
    hop.current += step;
    p.current = still ? Number(up) : THREE.MathUtils.clamp(p.current + (up ? step : -step) / 0.95, 0, 1);
    const tall = k.height * who.tall;
    const feet = -(k.top + k.height - gone.current - s.height / 2);
    box.current.visible = Math.abs(feet) < s.height;
    const j = still || hop.current > 0.7 ? 0 : Math.sin((hop.current / 0.7) * Math.PI);
    box.current.position.set(k.x - s.width / 2, feet, 0);
    const breath = still ? 0 : Math.sin(t * 1.7 + n * 1.3) * 0.006;
    const squash = hop.current > 0.7 && hop.current < 0.95 && !still ? Math.sin(((hop.current - 0.7) / 0.25) * Math.PI) * 0.05 : 0;
    body.current.scale.set(tall * wide1 * (1 + squash - breath), tall * tall1 * (1 + breath - squash + j * 0.03), 1);
    body.current.position.set(0, (j * 0.1 - ROOM) * tall, 2);
    haze.current!.scale.set(tall * 0.95, tall * 1.35, 1);
    haze.current!.position.y = tall * 0.52;
    body.current.rotation.y = still ? 0 : THREE.MathUtils.damp(body.current.rotation.y, (pointer.x - (k.x / s.width) * 2 + 1) * 0.16, 4, step);
    body.current.material.uniforms.uUp.value = p.current;
    body.current.material.uniforms.uTime.value = t;
    const wide = Math.min(tall * 0.24, k.width * 0.47);
    pad.current!.scale.setScalar(wide);
    pad.current!.position.y = -wide * 0.03;
    rings.current!.children.forEach((r, i) => {
      const life = still ? 0.4 : (t * 0.45 + i / 3 + n * 0.2) % 1;
      r.position.y = -0.2 - life * 0.75;
      r.scale.setScalar(0.72 - life * 0.42);
      ((r as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (1 - life) * (0.45 + p.current * 0.5);
    });
  });
  return (
    <group ref={box}>
      {/* A bright haze, so the city sits back and the kid comes forward. */}
      <sprite ref={haze} position={[0, 0, -60]}>
        <spriteMaterial map={softDot()} color="#d9f4ff" transparent opacity={0.6} depthWrite={false} />
      </sprite>
      <group ref={pad} rotation={[0.2, 0, 0]}>
        <mesh position={[0, -0.07, 0]}>
          <cylinderGeometry args={[1, 0.78, 0.13, 48]} />
          <meshBasicMaterial color="#c9f7ff" transparent opacity={0.3} depthWrite={false} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.03, 0]}>
          <torusGeometry args={[1, 0.045, 10, 60]} />
          <meshLambertMaterial color="#ffb92e" emissive="#ffb92e" emissiveIntensity={0.35} />
        </mesh>
        <group ref={rings}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[1, 0.035, 8, 48]} />
              <meshBasicMaterial color="#17b8c4" transparent depthWrite={false} />
            </mesh>
          ))}
        </group>
      </group>
      <mesh ref={body} geometry={card} material={stuff} renderOrder={3} />
    </group>
  );
}

// ---------- Inside the data center: two walls of servers, big fans, and the air moving through.

const RACK = /* glsl */ `
varying vec2 vUv; uniform float uTime, uDpr; uniform vec2 uEdge; uniform sampler2D uRack, uLights; ${NOISE}
void main(){
  vec2 g = vUv * vec2(10., 2.); vec2 id = floor(g); vec2 f = fract(g);
  vec2 cell = floor(f * vec2(23., 24.)); float h = hash(cell + id * 37.);
  float inside = step(.09, f.x) * step(f.x, .91);
  float blink = mix(1., .3 + .85 * smoothstep(-.35, .6, sin(uTime * (.6 + h * 1.7) + h * 60.)), inside);
  // Measured from the wall, not from the repeat, so there is no seam between racks.
  vec2 dx = dFdx(g), dy = dFdy(g);
  vec3 c = textureGrad(uRack, f, dx, dy).rgb * vec3(.74, .8, 1.) + textureGrad(uLights, f, dx, dy).rgb * blink * .85;
  float a = smoothstep(uEdge.x + 30., uEdge.x + 190., gl_FragCoord.y / uDpr) * smoothstep(uEdge.y - 60., uEdge.y - 230., gl_FragCoord.y / uDpr) * smoothstep(0., .22, vUv.x) * smoothstep(1., .92, vUv.x);
  gl_FragColor = vec4(c, a);
}`;
const AIR = 150;
function Servers({ part }: { part: number }) {
  const all = useRef<THREE.Group>(null);
  const walls = useRef<THREE.Group>(null);
  const fans = useRef<THREE.Group>(null);
  const blades = useRef<(THREE.Group | null)[]>([]);
  const air = useRef<THREE.Points>(null);
  const { places, gone, still } = useTrip();
  const [rack, lights] = useLoader(THREE.TextureLoader, ["/images/lula/sync/rack.webp", "/images/lula/sync/rack-lights.webp"]);
  const gl = useThree((s) => s.gl);
  const mat = useMemo(() => {
    for (const t of [rack, lights]) {
      t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
      t.needsUpdate = true;
    }
    return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: { value: 0 }, uDpr: { value: 1 }, uEdge: { value: new THREE.Vector2() }, uRack: { value: rack }, uLights: { value: lights } }, vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, fragmentShader: RACK });
  }, [rack, lights, gl]);
  const { at, tint, seeds } = useMemo(() => {
    const r = rng(8);
    return { at: new Float32Array(AIR * 3), tint: new Float32Array(AIR * 3), seeds: Array.from({ length: AIR }, () => [r(), r(), r(), 0.05 + r() * 0.07]) };
  }, []);
  useFrame(({ size: s, clock, viewport }, dt) => {
    const p = places.current.parts[part];
    if (!all.current || !p) return;
    const down = p.top + p.height / 2 - gone.current - s.height / 2;
    all.current.visible = Math.abs(down) < (s.height + p.height) * 0.75;
    if (!all.current.visible) return;
    const t = still ? 0 : clock.elapsedTime;
    all.current.position.y = -down;
    const tall = Math.max(p.height * 1.3, s.height * 1.7);
    const half = Math.max(s.width * 0.5, 210);
    walls.current!.children.forEach((w, i) => {
      const side = i ? 1 : -1;
      w.position.set(side * half, 0, -s.height * 1.35);
      w.rotation.y = side * -Math.PI * 0.46;
      w.scale.set(s.height * 3.3, tall, 1);
      // The walls melt away before the next sky starts pouring in.
      const u = ((w as THREE.Mesh).material as THREE.ShaderMaterial).uniforms;
      u.uTime.value = t;
      u.uDpr.value = viewport.dpr;
      const top = p.top - gone.current;
      u.uEdge.value.set(s.height - top - p.height, s.height - top);
    });
    fans.current!.children.forEach((f, i) => {
      const side = i % 2 ? 1 : -1;
      f.position.set(side * half * 0.93, (Math.floor(i / 2) - 0.5) * -s.height * 0.62, -s.height * (0.5 + Math.floor(i / 2) * 0.75));
      f.rotation.y = side * -Math.PI * 0.42;
      f.scale.setScalar(s.height * 0.2);
      const b = blades.current[i];
      if (b && !still) b.rotation.z -= Math.min(dt, 0.05) * (3.2 + i * 0.5);
    });
    seeds.forEach(([x, y, o, v], i) => {
      const life = (o + t * v) % 1;
      at.set([(life - 0.5) * s.width * 1.9, (y - 0.5) * tall * 0.9 + Math.sin(life * 9 + y * 20) * 34, -s.height * (0.15 + x * 1.3)], i * 3);
      // Air goes in cool and comes out warm.
      const k = THREE.MathUtils.smoothstep(life, 0.36, 0.64);
      tint.set([0.3 + k * 0.7, 0.8 - k * 0.22, 1 - k * 0.75], i * 3);
    });
    air.current!.geometry.attributes.position.needsUpdate = true;
    air.current!.geometry.attributes.color.needsUpdate = true;
  });
  return (
    <group ref={all}>
      <group ref={walls}>
        {[0, 1].map((i) => (
          <mesh key={i} material={mat} renderOrder={1}>
            <planeGeometry />
          </mesh>
        ))}
      </group>
      <group ref={fans}>
        {[0, 1, 2, 3].map((i) => (
          <group key={i}>
            <BigFan spin={(g) => void (blades.current[i] = g)} />
          </group>
        ))}
      </group>
      <points ref={air} frustumCulled={false} renderOrder={4}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[at, 3]} />
          <bufferAttribute attach="attributes-color" args={[tint, 3]} />
        </bufferGeometry>
        <pointsMaterial map={softDot()} vertexColors size={13} sizeAttenuation={false} transparent opacity={0.8} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </group>
  );
}

function Mill() {
  const spin = useRef<THREE.Group>(null);
  const { still } = useTrip();
  useFrame((_, dt) => {
    if (spin.current && !still) spin.current.rotation.z -= Math.min(dt, 0.05) * 1.5;
  });
  return (
    <group position={[0.25, 0.05, 0.2]}>
      <group ref={spin} position={[0, 1.06, 0.1]}>
        {[0, 1, 2].map((i) => (
          <group key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]}>
            <mesh position={[0, 0.3, 0]} scale={[0.045, 0.36, 0.014]}>
              <sphereGeometry args={[1, 14, 10]} />
              <meshLambertMaterial color="#fffaf0" />
            </mesh>
          </group>
        ))}
        <mesh>
          <sphereGeometry args={[0.055, 20, 14]} />
          <meshLambertMaterial color="#eeb04a" />
        </mesh>
      </group>
    </group>
  );
}

const FAN_COLORS = ["#ff7a59", "#fffdf5", "#ffb92e", "#2f6fd0"];
function Papers({ part }: { part: number }) {
  const fan = useMemo(() => paperFan(), []);
  const plane = useMemo(() => paperPlane(), []);
  const fans = useRef<THREE.Group>(null);
  const planes = useRef<THREE.Group>(null);
  const { places, gone, still } = useTrip();
  useFrame(({ size: s, clock }) => {
    const p = places.current.parts[part];
    if (!fans.current || !planes.current || !p) return;
    const t = still ? 1 : clock.elapsedTime;
    const D = far(s.height);
    const top = -(p.top - gone.current - s.height / 2);
    fans.current.children.forEach((f, i) => {
      const deep = s.height * (0.25 + (i % 3) * 0.3);
      const k = (D + deep) / D;
      const side = i % 2 ? 1 : -1;
      f.position.set(side * s.width * 0.5 * k * (0.8 + (i % 3) * 0.09), top - p.height * (0.12 + i * 0.155), -deep);
      f.rotation.set(Math.sin(t * 1.1 + i) * 0.3, Math.sin(t * 0.7 + i * 2) * 0.5, side * -0.3 + Math.sin(t * 1.7 + i * 1.4) * 0.28);
      f.scale.setScalar(Math.min(s.height, s.width * 1.1) * 0.12);
    });
    planes.current.children.forEach((f, i) => {
      const a = t * 0.24 + i * 0.42;
      const r = s.width * 0.62;
      f.position.set(Math.sin(a) * r, top - p.height * 0.5 + Math.sin(a * 2 + i) * p.height * 0.24, -s.height * 0.55 + Math.cos(a) * s.height * 0.42);
      f.rotation.set(Math.cos(a * 2 + i) * -0.3, a + Math.PI / 2, -0.4);
      f.scale.setScalar(Math.min(s.height, s.width) * 0.05);
    });
  });
  return (
    <>
      <group ref={fans}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} geometry={fan}>
            <meshLambertMaterial color={FAN_COLORS[i % 4]} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
      <group ref={planes}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} geometry={plane}>
            <meshLambertMaterial color="#ffffff" side={THREE.DoubleSide} emissive="#ffffff" emissiveIntensity={0.15} />
          </mesh>
        ))}
      </group>
    </>
  );
}

// Sun color, sky light, ground light, their strengths, and how much there is to
// reflect, for each part of the page.
const LIGHTS: [string, string, string, number, number, number][] = [
  ["#fff0cf", "#dff3ff", "#b9d8a0", 1.9, 1.0, 0.45],
  ["#9fd0ff", "#8fbaff", "#6f86dd", 1.3, 1.5, 0.4],
  ["#fff3d0", "#fff6e0", "#ffbf66", 2.4, 1.6, 0.55],
  ["#ffffff", "#effffa", "#bfeadf", 2.2, 1.6, 0.55],
  ["#dfe6ff", "#8c9cf0", "#3a3080", 1.35, 0.95, 0.3],
];
const [c1, c2] = [new THREE.Color(), new THREE.Color()];

function Everything({ box, onReady }: { box: React.RefObject<HTMLElement | null>; onReady: () => void }) {
  const { places, gone: goneRef, still } = useTrip();
  const { armor, over, found, built, show } = useSync();
  const sky = useMemo(() => makeSky(), []);
  const back = useRef<THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.HemisphereLight>(null);
  const said = useRef(0);
  const pace = useRef({ frames: 0, time: 0, sharp: 1.5 });
  const { gl, invalidate, setDpr } = useThree();
  // Held still, it only draws again when the page moves.
  useEffect(() => {
    if (!still) return;
    const again = () => invalidate();
    again();
    addEventListener("scroll", again, { passive: true });
    return () => removeEventListener("scroll", again);
  }, [still, invalidate]);
  useFrame(({ size: s, camera, clock, pointer, scene }, dt) => {
    const top = gl.domElement.getBoundingClientRect().top - box.current!.getBoundingClientRect().top;
    const step = Math.max(0.001, Math.min(dt, 0.05));
    const rush = Math.min(1, Math.abs(top - goneRef.current) / step / 2600);
    goneRef.current = top;
    const D = far(s.height);
    const cam = camera as THREE.PerspectiveCamera;
    if (cam.position.z !== D) {
      cam.position.set(0, 0, D);
      cam.near = D * 0.2;
      cam.far = D * 5;
      cam.updateProjectionMatrix();
    }
    const u = back.current!.material.uniforms;
    u.uSize.value.set(s.width, s.height);
    u.uTime.value = still ? 6 : clock.elapsedTime;
    u.uRush.value = still ? 0 : THREE.MathUtils.damp(u.uRush.value, rush, rush > u.uRush.value ? 8 : 1.6, step);
    u.uTouch.value.set(((pointer.x + 1) / 2) * s.width, ((1 - pointer.y) / 2) * s.height);
    // A slow computer gets a softer picture, not a slower page.
    const w = pace.current;
    if (!still && dt < 0.4 && said.current > 2) {
      w.frames++;
      w.time += dt;
      if (w.frames === 50) {
        if (w.time / 50 > 0.024 && w.sharp > 0.7) setDpr((w.sharp = Math.min(w.sharp, devicePixelRatio) * 0.8));
        w.frames = w.time = 0;
      }
    }
    let here = 0;
    places.current.parts.forEach((p, i) => {
      u.uTop.value[i] = p.top - top;
      if (p.top - top < s.height * 0.55) here = i;
    });
    const [a, b, c, strong, soft, shine] = LIGHTS[Math.min(here, CHAPTERS - 1)];
    const e = still ? 1 : 1 - Math.exp(-3 * step);
    sun.current!.color.lerp(c1.set(a), e);
    sun.current!.intensity += (strong - sun.current!.intensity) * e;
    fill.current!.color.lerp(c1.set(b), e);
    fill.current!.groundColor.lerp(c2.set(c), e);
    fill.current!.intensity += (soft - fill.current!.intensity) * e;
    scene.environmentIntensity += (shine - scene.environmentIntensity) * e;
    // Two frames in, everything has really been drawn.
    if (said.current < 3) {
      invalidate();
      if (++said.current === 3) onReady();
    }
  });
  return (
    <>
      <mesh ref={back} material={sky} renderOrder={-10} frustumCulled={false}>
        <planeGeometry args={[2, 2]} />
      </mesh>
      <directionalLight ref={sun} position={[-0.6, 1, 0.9]} />
      <hemisphereLight ref={fill} />
      <Shine />

      <At part={0} x={0} y={0.8} z={-1.15} size={0.56} bob={0.012} phone={[0.6, 0.44]}>
        <Land name="city" />
        <Water x={0.95} z={0.92} tall={1.1} wide={0.26} />
      </At>
      <At part={0} x={-0.86} y={0.34} z={-0.85} size={0.17} turn={0.5}><Land name="small" /></At>
      <At part={0} x={0.88} y={0.27} z={-0.7} size={0.15} turn={-0.6}><Land name="home" /></At>
      <At part={0} x={0.66} y={0.13} z={-1.9} size={0.12}><Land name="park" /></At>
      <At part={0} x={-0.58} y={0.12} z={-2.2} size={0.13}><Land name="park" /></At>
      <Clouds part={0} seed={6} y={0.2} many={4} />
      {CREW.map((c, i) => (
        <Hero key={c.id} n={i} up={armor.includes(c.id) || over === c.id} />
      ))}

      <Suspense fallback={null}>
        <Servers part={1} />
      </Suspense>

      <At part={2} x={-0.9} y={0.1} z={-0.6} size={0.17} turn={0.4}><Land name="wind" /><Mill /></At>
      <At part={2} x={0.9} y={0.13} z={-0.8} size={0.19} turn={-0.5}><Land name="home" /></At>
      <At part={2} x={-1.02} y={0.62} z={-0.5} size={0.17}><Land name="small" /></At>
      <At part={2} x={1.02} y={0.72} z={-0.6} size={0.18} turn={0.3}><Land name="wind" /><Mill /></At>
      <Clouds part={2} seed={12} y={0.3} />

      <Papers part={3} />
      <Clouds part={3} seed={21} y={0.3} />

      <At part={4} x={0} y={0.93} z={-1.1} size={0.3} bob={0.01} phone={[0.95, 0.3]}>
        <NightCity online={built} still={still} />
      </At>
      <At part={4} x={0} y={0.61} z={0} size={0.31} bob={0.006} phone={[0.62, 0.225]}>
        <PcBuild found={found} show={show} still={still} />
      </At>
    </>
  );
}

export default function World({ box, places, still, awake }: { box: React.RefObject<HTMLElement | null>; places: React.RefObject<Places>; still: boolean; awake: boolean }) {
  const gone = useRef(0);
  const trip = useMemo(() => ({ places, gone, still }), [places, still]);
  return (
    <Canvas flat dpr={[1, 1.5]} frameloop={!awake ? "never" : still ? "demand" : "always"} camera={{ fov: FOV, position: [0, 0, 1500], near: 100, far: 9000 }} gl={{ powerPreference: "high-performance" }} eventSource={box as React.RefObject<HTMLElement>} eventPrefix="client">
      <TripContext.Provider value={trip}>
        <Everything box={box} onReady={() => sync.set({ live: true })} />
      </TripContext.Provider>
    </Canvas>
  );
}
